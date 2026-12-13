import DialogHelper from "../helpers.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";
import * as Armor from "../../behaviour/steel-rangers/powerArmor.mjs";

export default class extends DialogHelper {
  canCollect() {
    return Armor.isSecured() && !Armor.isGiven() && Council.isRangerMember();
  }

  entryText() {
    if (this.canCollect())
      return { textKey: "entry-promised", mood: "smile" };
  }

  collect() {
    Armor.give();
  }
}
