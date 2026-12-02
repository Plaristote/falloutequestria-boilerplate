import Saddle from "./saddle.mjs";

const armorClassBonus = 5;
const bigGunsBonus = 10;

export default class extends Saddle {
  constructor(model) {
    super(model);
    this.carryWeightBonus = 50;
  }

  canEquipInSlotType(slotType) {
    return slotType == "saddle";
  }

  modifyStatistics(user, sign) {
    super.modifyStatistics(user, sign);
    user.statistics.armorClass += armorClassBonus * sign;
    user.statistics.bigGuns += bigGunsBonus * sign;
  }

  getDescription() {
    return super.getDescription() +
         + "<br>"
         + i18n.t("cmap.armorClass") + `: +${armorClassBonus}` + "<br>"
         + i18n.t("cmap.bigGuns") + `: +${bigGunsBonus}`;
  }
}
