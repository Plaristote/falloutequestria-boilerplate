import Dialog from "../helpers.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";

const deviceType = "osi-strange-device";
const givenVar = "osiDeviceGiven";
const reputationGain = 30;
const reputationLoss = -30;

export default class extends Dialog {
  constructor(dialog) {
    super(dialog);
    game.setVariable("rangerScribeMet", 1);
  }

  entryText() {
   if (level.hasVariable(givenVar))
     return { textKey: "entry-given", mood: "smile" };
   if (level.hasVariable("osiDeviceSearched"))
     return { textKey: "entry-refused", mood: "neutral" };
  }

  onSearched() {
    level.setVariable("osiDeviceSearched", 1);
  }

  giveDevice() {
    const owner = Council.partyMembers().find(member => member.inventory.count(deviceType) > 0);

    if (owner) {
      const item = owner.inventory.getItemOfType(deviceType);

      owner.inventory.removeItem(item);
      this.dialog.npc.inventory.addItem(item);
    }
    level.setVariable(givenVar, 1);
    game.dataEngine.addReputation("steel-rangers", reputationGain);
  }

  refuseDevice() {
    game.dataEngine.addReputation("steel-rangers", reputationLoss);
  }
}
