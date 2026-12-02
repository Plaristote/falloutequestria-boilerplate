export function evaluateWeapon(user, weapon) {
  if (typeof weapon.script?.getDamageRange != "function")
    return 0;
  const damage = weapon.script.getDamageRange();
  const average = (damage[0] + damage[1]) / 2;
  return average * user.statistics[weapon.script.skill] / 100;
}

function evaluateSidearm(user, weapon) {
  return typeof weapon.script?.getActionPointCost == "function" && weapon.script.getActionPointCost() < 5
    ? evaluateWeapon(user, weapon)
    : 0;
}

function weaponHasEnoughAmmo(item) {
  return item.maxAmmo === 0 || item.ammo > 0 || item.script?.availableAmmo > 0;
}

function weaponNeedsReload(weapon) {
  return weapon && weapon.ammo == 0 && weapon.maxAmmo > 0;
}

// Below this skill value, a weapon does not "suit" its user
const MIN_PROFICIENCY = 30;
// When replacing a weapon that does not suit its user, the new one must rate this much better
const MIN_IMPROVEMENT = 1.25;

function isRatableWeapon(item) {
  return item.category === "weapon" && typeof item.script?.getDamageRange == "function";
}

export default class {
  constructor(model) {
    this.model = model;
    this.evaluateWeapon = evaluateWeapon;
    this.evaluateSidearm = evaluateSidearm;
  }

  // --- Scavenging (see scavenger.mjs): what this kind of character looks for, and when ---

  get scavenges() { return true; }

  // Can this character equip the weapon? The item's own rule (a rifle needs a saddle, or a unicorn)
  // looks at the item's owner, which is nobody (or a corpse) for what we find on the ground: we
  // run it as if this character were the owner.
  canEquip(item) {
    const script = item.script;

    if (typeof script.canEquipInSlotType != "function")
      return true;
    return script.canEquipInSlotType.call(Object.create(script, {user: {value: this.model}}), "any");
  }

  // Can it be fired by this character? Melee weapons need no ammunition, others need loaded
  // ammunition or a spare of the right type in the character's inventory.
  hasAmmo(item) {
    const ammoType = item.script.ammoType;

    return item.maxAmmo === 0 || item.ammo > 0 || (!!ammoType && this.model.inventory.count(ammoType) > 0);
  }

  isUsable(item) {
    return isRatableWeapon(item) && this.canEquip(item) && this.hasAmmo(item);
  }

  proficiencyWith(item) {
    return this.model.statistics[item.script.skill] || 0;
  }

  // The weapons currently carried (equipped or not) that the character can actually use
  get usableWeapons() {
    const inventory = this.model.inventory;
    const equipped = ["use-1", "use-2"].map(slot => inventory.getEquippedItem(slot)).filter(item => item);

    return [...equipped, ...inventory.items].filter(item => this.isUsable(item));
  }

  // Rating of the best usable weapon carried, and whether it suits the character (0 / false if none)
  get carriedWeaponStatus() {
    let best = null;

    for (const item of this.usableWeapons) {
      const rating = evaluateWeapon(this.model, item);

      if (!best || rating > best.rating)
        best = {item, rating};
    }
    if (!best)
      return {rating: 0, suitable: false};
    return {rating: best.rating, suitable: this.proficiencyWith(best.item) >= MIN_PROFICIENCY};
  }

  // Called once per scavenging attempt: does the character lack suitable equipment?
  // (no weapon it can equip and feed with ammo, or only one it has no proficiency with)
  needsLoot(stuck = false) {
    this._stuck = stuck;
    // A character that is stuck does not count what it carries: it wants something else
    this._carried = stuck ? {rating: 0, suitable: false} : this.carriedWeaponStatus;
    return !this._carried.suitable;
  }

  // How much the character wants this item (0: not interested). Only meaningful after needsLoot().
  rateLoot(item) {
    if (!this.isUsable(item) || item.script.questItem)
      return 0;
    if (this._stuck && !item.script.isRangedWeapon())
      return 0;
    const rating = evaluateWeapon(this.model, item);
    const carried = this._carried ? this._carried.rating : 0;

    return carried > 0 ? (rating > carried * MIN_IMPROVEMENT ? rating : 0) : rating;
  }

  getBestUnequippedWeapon(evaluator) {
    if (!evaluator) evaluator = this.evaluateWeapon;
    const candidates = this.model.inventory.find(item => {
      return item.category === "weapon" && weaponHasEnoughAmmo(item);
    });
    return candidates.sort((itemA, itemB) => {
      return evaluator(this.model, itemB) - evaluator(this.model, itemA);
    })[0];
  }

  getBestUnequippedSidearm() {
    return this.getBestUnequippedWeapon(this.evaluateSidearm);
  }

  getMaxRangeFromEquippedWeapons() {
    const weapon1 = this.model.inventory.getEquippedItem("use-1");
    const weapon2 = this.model.inventory.getEquippedItem("use-2");
    const range1 = weapon1?.script?.getRange ? weapon1.script.getRange() : -1;
    const range2 = weapon2?.script?.getRange ? weapon2.script.getRange() : -2;
    return Math.max(range1, range2);
  }

  canInstantUseWeaponOn(weapon, target) {
    return (!weapon.script.ammoType || weapon.ammo > 0)
         && weapon.getActionPointCost() <= this.model.actionPoints
         && weapon.isInRange(target);
  }

  pickBestUseSlotToUseAgainst(target) {
    const weapon1 = this.model.inventory.getEquippedItem("use-1");
    const weapon2 = this.model.inventory.getEquippedItem("use-2");
    const weapon1Rate = weapon1 ? evaluateWeapon(this.model, weapon1) : 0;
    const weapon2Rate = weapon2 ? evaluateWeapon(this.model, weapon2) : 0;
    const canInstantUse1 = weapon1 && this.canInstantUseWeaponOn(weapon1, target);
    const canInstantUse2 = weapon2 && this.canInstantUseWeaponOn(weapon2, target);

    if (canInstantUse1 && !canInstantUse2)
      return "use-1";
    if (canInstantUse2 && !canInstantUse1)
      return "use-2";
    // If none of the weapons can be used, priority given to the weapon which needs reloading
    if (!canInstantUse1 && !canInstantUse2) {
      if (weaponNeedsReload(weapon1))
        return "use-1";
      else if (weaponNeedsReload(weapon2))
        return "use-2";
    }
    return weapon1Rate >= weapon2Rate ? "use-1" : "use-2";
  }

  equipBestWeapon(item, slotName, evaluator) {
    const currentItem = this.model.inventory.getEquippedItem(slotName);
    if (item && (!currentItem || evaluator(this.model, item) > evaluator(this.model, currentItem)))
    {
      this.model.inventory.unequipItem(slotName);
      this.model.inventory.equipItem(item, slotName);
      this.model.actionPoints -= 2;
    } else if (currentItem && !weaponHasEnoughAmmo(currentItem)) {
      this.model.inventory.unequipItem(slotName);
      if (item)
        this.model.inventory.equipItem(item, slotName);
      this.model.actionPoints -= 2;
    }
  }

  swapWeapons() {
    if (this.model.actionPoints >= 2) {
      const main = this.getBestUnequippedWeapon();
      this.equipBestWeapon(main, "use-1", this.evaluateWeapon);
    }
    if (this.model.actionPoints >= 2) {
      const side = this.getBestUnequippedSidearm();
      this.equipBestWeapon(side, "use-2", this.evaluateSidearm);
    }
  }
}
