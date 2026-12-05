const DEFAULT_RADIUS        = 8;
const MAX_RECOVERY_ATTEMPTS = 3;
const RECOVERY_RETRY_DELAY  = 5000;
const OWN_WEAPON_DISTANCE   = 2;
const USE_SLOTS             = ["use-1", "use-2", "use"];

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

  mayLootAt(position) {
    return !this.script.allowsLootAt || this.script.allowsLootAt(position);
  }

  isWithinTurn(entry) {
    return entry.pathCost + 1 <= this.model.actionPoints;
  }

  findBestFind(finds = this.model.findLootInRange(this.radius, this.withContainers)) {
    const candidates = finds.filter(entry => this.isWithinTurn(entry) && (!entry.object || this.mayLootAt(entry.object.position)));
    let best = null;

    for (const entry of candidates) {
      const items = entry.item ? [entry.item] : (entry.inventory ? entry.inventory.items : []);

      for (const item of items) {
        const rating = this.isClaimedByOther(item) ? 0 : this.equipment.rateLoot(item);

        if (rating > (best ? best.rating : 0))
          best = {entry, item, rating};
      }
    }
    return best;
  }

  findOwnWeapon(finds, stuck = false) {
    for (const drop of this.pendingDrops()) {
      const entry = finds.find(candidate => candidate.item
        && candidate.item.itemType === drop.type
        && this.isWithinTurn(candidate)
        && !this.isClaimedByOther(candidate.item)
        && this.isWhereDropped(candidate, drop));

      if (entry && this.equipment.wantsBack(entry.item) && (!stuck || entry.item.script.isRangedWeapon()))
        return {entry, item: entry.item};
    }
    return null;
  }

  isWhereDropped(entry, drop) {
    const position = entry.object && entry.object.position;

    if (drop.level && drop.level !== level.name)
      return false;
    return !!position && Math.hypot(position.x - drop.x, position.y - drop.y) <= OWN_WEAPON_DISTANCE;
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
    const interested = this.equipment.needsLoot(stuck);

    if (!interested && this.pendingDrops().length === 0)
      return false;
    const finds = this.model.findLootInRange(this.radius, this.withContainers);
    const find = this.findOwnWeapon(finds, stuck) || (interested ? this.findBestFind(finds) : null);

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

  set drops(list) {
    this.model.setVariable("droppedWeapons", JSON.stringify(list));
  }

  heldCount(type) {
    const inventory = this.model.inventory;
    const equipped = USE_SLOTS.filter(slot => inventory.getEquippedItem(slot)?.itemType === type);

    return equipped.length + inventory.count(type);
  }

  onItemDropped(item) {
    const position = this.model.position;

    this.drops = [
      ...this.drops,
      { type: item.itemType, skill: item.script.skill, x: position.x, y: position.y, floor: this.model.floor,
        level: level.name, held: this.heldCount(item.itemType) }
    ];
    this.lastRun = this.lastStuckRun = undefined;
  }

  pendingDrops() {
    const drops = this.drops;
    const pending = drops.filter(drop => this.heldCount(drop.type) < (drop.held || 1));

    if (pending.length !== drops.length)
      this.drops = pending;
    return pending;
  }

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

  get isFetching() {
    return this.fetching === true && !this.model.actionQueue.isEmpty();
  }

  onCombatEnded() {
    const drops = this.drops;

    if (drops.length > 0)
      this.drops = drops.map(drop => Object.assign({}, drop,
        // A drop we already tried to recover dates back from an earlier fight
        { attempts: 0, old: drop.old || drop.attempts !== undefined }));
    if (this.recoverDrops())
      this.model.tasks.addUniqueTask("recoverDroppedWeapons", RECOVERY_RETRY_DELAY, 0); // 0: until we stop it
  }

  recoverDrops() {
    if (!this.enabled || !this.model.isAlive())
      return false;
    const drops = this.pendingDrops();

    if (!drops.some(drop => (drop.attempts || 0) < MAX_RECOVERY_ATTEMPTS))
      return false;
    if (level.combat || this.isFetching)
      return true;
    const finds = this.model.findLootInRange(Math.max(this.radius, 12), false);
    const trips = [];

    this.drops = drops.map(drop => {
      const attempts = drop.attempts || 0;

      if (attempts >= MAX_RECOVERY_ATTEMPTS)
        return drop;
      let find = this.findDroppedWeapon(finds, drop);

      // Long after the fact, we only take back our own weapon, not whatever looks like it
      if (find && drop.old && !(find.item.itemType === drop.type && this.isWhereDropped(find, drop)))
        find = null;
      if (find) {
        finds.splice(finds.indexOf(find), 1);
        trips.push(find);
      } else if (attempts + 1 >= MAX_RECOVERY_ATTEMPTS)
        console.log(this.combat.logPrefix, "giving up on recovering", drop.type, "for now");
      // The player is not walked around again and again: one trip, then it is up to them
      if (find && this.script.recoversOnce)
        return null;
      return Object.assign({}, drop, { attempts: attempts + 1 });
    }).filter(drop => drop);
    if (trips.length > 0) {
      this.model.actionQueue.reset();
      trips.forEach(find => this.scheduleRecovery(find));
      this.fetching = true;
      this.model.actionQueue.start();
    }
    return true;
  }

  equipInFreeHoof(item) {
    const inventory = this.model.inventory;
    // An empty hoof still holds the "virtual" unarmed attack
    const slot = USE_SLOTS.find(name => {
      const equipped = inventory.getEquippedItem(name);

      return !equipped || equipped.isVirtual;
    });

    if (slot && this.equipment.canEquip(item))
      inventory.equipItem(item, slot);
  }

  scheduleRecovery(entry) {
    const item = entry.item;
    const actions = this.model.actionQueue;
    const model = this.model;
    const from = entry.inventory;

    console.log(this.combat.logPrefix, "recovering", item.itemType, "from", entry.kind, entry.object);
    claims.set(item, model);
    if (entry.pathCost > 0)
      actions.pushReach(entry.object);
    actions.pushScript(() => {
      const itemType = item.itemType;

      claims.delete(item);
      this.fetching = false;
      // Out of combat nobody swaps weapons: put it back in a free hoof
      if (model.takeLoot(item, from)) {
        this.equipInFreeHoof(model.inventory.contains(item)
          ? item
          : model.inventory.findOne(other => other.itemType === itemType && !other.ammo));
      }
      this.pendingDrops();
      return true;
    });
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
