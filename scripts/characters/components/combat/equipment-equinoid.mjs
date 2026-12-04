export function evaluateWeapon(user, weapon) {
  if (typeof weapon.script?.getDamageRange != "function")
    return 0;
  const damage = weapon.script.getDamageRange();
  const average = (damage[0] + damage[1]) / 2;
  return average * user.statistics[weapon.script.skill] / 100;
}

function scriptAsUsedBy(user, item) {
  const properties = {user: {value: user}};

  if (item.useMode === "reload" || item.useMode === "unload")
    properties.model = { value: { useMode: "shoot" } };
  return Object.create(item.script, properties);
}

export function evaluateDamagePerTurn(user, weapon) {
  if (typeof weapon.script?.getDamageRange == "function") {
    const script = scriptAsUsedBy(user, weapon);
    const damage = script.getDamageRange();
    const cost = typeof script.getActionPointCost == "function" ? script.getActionPointCost() : 4;
    const actionPoints = user.statistics.actionPoints || 8;
    const attacks = Math.floor(actionPoints / cost) || actionPoints / cost;

    return (damage[0] + damage[1]) / 2 * attacks * (user.statistics[script.skill] || 0) / 100;
  }
  return 0;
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

const WEAPON_SKILLS                 = ["smallGuns", "bigGuns", "energyGuns", "unarmed", "meleeWeapons"];
const INTELLIGENCE_SKILL_JUDGEMENT  = 4;
const INTELLIGENCE_DAMAGE_JUDGEMENT = 6;
const MIN_SKILL_RATIO               = 0.75;
const MIN_IMPROVEMENT               = 1.25;

function isRatableWeapon(item) {
  return item.category === "weapon" && typeof item.script?.getDamageRange == "function";
}

export default class {
  constructor(model) {
    this.model = model;
    this.evaluateWeapon = (user, weapon) => this.judgement === "damage"
      ? evaluateDamagePerTurn(user, weapon)
      : evaluateWeapon(user, weapon);
    this.evaluateSidearm = evaluateSidearm;
  }

  get scavenges() { return true; }

  canEquip(item) {
    const script = item.script;

    if (typeof script.canEquipInSlotType != "function")
      return true;
    return script.canEquipInSlotType.call(scriptAsUsedBy(this.model, item), "any");
  }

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

  get usableWeapons() {
    const inventory = this.model.inventory;
    const equipped = ["use-1", "use-2"].map(slot => inventory.getEquippedItem(slot)).filter(item => item);

    return [...equipped, ...inventory.items].filter(item => this.isUsable(item));
  }

  get judgement() {
    const intelligence = this.model.statistics.intelligence;

    if (intelligence >= INTELLIGENCE_DAMAGE_JUDGEMENT)
      return "damage";
    return intelligence >= INTELLIGENCE_SKILL_JUDGEMENT ? "skill" : "any";
  }

  get bestWeaponSkill() {
    return Math.max(...WEAPON_SKILLS.map(skill => this.model.statistics[skill] || 0));
  }

  suitsBestSkill(item) {
    return this.proficiencyWith(item) >= this.bestWeaponSkill * MIN_SKILL_RATIO;
  }

  judge(item) {
    if (this.judgement != "damage") {
      const damage = item.script.getDamageRange.call(scriptAsUsedBy(this.model, item));
      return this.proficiencyWith(item) + (damage[0] + damage[1]) / 20000;
    }
    return evaluateDamagePerTurn(this.model, item);
  }

  get carriedWeaponStatus() {
    const weapons = this.usableWeapons;
    const rating = Math.max(0, ...weapons.map(item => this.judge(item)));

    switch (this.judgement) {
    case "damage":
      return {rating, suitable: false}; // always looking for better
    case "skill":
      return {rating, suitable: weapons.some(item => this.suitsBestSkill(item))};
    }
    return {rating, suitable: weapons.length > 0};
  }

  needsLoot(stuck = false) {
    // If stuck, should always look for something better to loot
    this._stuck = stuck;
    this._carried = stuck ? {rating: 0, suitable: false} : this.carriedWeaponStatus;
    return !this._carried.suitable;
  }

  rateLoot(item) {
    if (!this.isUsable(item) || item.script.questItem)
      return 0;
    if (this._stuck && !item.script.isRangedWeapon())
      return 0;
    if (!this._stuck && this.judgement === "skill" && !this.suitsBestSkill(item))
      return 0;
    const rating = this.judge(item);
    const carried = this._carried ? this._carried.rating : 0;

    return rating > carried * MIN_IMPROVEMENT ? rating : 0;
  }

  wantsBack(item) {
    if (this.isUsable(item)) {
      const carried = this.usableWeapons.filter(weapon => !weapon.isVirtual);
      return carried.every(weapon => this.judge(item) > this.judge(weapon));
    }
    return false;
  }

  getBestUnequippedWeapon(evaluator) {
    const candidates = this.model.inventory.find(item => item.category === "weapon" && weaponHasEnoughAmmo(item));

    if (!evaluator)
      evaluator = this.evaluateWeapon;
    return candidates.sort((itemA, itemB) => evaluator(this.model, itemB) - evaluator(this.model, itemA))[0];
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
    const weapon1Rate = weapon1 ? this.evaluateWeapon(this.model, weapon1) : 0;
    const weapon2Rate = weapon2 ? this.evaluateWeapon(this.model, weapon2) : 0;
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
