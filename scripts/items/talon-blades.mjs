import WeaponBehaviour from "./hoof-blades.mjs";

export default class extends WeaponBehaviour {
  canEquipInSlot(slotType) {
    if (slotType.startsWith("use")) {
      if (this.user)
        return this.user.statistics.race == "griffon";
      return true;
    }
    return false;
  }

  getDamageRange() {
    const base = this.getDamageBase();
    return [base + 4, base + 16];
  }
}
