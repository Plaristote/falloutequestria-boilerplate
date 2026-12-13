import * as Research from "../../behaviour/thornhoof/research.mjs";
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";
import * as Support from "../../behaviour/thornhoof/rangerSupport.mjs";

class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  getEntryPoint() {
    if (this.dialog.npc.hasVariable("dialogEntry")) {
      const value = this.dialog.npc.getVariable("dialogEntry");
      this.dialog.npc.unsetVariable("dialogEntry");
      return value;
    }
    if (this.shouldRebukeRangers)
      return "rangers/rebuke";
    if (this.dialog.npc.script.isInOffice)
      return "officeMeeting/entry";
  }

  // --- Reaction to the player handing the battery to the Steel Rangers.
  // Thornhoof is a free and independent city: Scroll takes the player's decision as a trespass on its destiny.
  get rangersRebuked() {
    return this.dialog.npc.getVariable("rebukedRangers", 0) == 1;
  }

  get shouldRebukeRangers() {
    return Support.rangersArrived() && Support.batteryGivenToRangers() && !this.rangersRebuked;
  }

  onRangersRebuked() {
    this.dialog.npc.setVariable("rebukedRangers", 1);
  }

  // The only thing left to do for him: the data about him in the laboratory terminal (only if the quest was taken)
  get labQuestDataPending() {
    return !this.labQuest.hidden && this.labQuest.inProgress
        && !this.labQuest.isObjectiveCompleted("holodisk")
        && !this.labQuest.hasVariable("holodiskRejected");
  }

  rangersClosing() {
    return this.labQuestDataPending ? "rangers/closing-task" : "rangers/closing";
  }

  onOfficeEntry() {
    if (this.rangersRebuked)
      return { textKey: "officeMeeting/entry-cold", mood: "angry" };
  }

  onCouncilMeetingEntryResponse() {
    console.log("onCouncilMeetingEntryResponse starts");
    const quest = game.quests.getQuest("thornhoof/besiegedWalls");
    let mood = "neutral";
    let text;
    switch (this.dialog.previousAnswer) {
    case "meeting-heroic-1":
      text = this.dialog.t("councilMeeting/heroic-reaction");
      mood = "smile";
      game.dataEngine.addReputation("thornhoof", 15);
      break ;
    case "meeting-mercenary-1":
      text = this.dialog.t("councilMeeting/mercenary-reaction");
      mood = "smile";
      game.dataEngine.addReputation("thornhoof", -10);
      quest.setVariable("rewardAdvantage", 1);
      break ;
    case "meeting-pacifist-1":
      text = this.dialog.t("councilMeeting/pacifist-reaction");
      mood = "dubious";
      break ;
    case "meeting-sarcasm-1":
      text = this.dialog.t("councilMeeting/sarcasm-reaction");
      mood = "angry";
      break ;
    }
    if (level.hasVariable("councilMeetingInteractionWait")) {
      level.unsetVariable("councilMeetingInteractionWait");
      level.findGroup("townhall.council-room").script.meetingScene.triggerNextStep();
    }
    level.setVariable("councilMeetingInteractedWith", 1);
    return this.councilMeetingEntryResponseReaction(text, mood);
  }

  councilMeetingEntryResponseReaction(text, mood) {
    return {
      text: text,
      mood: mood,
      answers: [
        {
          symbol: "councilMeeting/next",
          textHook: function() { return "[…]"; },
          state: "councilMeeting/quest-intro"
        }
      ]
    };
  }

  councilMeetingOnQuestIntro() {
    game.quests.getQuest("thornhoof/besiegedWalls").script.startGroupedQuest();
    ["thornhoof-scroll", "thornhoof-leaf", "thornhoof-beryl", "thornhoof-varka", "hoarfrost"].forEach(name => {
      const script = level.findObject(name)?.script;
      if (script) script.shouldRunRoutine = true;
    });
  }

  get labQuest() {
    return requireQuest("thornhoof/scrollQuest", QuestFlags.HiddenQuest);
  }

  // Once the Rangers have the battery, there is nothing left he could ask
  labQuestCanAsk() {
    return this.labQuest.hidden && !this.labQuestRangersHaveDevice;
  }

  labQuestTryToStart() {
    const crystalQuest = game.quests.getQuest("thornhoof/refugeesCrystals");
    const fightQuest = game.quests.getQuest("thornhoof/refugeesFight");

    if (fightQuest && fightQuest.completed)
      return "officeMeeting/lab-quest/intro";
    return "officeMeeting/not-ready";
  }

  labQuestTellAboutDangers() {
    this.labQuest.setVariable("toldAboutGhouls", 1);
  }

  labQuestTellAboutPastInIntro() {
    this.labQuest.setVariable("confessedInIntro", 1);
  }

  labQuestCanPress() {
    return game.player.statistics.intelligence >= 8 || game.player.statistics.speech >= 105;
  }

  labQuestCanPressFurther() {
    return this.labQuest.hasVariable("toldAboutGhouls") && game.player.statistics.intelligence >= 5;
  }

  labQuestCanNegociateExtra() {
    return this.labQuest.hasVariable("askedReward");
  }

  labQuestAskReward() {
    this.labQuest.setVariable("askedReward", 1);
  }

  get labQuestExtraPayment() {
    return 200;
  }

  get labQuestUpfrontPayment() {
    return 300;
  }

  get labQuestBarterTotal() {
    return 10000;
  }

  get labQuestPayment() {
    return this.labQuest.script.capsReward;
  }

  labQuestCanBarterReward() {
    return game.player.statistics.barter > 74;
  }

  labQuestBarterReward() {
    this.labQuest.script.capsReward = this.labQuestBarterTotal - this.labQuestUpfrontPayment;
    game.player.inventory.addItemOfType("bottlecaps", this.labQuestUpfrontPayment);
  }

  labQuestAddExtraPayment() {
    this.labQuest.script.capsReward += this.labQuestExtraPayment;
  }

  labQuestAskedAboutReward() {
    this.labQuest.setVariable("askedReward", 1)
  }

  labQuestAccepted() {
    const key = this.dialog.npc.inventory.getItemOfType("thornhoof-laboratory-key");

    this.labQuest.hidden = false;
    if (key) {
      this.dialog.npc.inventory.removeItem(key);
      game.player.inventory.addItem(key);
    }
    game.player.inventory.addItemOfType("thornhoof-lab-quest-holodisk");
  }

  labQuestCanReport() {
    return !this.labQuest.hidden && this.labQuest.inProgress;
  }

  labQuestCanGiveDevice() {
    return this.labQuest.inProgress && game.player.inventory.count("thornhoof-laboratory-device") > 0;
  }

  get labQuestRangersHaveDevice() {
    const quest = game.quests.getQuest("steel-rangers/hoarfrostQuest");
    return !!(quest && quest.completed);
  }

  get labQuestRebukedForDevice() {
    return this.rangersRebuked && this.labQuestRangersHaveDevice;
  }

  get labQuestDeviceSettled() {
    return this.labQuest.hasVariable("reportedDevice") || this.labQuestRangersHaveDevice;
  }

  labQuestDeviceGivenToRangers() {
    return this.labQuest.inProgress && this.labQuestRangersHaveDevice;
  }

  labQuestOpenReport() {
    if (this.labQuestRebukedForDevice)
      return "officeMeeting/lab-quest/report/followup-holodisk-cold";
    if (this.labQuestDeviceSettled)
      return "officeMeeting/lab-quest/report/followup-holodisk";
  }

  labQuestReportedDevice() {
    game.player.inventory.removeItemOfType("thornhoof-laboratory-device");
    this.labQuest.setVariable("reportedDevice", 1);
    Research.onBatteryGivenToScroll();
  }

  labQuestCanReportHolodisk() {
    return this.labQuestCanConfirmHolodiskTask && !this.labQuest.hasVariable("reportedHolodisk");
  }

  labQuestReportedHolodisk() {
    this.labQuest.setVariable("reportedHolodisk", 1);
  }

  labQuestReportFollowup() {
    const holodiskSettled = this.labQuest.hasVariable("reportedHolodisk")
                         || this.labQuest.hasVariable("holodiskRejected");

    if (holodiskSettled && this.labQuestDeviceSettled)
      return "officeMeeting/lab-quest/report/done";
  }

  labQuestPayReward() {
    game.player.inventory.addItemOfType("bottlecaps", this.labQuestPayment);
  }

  labQuestCompleteReport() {
    // The report objective is only added once both tasks are done, which a lie or a refusal skips
    if (!this.labQuest.hasObjective("report"))
      this.labQuest.addObjective("report", this.labQuest.script.tr("report"));
    this.labQuest.completeObjective("report");
  }

  labQuestConfirmed() {
    const rangersHaveDevice = this.labQuestRangersHaveDevice;

    this.labQuestCompleteReport();
    if (rangersHaveDevice)
      return { textKey: "officeMeeting/lab-quest/report/done-half" };
  }

  labQuestAskRewardText() {
    return this.dialog.t(
      this.labQuest.hasVariable("askedReward")
        ? "lab-quest/ask-reward-alt"
        : "lab-quest/ask-reward"
      );
  }

  get labQuestCanConfirmHolodiskTask() {
    return this.labQuest.isObjectiveCompleted("holodisk");
  }

  labQuestCanRejectHolodisk() {
    return !this.labQuest.isObjectiveCompleted("holodisk")
        && !this.labQuest.hasVariable("holodiskRejected")
        && this.labQuest.hasVariable("foundScrollLogs"); // TODO maybe something else checking the logs were actually read
  }

  // With the shaman's lattice, he can be talked into resuming the work which went wrong
  canProposeMend() {
    return !!game.quests.getQuest("thornhoof/batteryCharge")?.inProgress
      && game.getVariable("shamanGaveLattice", 0) == 1 && game.getVariable("scrollRetriesMend", 0) != 1
      && !Research.isResearchWiped();
  }

  agreeToMend() {
    game.setVariable("scrollRetriesMend", 1);
  }

  labQuestRejectHolodisk() {
    this.labQuest.setVariable("holodiskRejected", 1);
    if (this.labQuestDeviceSettled)
      this.labQuestCompleteReport();
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
