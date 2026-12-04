import {BarkeepHelper} from "../barkeep.mjs";
import {isPlayerLookingForWaterCarrier} from "../../quests/cristal-den/bibins-sabotage-delivery.mjs";
import {saboteurShouldDisappear} from "../../quests/hillburrow/sabotage.mjs";
import {shouldMurdererDisappear} from "../../quests/hillburrow/oldSheriffMurder.mjs";

class Dialog extends BarkeepHelper {
  constructor(dialog) {
    super(dialog, [
      { name: "beer",        price: 3, onDrink: "drunk" },
      { name: "whiskey",     price: 5, onDrink: "drunk" },
      { name: "sparkleCola", price: 8 }
    ]);
  }

  get knownName() {
    if (this.dialog.npc.hasVariable("knownsName"))
      return this.dialog.player.statistics.name;
    return i18n.t("common.stranger");
  }

  canAskAboutWaterCarrier() {
    return isPlayerLookingForWaterCarrier();
  }

  canWaitForWaterCarrier() {
    const waterCarrier = game.getCharacter("hillburrow/water-carrier");

    return !!waterCarrier && waterCarrier.isAlive()
        && !saboteurShouldDisappear() && !shouldMurdererDisappear()
        && !level.findObject("water-carrier");
  }

  waitForWaterCarrier() {
    // He comes by for a drink after work
    const drinkTime = { from: { hour: 18, minute: 0 }, to: { hour: 21, minute: 0 } };
    const arrive = () => { level.script.refreshWaterCarrier(); };

    if (game.timeManager.isWithinRange(drinkTime))
      arrive();
    else
      game.asyncAdvanceToHour(18, 0, arrive);
  }

  canAskAboutSheriffMurder() {
    const quest = game.quests.getQuest("hillburrow/oldSheriffMurder");
    return quest && quest.hasVariable("knowsBarHabits");
  }

  toldAboutMercenariesInvolvementInSheriffMurder() {
    const quest = game.quests.getQuest("hillburrow/oldSheriffMurder");
    quest.setVariable("leadsMercenaries", 1);
    quest.setVariable("leadsSheriffWorkingCase", 1);
    quest.script.pushUniqueEvent("barkeepToldAboutMercenary");
  }

  toldAboutDrunkenMasterDisputeWithSheriff() {
    const quest = game.quests.getQuest("hillburrow/oldSheriffMurder");
    quest.setVariable("leadsDrunkenMaster", 1);
    quest.script.pushUniqueEvent("barkeepToldAboutDrunkenMaster");
  }

  onToldName() {
    this.dialog.npc.setVariable("knownsName", 1);
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
