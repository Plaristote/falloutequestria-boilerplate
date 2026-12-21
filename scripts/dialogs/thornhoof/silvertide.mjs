import SiegeHub from "./siegeHub.mjs";
import {isLaurieDead} from "../../behaviour/cristal-den/caravanLeadership.mjs";

export default class extends SiegeHub {
  get caravanQuest() {
    return game.quests.getQuest("thornhoof/caravan");
  }

  getEntryPoint() {
    if (this.isLieutenant)
      return "entry";
    if (this.firstMeetingCheck())
      return "meeting/introduction";
    else if (!this.caravanQuest)
      return "meeting/re-entry";
    else if (this.caravanQuest && this.caravanQuest.isObjectiveCompleted("lead-caravan") && !this.caravanQuest.isObjectiveCompleted("report")) {
      if (!this.caravanQuest.isObjectiveCompleted("steel-rangers-shipment"))
        return "caravan-arrival/failure-entry";
      return "caravan-arrival/success-entry";
    }
    return "entry";
  }

  // The player's first conversation: he can only claim to be there to help once he has heard about the situation
  onAskedAboutSituation() {
    this.askedAboutSituation = true;
  }

  knowsSituation() {
    return !!this.askedAboutSituation;
  }

  // Leaf's quest about the refugees of the tavern brawl: Silvertide is the first lead
  get refugeesFightQuest() {
    return game.quests.getQuest("thornhoof/refugeesFight");
  }

  canAskAboutRefugeeFight() {
    return !this.isLieutenant && !!this.refugeesFightQuest?.inProgress;
  }

  onAskedAboutRefugeeFight() {
    const quest = this.refugeesFightQuest;

    if (quest && !quest.isObjectiveCompleted("ask-silvertide"))
      quest.completeObjective("ask-silvertide");
  }

  // The player defied Silvertide twice: the whole town turns against him
  turnsHostile() {
    game.diplomacy.setAsEnemy(true, "thornhoof", "player");
    this.startFight();
  }

  isLaurieDead() {
    return isLaurieDead();
  }

  giveCaravanQuest() {
    game.dataEngine.addReputation("thornhoof", 25);
    game.quests.addQuest("thornhoof/caravan");
    game.player.inventory.addItemOfType("quest-holodisk-hoarfrost");
  }

  rejectCaravanQuest() {
    game.dataEngine.addReputation("thornhoof", -15);
  }

  get successEntryLauriePart() {
    if (!this.isLaurieDead())
      return this.dialog.t("caravan-arrival/success-entry+laurie");
    return "";
  }

  get canClaimAdvanceOnCaravan() {
    return this.caravanQuest.script.playerAdvanceAmount > 0;
  }

  get canClaimCaravanReward() {
    return !this.caravanQuest.script.playerReceivedReward;
  }

  get canNegociateCaravanReward() {
    return game.player.statistics.barter > 67;
  }

  get caravanPlayerAdvanceAmount() {
    return this.caravanQuest.script.playerAdvanceAmount;
  }

  refundCaravan() {
    game.player.inventory.addItemOfType("bottlecaps", this.caravanPlayerAdvanceAmount);
    this.caravanQuest.script.playerAdvanceAmount = 0;
  }

  rewardCaravan() {
    game.player.inventory.addItemOfType("bottlecaps", this.caravanReward);
    this.caravanQuest.script.playerReceivedReward = true;
  }

  rewardCaravanNegociated() {
    game.player.inventory.addItemOfType("bottlecaps", this.caravanRewardNegociated);
  }

  get caravanReward() { return 300; }
  get caravanRewardNegociated() { return 200; }

  get canLieAboutCaravanAmmoFailure() {
    return game.player.statistics.speech >= 82;
  }

  get cannotLieAboutCaravanAmmoFailure() {
    return game.player.statistics.speech < 82;
  }

  caravanQuestCompleted() {
    this.caravanQuest.completeObjective("report");
    this.caravanQuest.completed = true;
    level.findObject("checkpoint.gate#1").locked = false;
    game.quests.addQuest("thornhoof/besiegedWalls");
  }

  caravanQuestFailed() {
    game.dataEngine.addReputation("thornhoof", -175);
    this.caravanQuest.completeObjective("report");
    this.caravanQuest.failed = true;
  }

  entryText() {
    if (this.isLieutenant)
      return { textKey: "lieutenant/entry" };
    if (game.dataEngine.getReputation("thornhoof") > 100)
      return { textKey: "entry-liked" };
    return { textKey: "entry" };
  }
}
