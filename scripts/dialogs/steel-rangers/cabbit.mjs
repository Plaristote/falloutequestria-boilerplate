import * as Council from "../../behaviour/steel-rangers/council.mjs";
import {afterDialog} from "../../behaviour/spawn.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";

export default class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  get otherGuardName() {
    return level.findObject("guards.dural").statistics.name;
  }

  get canAskThornhoofShipment() {
    return game.quests.hasQuest("thornhoof/caravan") &&
           game.quests.getQuest("thornhoof/caravan").script.caravanInProgress &&
           !game.quests.getQuest("thornhoof/caravan").isObjectiveCompleted("steel-rangers-shipment");
  }

  get canGiveHoarfrostHolodisk() {
    return game.player.inventory.count("quest-holodisk-hoarfrost") > 0;
  }

  waitForThornhoofShipment() {
    game.player.inventory.removeItemOfType("quest-holodisk-hoarfrost");
    game.asyncAdvanceTime(15, function() {
      game.quests.getQuest("thornhoof/caravan").completeObjective("steel-rangers-shipment");
    });
  }

  canGiveThornhoofDevice() {
    const quest = game.quests.getQuest("steel-rangers/hoarfrostQuest");
    return quest && quest.isObjectiveCompleted("report") && game.player.inventory.count("thornhoof-laboratory-device") > 0;
  }

  get thornhoofDeviceCapsReward() {
    return game.quests.getQuest("steel-rangers/hoarfrostQuest").script.capsReward;
  }

  get canAskThornhoofDeviceReward() {
    return game.player.statistics.barter >= 60;
  }

  get askedThornhoofDeviceReward() {
    return game.quests.getQuest("steel-rangers/hoarfrostQuest").hasVariable("askedReward");
  }

  onAskedThornhoofDeviceReward() {
    game.quests.getQuest("steel-rangers/hoarfrostQuest").setVariable("askedReward", 1);
  }

  giveThornhoofDeviceReward() {
    game.dataEngine.addReputation("steel-rangers", -20);
    game.quests.getQuest("steel-rangers/hoarfrostQuest").setVariable("tookCaps", 1);
    game.player.inventory.addItemOfType("bottlecaps", this.thornhoofDeviceCapsReward);
  }

  waitForThornhoofDeviceForward() {
    game.dataEngine.addReputation("steel-rangers", 30);
    game.player.inventory.removeItemOfType("thornhoof-laboratory-device");
    if (Council.isElderAlive() && Council.isReinforcementUseful())
      Council.requireAudienceQuest();
    else if (!Council.isElderAlive() && Herd.isSiegeActive())
      Herd.loseRangerSupport();
    game.asyncAdvanceTime(5, function() {
      game.quests.getQuest("steel-rangers/hoarfrostQuest").completeObjective("delivery");
    })
  }

  canSeeElder() {
    return Council.canSeeElder();
  }

  askForElder() {
    Council.requireAudienceQuest();
    if (Council.isRangerMember())
      return "elder/member";
  }

  followToElder() {
    afterDialog(this.dialog.npc, "escortToElder", () => Council.summonToCouncil());
  }

  canAskToJoin() {
    return !game.quests.hasQuest("steel-rangers/join") && game.hasVariable("steelRangersKnown");
  }

  addSteelRangerQuest() {
    if (!game.quests.hasQuest("steel-rangers/join"))
      game.quests.addQuest("steel-rangers/join");
  }

  get joinQuest() {
    return game.quests.getQuest("steel-rangers/join");
  }

  // Also the briefing for a quest handed out by the Elder
  canAskAboutSquad() {
    const quest = this.joinQuest;

    return !!(quest && quest.inProgress && !quest.script.hasAllPlaques);
  }

  canGivePlaques() {
    const quest = this.joinQuest;

    return !!(quest && quest.inProgress && quest.script.hasAllPlaques);
  }

  givePlaques() {
    if (this.joinQuest.script.turnIn())
      level.script.unlockBunkerDoor?.();
  }

  toldAboutSteelRangers() {
    game.setVariable("steelRangersKnown", 1);
  }

  entryAlt() {
    switch (this.dialog.previousAnswer) {
      case "ask-about-guards":        return { textKey: "about-self" };
      case "ask-about-place":         return { textKey: "about-bunker" };
      case "ask-about-steel-rangers": return { textKey: "about-rangers" };
    }
  }
}
