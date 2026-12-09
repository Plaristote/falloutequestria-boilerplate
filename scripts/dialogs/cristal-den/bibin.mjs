import Helper from "../helpers.mjs";
import {QuestHelper, QuestFlags, requireQuest} from "../../quests/helpers.mjs";
import {skillContest} from "../../cmap/helpers/checks.mjs";
import * as Potioks from "../../quests/cristal-den/potioks.mjs";
import {noticedForBets} from "../../quests/cristal-den/bibins-meeting.mjs";
import {AlarmLevel} from "../../characters/components/alarm.mjs";
import {allPotiokTargetsDead} from "../../quests/cristal-den/bibins-potiok-assassination.mjs";

export default class extends Helper {
  constructor(dialog) {
    super(dialog);
    this.meetingQuest = requireQuest("cristal-den/bibins-meeting");
    if (!this.meetingQuest.completed)
      this.meetingQuest.completeObjective("talkToBibin");
  }

  getEntryPoint() {
    if (!this.meetingQuest.completed) {
      this.meetingQuest.hidden = false;
      this.meetingQuest.completed = true;
      if (this.meetingQuest.isObjectiveCompleted("catchBibinAttention"))
        return noticedForBets() ? "entry/caught-attention-bets" : "entry/caught-attention";
      return "entry/intruding";
    }
  }

  callGuards() {
    const guard = level.findObject("hostel.guards.floor-1.guard#1");
    const actions = guard.actionQueue;

    this.dialog.npc.setAsEnemy(game.player);
    game.player.setAsEnemy(this.dialog.npc);
    game.dataEngine.addReputation("bibins-band", -200);
    actions.reset();
    actions.pushReach(game.player);
    actions.start();
  }

  onRefuseJob() {
    if (!noticedForBets())
      return ; // The answer leads where it usually does
    if (this.warnedAboutRefusal)
      return "bets/execution";
    this.warnedAboutRefusal = true;
    return "bets/refusal-warning";
  }

  onReconsiderJob() {
    if (this.canStartSecondQuest())
      return "enforcers/intro";
    if (this.canStartThirdQuest())
      return "pinnedHerd/intro";
    if (this.canStartFourthQuest())
      return "potiokAssassination/intro";
    return "sabotage/intro";
  }

  executePlayer() {
    this.callGuards();
    level.find("hostel.guards.**.*").forEach(guard => {
      if (guard.isAlive())
        guard.script.receiveAlarmSignal(game.player.position.x, game.player.position.y,
                                        game.player.floor, game.player, AlarmLevel.ShootOnSight);
    });
  }

  isSaboteurDead() {
    const saboteur = game.getCharacter("hillburrow/water-carrier");
    return !(saboteur && saboteur.isAlive());
  }

  introSabotage() {
    game.setVariable("knowsWaterCarrierBibinLink", 1);
  }

  onAcceptedSabotageJob() {
    game.worldmap.revealCity("hillburrow");
    game.quests.addQuest("cristal-den/bibins-sabotage-delivery");
    game.player.inventory.addItemOfType("bibin-sabotage-suitcase");
  }

  onCompletedSabotageReport() {
    this.sabotageDeliveryQuest.setVariable("gavePassword", 1);
    this.sabotageDeliveryQuest.completeObjective("report");
    this.sabotageDeliveryQuest.completed = true;
  }

  onFailedSabotageReport() {
    this.sabotageDeliveryQuest.setVariable("gavePassword", 0);
    this.sabotageDeliveryQuest.completeObjective("report");
    this.sabotageDeliveryQuest.failed = true;
    this.callGuards();
  }

  onAskedRewardSabotageJob() {
    this.sabotageReward = this.increasedSabotageReward;
    return "sabotage/accept-payment";
  }

  onNegociateSabotageJob() {
    if (skillContest(game.player, this.dialog.npc, "barter") == game.player) {
      this.sabotageReward = this.increasedSabotageReward;
      return "sabotage/accept-more-payment";
    }
    return "sabotage/reject-more-payment";
  }

  onInsistSabotageJob() {
    this.sabotageReward = this.increasedSabotageReward;
  }

  onSabotageReceivedReward() {
    game.player.inventory.addItemOfType("bottlecaps", this.sabotageReward);
  }

  get sabotageDeliveryQuest() {
    return game.quests.getQuest("cristal-den/bibins-sabotage-delivery");
  }

  canReportOnSabotageJob() {
    return this.sabotageDeliveryQuest != null
      && this.sabotageDeliveryQuest.isObjectiveCompleted("delivery")
      && !this.sabotageDeliveryQuest.isObjectiveCompleted("report");
  }

  canReportOnSabotagePassword() {
    return this.sabotageDeliveryQuest.isObjectiveCompleted("ask-password");
  }

  waterCarrierKilledByPotioks() {
    const quest = game.quests.getQuest("hillburrow/sabotage");
    return quest && (quest.script.foughtWaterCarrier || quest.script.potiokKilledWaterCarrier);
  }

  lieAboutWaterCarrierDeath() {
    const winner = skillContest(game.player, this.dialog.npc, "speech", 15);
    return winner == game.player ? "sabotage/water-carrier-death-peaceful-end" : "sabotage/water-carrier-death-insulted";
  }

  canAskSabotageReward() {
    return this.sabotageReward > 0;
  }

  get increasedSabotageReward() {
    return this.sabotageReward + 100;
  }

  get sabotageReward() {
    return this.dialog.npc.getVariable("sabotage-delivery-reward", 0);
  }

  set sabotageReward(value) {
    this.dialog.npc.setVariable("sabotage-delivery-reward", value);
  }

  get increasedEnforcersReward() {
    return this.enforcersReward + 250;
  }

  get enforcersReward() {
    return this.dialog.npc.getVariable("enforcers-reward", 600);
  }

  set enforcersReward(value) {
    this.dialog.npc.setVariable("enforcers-reward", value);
  }

  get rescueReward() {
    return this.enforcersReward; // TODO ?
  }

  get enforcersQuest() {
    return game.quests.getQuest("cristal-den/bibins-enforcers-sabotage");
  }

  onEnforcersJobAccepted() {
    game.quests.addQuest("cristal-den/bibins-enforcers-sabotage");
    game.player.inventory.addItemOfType("dynamite");
  }

  canReportOnEnforcersJob() {
    return this.enforcersQuest
        && !this.enforcersQuest.completed
        && this.enforcersQuest.isObjectiveCompleted("destroyedStash");
  }

  onEnforcersJobReport() {
    this.enforcersQuest.completed = true;
    game.player.inventory.addItemOfType("bottlecaps", this.enforcersReward);
  }

  isNotWorkingForBibin() {
    return !this.isWorkingForBibin();
  }

  isWorkingForBibin() {
    return game.quests.getQuest("cristal-den/bibins-sabotage-delivery") != null;
  }

  canStartSecondQuest() {
    return this.sabotageDeliveryQuest != null && this.sabotageDeliveryQuest.completed
        && (this.enforcersQuest == null || this.enforcersQuest.hidden);
  }

  get potiokSpyQuest() {
    return game.quests.getQuest("cristal-den/potioks-spy");
  }

  get potiokAssassinationQuest() {
    return game.quests.getQuest("cristal-den/bibins-potiok-assassination");
  }

  get rescueHerdQuest() {
    return game.quests.getQuest("cristal-den/bibins-rescue-herd");
  }

  onRescueQuestAccepted() {
    const quest = game.quests.addQuest("cristal-den/bibins-rescue-herd");
    quest.script.pushUniqueEvent("desc-intro-bibin");
  }

  reportRescueQuest() {
    if (this.rescueHerdQuest) {
      if (this.rescueHerdQuest.isObjectiveCompleted("rescue"))
        return "pinnedHerd/report-success";
      else if (this.rescueHerdQuest.failed)
        return "pinnedHerd/report-failure";
    }
  }

  onReportRescueQuest() {
    this.rescueHerdQuest.completed = true;
    this.rescueHerdQuest.completeObjective("report");
    game.player.inventory.addItemOfType("bottlecaps", this.rescueReward);
  }

  onReportFailedRescueQuest() {
    this.rescueHerdQuest.completeObjective("report");
  }

  canAskAboutGoldenHerdFriends() {
    const knowsConnection =
            (this.rescueHerdQuest && this.rescueHerdQuest.isObjectiveCrossedOff("rescue"))
         || (this.potiokSpyQuest && this.potiokSpyQuest.isObjectiveCompleted("learnAboutSavageConnection"));
    return knowsConnection && game.dataEngine.hasReputation("golden-herd");
  }

  canAskAboutThornhoofSiege() {
    const liftQuest = game.quests.getQuest("thornhoof/besiegedWalls");
    return game.quests.hasQuest("thornhoof/caravan") && (!liftQuest || !liftQuest.completed);
  }

  canReportOnRescueQuest() {
    return this.rescueHerdQuest != null && this.rescueHerdQuest.isObjectiveCrossedOff("rescue")
        && !this.rescueHerdQuest.isObjectiveCompleted("report");
  }

  onAssassinationQuestAccepted() {
    game.quests.addQuest("cristal-den/bibins-potiok-assassination");
  }

  onAssassinationQuestAlreadyDone() {
    game.quests.addQuest("cristal-den/bibins-potiok-assassination");
    this.potiokAssassinationQuest.completed = true;
  }

  canReportAssassinationQuest() {
    return this.potiokAssassinationQuest?.script?.canReport;
  }

  onAssassinationQuestReport() {
    this.potiokAssassinationQuest.completed = true;
  }

  get potiokAssassinationReward() {
    return this.potiokAssassinationQuest.script.reward || 500;
  }

  canStartThirdQuest() {
    return this.enforcersQuest != null && this.enforcersQuest.completed
        && (this.rescueHerdQuest == null || this.rescueHerdQuest.hidden);
  }

  canStartFourthQuest() {
    return this.rescueHerdQuest != null && this.rescueHerdQuest.completed
        && (this.potiokAssassinationQuest == null || this.potiokAssassinationQuest.hidden);
  }

  finishedAllQuests() {
    return this.potiokAssassinationQuest != null && this.potiokAssassinationQuest.completed;
  }

  canStartNextQuest() {
    return this.canStartSecondQuest() || this.canStartThirdQuest() || this.canStartFourthQuest() || this.finishedAllQuests();
  }

  goToNextQuestIntroState() {
    if (this.canStartSecondQuest())
      return "enforcers/intro";
    else if (this.canStartThirdQuest())
      return "pinnedHerd/intro";
    else if (this.canStartFourthQuest()) {
      if (allPotiokTargetsDead())
        return "potiokAssassination/already-done";
      else
        return "potiokAssassination/intro";
    }
    return "entry/no-more-work";
  }

  backToPreviousContext() {
    return "job-proposal-return";
  }

  // Herd talk
  herdPrompt() {
    switch (this.dialog.previousAnswer) {
    case "herd-ask-about-thornhoof":
      return { textKey: "about-herd/about-thornhoof", mood: "cocky" };
    case "ask-about-golden-herd":
    case "rescue-bring-up-golden-herd":
      return { textKey: "about-herd/intro", mood: "cocky" };
    case "herd-give-positive-opinion":
      return { textKey: "about-herd/about-strong-herd", mood: "smile" };
    }
  }

  onHerdCooperationAccepted() {
    // TODO ?
  }
}
