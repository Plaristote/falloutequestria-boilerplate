const DEFAULT_RADIUS  = 8;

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
  tryScavenge() {
    const run = this.combat._combatRunCount;

    if (!this.enabled || this.lastRun === run || this.model.actionPoints < 2)
      return false;
    this.lastRun = run; // at most one attempt per turn, including when the turn is resumed
    if (!this.equipment.needsLoot())
      return false;
    const find = this.findBestFind();

    if (!find)
      return false;
    this.scheduleTrip(find);
    return true;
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
