const DEFAULT_RADIUS  = 8;
const MAX_RECOVERY_ATTEMPTS = 3;
const RECOVERY_RETRY_DELAY = 5000;

const claims = new Map();

export default class Scavenger {
  constructor(combat) {
    this.combat = combat;
    this.model = combat.model;
    this.lastRun = 0;
  }

  get script() { return this.model.script || {}; }
  get equipment() { return this.combat.equipment; }

  get enabled() {
    return this.equipment.scavenges && this.script.scavengesWeapons !== false;
  }

  get withContainers() { return !!this.script.scavengesContainers; }
  get radius() { return this.script.scavengeRadius ?? DEFAULT_RADIUS; }

  isClaimedByOther(item) {
    const claim = claims.get(item);

    if (claim && claim !== this.model && claim.isAlive() && !claim.actionQueue.isEmpty())
      return true;
    claims.delete(item);
    return false;
  }

  // Best { entry, item, rating } among what the engine found, or null
  findBestFind() {
    const ap = this.model.actionPoints;
    let best = null;

    for (const entry of this.model.findLootInRange(this.radius, this.withContainers)) {
      if (entry.pathCost + 1 > ap)
        continue ; // too far to get there and back to fighting this turn
      const items = entry.item ? [entry.item] : (entry.inventory ? entry.inventory.items : []);

      for (const item of items) {
        const rating = this.isClaimedByOther(item) ? 0 : this.equipment.rateLoot(item);

        if (rating > (best ? best.rating : 0))
          best = {entry, item, rating};
      }
    }
    return best;
  }

  // Returns true if it scheduled a trip to pick something up (the turn then goes on when the
  // action queue is done, and the weapon swap will equip what was found).
  // `stuck`: the character cannot use what it carries against its target (a melee weapon and no
  // way to get in contact, for instance): it wants a ranged weapon, even if it is "armed".
  tryScavenge(stuck = false) {
    const run = this.combat._combatRunCount;
    const key = stuck ? "lastStuckRun" : "lastRun";

    if (!this.enabled || this[key] === run || this.model.actionPoints < 2)
      return false;
    this[key] = run; // at most one attempt per turn, including when the turn is resumed
    if (!this.equipment.needsLoot(stuck))
      return false;
    const find = this.findBestFind();

    if (!find)
      return false;
    this.scheduleTrip(find);
    return true;
  }

  // --- Recovering dropped weapons (disarmed in a fight) once the fight is over ---

  get drops() {
    try {
      return JSON.parse(this.model.getVariable("droppedWeapons", "[]"));
    } catch (err) {
      return [];
    }
  }

  // Called when the character drops a weapon: remembers what and where
  rememberDrop(item) {
    const position = this.model.position;

    this.model.setVariable("droppedWeapons", JSON.stringify([
      ...this.drops,
      { type: item.itemType, skill: item.script.skill, x: position.x, y: position.y, floor: this.model.floor }
    ]));
  }

  // The weapon dropped at `drop` among what the engine found: the same type of weapon, the closest
  // to where it was dropped (it is most likely the one), or else a similar weapon (same skill)
  // somebody else left lying around.
  findDroppedWeapon(finds, drop) {
    const distance = entry => {
      const position = entry.object && entry.object.position;

      return position ? Math.hypot(position.x - drop.x, position.y - drop.y) : entry.pathCost;
    };
    const candidates = finds.filter(entry => entry.item && !this.isClaimedByOther(entry.item));
    const same = candidates.filter(entry => entry.item.itemType === drop.type);
    const similar = candidates.filter(entry => this.equipment.isUsable(entry.item)
      && entry.item.script.skill === drop.skill);

    for (const group of [same, similar]) {
      if (group.length > 0)
        return group.sort((a, b) => distance(a) - distance(b))[0];
    }
    return null;
  }

  // Combat is over: whoever is alive goes and gets back the weapons it dropped. A weapon that
  // could not be found, or that somebody took before we got there, is tried again a few seconds
  // later, three attempts in all.
  recoverDrops() {
    const drops = this.drops;

    if (!this.enabled || !this.model.isAlive() || drops.length === 0 || level.combat)
      return ;
    this.model.setVariable("droppedWeapons", "[]");
    const finds = this.model.findLootInRange(Math.max(this.radius, 12), false);

    for (const drop of drops) {
      const find = this.findDroppedWeapon(finds, drop);

      if (find) {
        finds.splice(finds.indexOf(find), 1);
        this.scheduleRecovery(find, drop);
      } else
        this.retryDrop(drop);
    }
  }

  retryDrop(drop) {
    const attempts = (drop.attempts || 0) + 1;

    if (attempts >= MAX_RECOVERY_ATTEMPTS) {
      console.log(this.combat.logPrefix, "gave up on recovering", drop.type);
      return ;
    }
    this.model.setVariable("droppedWeapons", JSON.stringify(this.drops.concat([Object.assign({}, drop, { attempts })])));
    this.model.tasks.addUniqueTask("recoverDroppedWeapons", RECOVERY_RETRY_DELAY, 1);
  }

  hasItem(item) {
    const inventory = this.model.inventory;

    return ["use-1", "use-2"].some(slot => inventory.getEquippedItem(slot) === item)
        || inventory.count(item.itemType) > 0;
  }

  // `entry` is what the engine found (findLootInRange), as returned by findDroppedWeapon
  scheduleRecovery(entry, drop) {
    const item = entry.item;
    const actions = this.model.actionQueue;
    const model = this.model;
    const from = entry.inventory;

    console.log(this.combat.logPrefix, "recovering", item.itemType, "from", entry.kind, entry.object);
    claims.set(item, model);
    if (entry.pathCost > 0)
      actions.pushReach(entry.object);
    actions.pushScript(() => {
      claims.delete(item);
      model.takeLoot(item, from);
      if (!this.hasItem(item))
        this.retryDrop(drop); // somebody was faster, or it could not be reached
      else {
        // Out of combat nobody swaps weapons: put it back in a free hand
        const slot = ["use-1", "use-2"].find(name => !model.inventory.getEquippedItem(name));

        if (slot)
          model.inventory.equipItem(item, slot);
      }
      return true;
    });
    actions.start();
  }

  scheduleTrip({entry, item}) {
    const actions = this.model.actionQueue;
    const model = this.model;
    const from = entry.inventory;

    console.log(this.combat.logPrefix, "scavenging", item.itemType, "from", entry.kind, entry.object);
    claims.set(item, model);
    actions.reset();
    if (entry.pathCost > 0)
      actions.pushReach(entry.object);
    actions.pushScript(() => {
      claims.delete(item);
      if (model.useActionPoints(1))
        model.takeLoot(item, from);
      return true;
    });
    actions.start();
  }
}
