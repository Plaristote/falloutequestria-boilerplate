import DialogHelper from "../../helpers.mjs";
import {
  canWarnPotioksAboutBibin,
  canReportSabotageToMatriarch,
  sabotageReportedToMatriarch,
  bibinSabotageReportedToMatriarch,
  wasSaboteurInterrogatedByBibin
} from "../../../quests/hillburrow/sabotage.mjs";
import {
  hasPotiokSpyQuest,
  foundPotiokSpy,
  learnedAboutSavageConnection
} from "../../../quests/cristal-den/potioks-spy.mjs";
import {enforcersKnowAboutHerdScouts} from "../../../quests/cristal-den/copper.mjs";
import {RanchAccess} from "../../../levels/cristal-den-ranch.mjs";
import {skillContest} from "../../../cmap/helpers/checks.mjs";
import {HEIRS, isHeirDead} from "../../../quests/cristal-den/potioks.mjs";
import {SlaversCondition} from "../../../quests/cristal-den/bibins-final-battle.mjs";
import {
  Rating,
  rateHeir,
  hasRatedHeir,
  canDiscussSuccession,
  canSuggestTrout,
  suggestHeir,
  getSuggestedHeir,
  resolveMatriarchChoice,
  finalizeHeir,
  getChosenHeir,
  setRefusedToChoose,
  wasSuccessionIntroduced,
  markSuccessionIntroduced
} from "../../../quests/cristal-den/heir-selection.mjs";
import {
  rewanSecurityQuestCanStart,
  rewanSecurityQuestCanReport,
  rewanSecurityAcceptToGo,
  rewanSecurityReportedToMatriarch
} from "../../../quests/cristal-den/rewan-security.mjs";
import {hasSuitcaseBeenOpened} from "../../../quests/cristal-den/bibins-sabotage-delivery.mjs";
import {QuestFlags} from "../../../quests/helpers.mjs";
import {
  craftyWorkshopQuestCanStart,
  craftyWorkshopQuestCanReport,
  craftyWorkshopAcceptToGo,
  craftyWorkshopReportedToMatriarch
} from "../../../quests/cristal-den/crafty-workshop.mjs";

export default class Dialog extends DialogHelper  {
  constructor(dialog) {
    super(dialog);
  }

  getEntryPoint() {
    const firstMeeting = this.firstMeetingCheck();
    let entryPoint = "intrusion";

    if (this.dialog.npc.hasVariable("sabotagePrompt")) {
      this.dialog.npc.unsetVariable("sabotagePrompt");
      entryPoint = "sabotage/entry";
    } else if (this.dialog.npc.hasVariable("jobPrompt")) {
      this.dialog.npc.unsetVariable("jobPrompt");
      entryPoint = "sneak-job/apply/entry";
    } else if (this.bibinBattleQuest?.completed && !this.dialog.npc.hasVariable("bibinBattleWonAcknowledged")) {
      this.dialog.npc.setVariable("bibinBattleWonAcknowledged", 1);
      entryPoint = "bibin-investigation/battle/won";
    } else if (this.bibinBattleQuest?.failed && !this.dialog.npc.hasVariable("bibinBattleLostAcknowledged")) {
      this.dialog.npc.setVariable("bibinBattleLostAcknowledged", 1);
      entryPoint = "bibin-investigation/battle/lost";
    } else if (this.bibinKilledIndependently && !this.dialog.npc.hasVariable("bibinOutOfBandKillAcknowledged")) {
      this.dialog.npc.setVariable("bibinOutOfBandKillAcknowledged", 1);
      entryPoint = "bibin-investigation/killed-out-of-band";
    } else if (canDiscussSuccession() && !wasSuccessionIntroduced()) {
      // She has heard about every living heir: she brings up the succession herself.
      markSuccessionIntroduced();
      entryPoint = "heirs/succession/intro";
    } else if (!firstMeeting) {
      entryPoint = "prompt";
    }
    return entryPoint;
  }

  grantAccess() {
    level.setVariable("access", 2);
  }

  wasSentByBitty() {
    return canWarnPotioksAboutBibin();
  }

  wasSentByPat() {
    return level.getVariable("sentByPat", 0) == 1 && !hasPotiokSpyQuest();
  }

  wasSentByEnforcers() {
    return game.getVariable("cristalDenEnforcersRecommendToPotiok", 0) == 1 && !hasPotiokSpyQuest();
  }

  wasSentByBibin() {
    return game.quests.hasQuest("cristal-den/bibins-potiok-assassination");
  }

  get bibinDead() {
    return game.hasVariable("bibinDead");
  }

  get bibinKilledIndependently() {
    return this.bibinDead && this.bibinBattleQuest?.completed !== true;
  }

  // BEGIN Bibin Investigation/Battle
  get investigateBibinQuest() {
    return game.quests.getQuest("cristal-den/investigate-bibin");
  }

  get bibinInvestigationOver() {
    return this.investigateBibinQuest?.completed === true;
  }

  canOfferBibinInvestigation() {
    return !this.bibinKilledIndependently && this.sneakJobQuest?.completed && !this.investigateBibinQuest;
  }

  get playerIsEnemyWithBibin() {
    return game.diplomacy.areEnemies("player", "bibins-band");
  }

  isPlayerEnemyWithBibin() {
    return this.playerIsEnemyWithBibin;
  }

  get bibinInvestigationReward() {
    return this.dialog.npc.getVariable("bibinInvestigationReward", 750);
  }

  set bibinInvestigationReward(value) {
    this.dialog.npc.setVariable("bibinInvestigationReward", value);
  }

  get bibinInvestigationIncreasedReward() {
    return this.bibinInvestigationReward + 250;
  }

  bibinInvestigationCanNegociateReward() {
    return this.bibinInvestigationReward < 1000;
  }

  bibinInvestigationNegociateReward() {
    if (skillContest(game.player, this.dialog.npc, "barter") == game.player) {
      this.bibinInvestigationReward = this.bibinInvestigationIncreasedReward;
      return "bibin-investigation/offer/negociate-success";
    }
    return "bibin-investigation/offer/negociate-failure";
  }

  startBibinInvestigation() {
    game.quests.addQuest("cristal-den/investigate-bibin");
  }

  get bibinRescueHerdQuest() {
    return game.quests.getQuest("cristal-den/bibins-rescue-herd");
  }

  canOpenBibinReport() {
    return !this.bibinKilledIndependently && game.quests.hasQuest("cristal-den/investigate-bibin") &&
           (this.canReportHerdConnection() || this.canReportHerdLetter() || this.canReportNote() || this.canReportSuitcase());
  }

  get bibinTiesAlreadyConfirmed() {
    return this.investigateBibinQuest?.isObjectiveCompleted("confirmTies") === true;
  }

  canReportHerdConnection() {
    return this.investigateBibinQuest && !this.bibinTiesAlreadyConfirmed
        && this.investigateBibinQuest.script.metHerdLeader === true;
  }

  canReportHerdLetter() {
    return this.investigateBibinQuest && !this.bibinTiesAlreadyConfirmed
        && this.investigateBibinQuest.script.hasHerdLetter === true;
  }

  reportHerdLetter() {
    this.confirmBibinTies();
  }

  canReportNote() {
    return this.investigateBibinQuest && !this.bibinTiesAlreadyConfirmed
        && this.investigateBibinQuest.script.canReportOutpostNote();
  }

  canReportSuitcase() {
    return !this.dialog.npc.hasVariable("bibinInvolvedInSabotage") && hasSuitcaseBeenOpened();
  }

  reportHerdConnection() {
    this.confirmBibinTies();
  }

  reportNote() {
    this.confirmBibinTies();
  }

  confirmBibinTies() {
    this.investigateBibinQuest.completeObjective("confirmTies");
    game.player.inventory.addItemOfType("bottlecaps", this.bibinInvestigationReward);
  }

  reportSuitcase() {
    this.dialog.npc.setVariable("bibinInvolvedInSabotage", 1);
  }

  canOrganizeBibinBattle() {
    return !this.bibinKilledIndependently && this.bibinTiesAlreadyConfirmed
        && !game.quests.hasQuest("cristal-den/bibins-final-battle")
        && !game.quests.hasQuest("cristal-den/bibins-potiok-assassination");
  }

  startBibinBattlePrep() {
    game.quests.addQuest("cristal-den/bibins-final-battle");
  }

  get bibinBattleQuest() {
    return game.quests.getQuest("cristal-den/bibins-final-battle");
  }

  canTriggerBibinBattle() {
    return !this.bibinKilledIndependently && this.bibinBattleQuest?.inProgress === true;
  }

  canTriggerBibinBattleWithAllSupport() {
    return this.bibinBattleQuest.isObjectiveCompleted("recruitSlavers")
        && this.bibinBattleQuest.isObjectiveCompleted("recruitCaravaneers")
  }

  canTriggerBibinBattleWithCaravanSupport() {
    return !this.bibinBattleQuest.isObjectiveCompleted("recruitSlavers")
        && this.bibinBattleQuest.isObjectiveCompleted("recruitCaravaneers")
  }

  canTriggerBibinBattleWithSlaverSupport() {
    return this.bibinBattleQuest.isObjectiveCompleted("recruitSlavers")
        && !this.bibinBattleQuest.isObjectiveCompleted("recruitCaravaneers")
  }

  // BEGIN Slavers' condition: the boss wants an end to the Potioks' discount on slaves
  slaversConditionPending() {
    return this.bibinBattleQuest.script.slaversCondition === SlaversCondition.Pending
        && !this.bibinBattleQuest.isObjectiveCompleted("recruitSlavers");
  }

  hasBusinessAcumen() {
    return game.player.statistics.barter > 65;
  }

  lacksBusinessAcumen() {
    return !this.hasBusinessAcumen();
  }

  rejectSlaversCondition() {
    this.bibinBattleQuest.script.slaversCondition = SlaversCondition.Rejected;
  }

  acceptSlaversCondition() {
    this.bibinBattleQuest.script.slaversCondition = SlaversCondition.Accepted;
    this.bibinBattleQuest.script.onSlaversRecruited();
  }
  // END Slavers' condition

  triggerBibinBattle() {
    this.bibinBattleQuest.script.startBattle();
  }

  grantHenchponyStatus() {
    game.player.statistics.togglePerk("potion-henchpony", true);
  }

  matriarchTurnsHostile() {
    game.diplomacy.setAsEnemy(true, "player", "potioks");
  }

  acknowledgeBibinKilledIndependently() {
    if (this.investigateBibinQuest && !this.investigateBibinQuest.completed)
      this.investigateBibinQuest.failed = true;
  }

  // The heirs program starts once Hillburrow has been dealt with: either the
  // sabotage was reported to her, or Bitty can't be reported on anymore.
  get heirsProgramOpen() {
    const sabotage = this.saboteurQuest;

    return isHeirDead("bitty")
        || !!sabotage && (sabotage.failed || sabotage.isObjectiveCompleted("mustWarnPotioksAboutBibin"));
  }

  get heirJobs() {
    return [
      {
        id: "rewan",
        entryState: "heirs/rewan/init/entry",
        canStart: rewanSecurityQuestCanStart
      },
      {
        id: "crafty",
        entryState: "heirs/crafty/init/entry",
        canStart: craftyWorkshopQuestCanStart
      }
    ];
  }

  heirsRewanAcceptToGo() {
    rewanSecurityAcceptToGo();
  }

  heirsCraftyAcceptToGo() {
    craftyWorkshopAcceptToGo();
  }

  canAskMoreJobs() {
    if (this.canOfferBibinInvestigation())
      return true;
    if (!this.heirsProgramOpen)
      return false;
    if (this.heirJobs.some((job) => job.canStart()))
      return true;
    return canDiscussSuccession();
  }

  askMoreJobs() {
    if (this.canOfferBibinInvestigation())
      return "bibin-investigation/offer/entry";

    const next = this.heirJobs.find((job) => job.canStart());

    if (next)
      return next.entryState;
    if (canDiscussSuccession())
      return "heirs/succession/entry";
    return "no-jobs-available";
  }

  // Reporting hooks: each just remembers which heir this conversation is
  // about, so the shared "heirs/leadership/*" appreciation subtree below
  // knows who to rate. The static "state" on the corresponding answer
  // handles the actual navigation, these hooks are side-effect only.
  reportOnBitty() {
    this.dialog.npc.setVariable("currentHeirAudit", "bitty");
  }

  reportOnRewan() {
    this.dialog.npc.setVariable("currentHeirAudit", "rewan");
  }

  reportOnCrafty() {
    this.dialog.npc.setVariable("currentHeirAudit", "crafty");
  }

  canReportOnRewan() {
    return rewanSecurityQuestCanReport();
  }

  canReportOnCrafty() {
    return craftyWorkshopQuestCanReport();
  }

  get currentHeirAudit() {
    return this.dialog.npc.getVariable("currentHeirAudit");
  }

  get currentHeirName() {
    return HEIRS[this.currentHeirAudit]?.name;
  }

  rateHeirGood() {
    rateHeir(this.currentHeirAudit, Rating.POSITIVE);
  }

  rateHeirMedium() {
    rateHeir(this.currentHeirAudit, Rating.NEUTRAL);
  }

  rateHeirBad() {
    rateHeir(this.currentHeirAudit, Rating.NEGATIVE);
  }

  rateHeirSkip() {
    // "I don't have an opinion" still counts as having reported on the heir,
    // otherwise the player could never get to the succession.
    rateHeir(this.currentHeirAudit, Rating.NONE);
  }

  // Bitty is rated in the Hillburrow sabotage debrief ("bitty-appreciation-*").
  rateBittyGood() {
    rateHeir("bitty", Rating.POSITIVE);
  }

  rateBittyMedium() {
    rateHeir("bitty", Rating.NEUTRAL);
  }

  rateBittyBad() {
    rateHeir("bitty", Rating.NEGATIVE);
  }

  rateBittySkip() {
    rateHeir("bitty", Rating.NONE);
  }

  // Leadership question, phrased for the heir being audited.
  heirLeadershipEntry() {
    return { textKey: `heirs/leadership/entry-${this.currentHeirAudit}` };
  }

  // Runs on "heirs/<heir>/report-details": the debrief is over for that heir.
  heirDebriefDone() {
    switch (this.currentHeirAudit) {
    case "rewan":
      rewanSecurityReportedToMatriarch();
      break ;
    case "crafty":
      craftyWorkshopReportedToMatriarch();
      break ;
    }
  }

  // After the last debrief she goes straight to the succession.
  afterHeirReport() {
    return canDiscussSuccession() ? "heirs/succession/entry" : "prompt";
  }

  // After the shared appreciation exchange, route back into whichever
  // heir's own report content (the actual news) started this conversation.
  continueToHeirReportDetails() {
    return `heirs/${this.currentHeirAudit}/report-details`;
  }

  canSuggestTroutAsHeir() {
    return canSuggestTrout();
  }

  hasRatedBitty() {
    return !isHeirDead("bitty") && hasRatedHeir("bitty");
  }

  hasRatedRewan() {
    return !isHeirDead("rewan") && hasRatedHeir("rewan");
  }

  hasRatedCrafty() {
    return !isHeirDead("crafty") && hasRatedHeir("crafty");
  }

  suggestBitty() {
    suggestHeir("bitty");
  }

  suggestRewan() {
    suggestHeir("rewan");
  }

  suggestCrafty() {
    suggestHeir("crafty");
  }

  suggestTrout() {
    suggestHeir("trout");
  }

  // Her reaction to the player's pick, in character. She goes along with a
  // pick she can live with, and overrides one the player themself rated
  // badly when a better-rated heir is alive (see resolveMatriarchChoice).
  reactToSuggestion() {
    const suggested = getSuggestedHeir();
    const result = resolveMatriarchChoice(suggested);

    if (result.agrees)
      return { textKey: `heirs/succession/react-${suggested}` };
    return { textKey: `heirs/succession/override-${result.heir}`, mood: "angry" };
  }

  refuseToChooseHeir() {
    setRefusedToChoose();
  }

  finalizeSuggestedHeir() {
    finalizeHeir();
  }

  successionDone() {
    return { textKey: `heirs/succession/done-${getChosenHeir()}` };
  }

  get knowsAboutGoldenHerdAndBibin() {
    return learnedAboutSavageConnection() || enforcersKnowAboutHerdScouts();
  }

  get sneakJobReward() {
    return this.dialog.npc.getVariable("sneakJobReward", 500);
  }

  set sneakJobReward(value) {
    this.dialog.npc.setVariable("sneakJobReward", value);
  }

  get sneakJobIntroduced() {
    return this.dialog.npc.getVariable("toldAboutSpyJob", 0) == 1;
  }

  set sneakJobIntroduced(value) {
    level.setVariable("canAskForWork", value ? 0 : 1);
    this.dialog.npc.setVariable("toldAboutSpyJob", value ? 1 : 0);
  }

  sneakJobIntroduce() {
    this.sneakJobIntroduced = true;
  }

  sneakJobCanNegociateReward() {
    return this.sneakJobReward < 750;
  }

  sneakJobNegociateReward() {
    if (skillContest(game.player, this.dialog.npc, "barter") == game.player) {
      this.sneakJobReward = 750;
      return "sneak-job/increase-reward";
    }
    return "sneak-job/reward-not-increased";
  }

  sneakJobAccepted() {
    game.quests.addQuest("cristal-den/potioks-spy");
  }

  sneakJobCanReenter() {
    return this.sneakJobIntroduced && !hasPotiokSpyQuest();
  }

  get sneakJobQuest() {
    return game.quests.getQuest("cristal-den/potioks-spy");
  }

  // The quest also exists, hidden, when the player found the spy before being given the job:
  // the matriarch must not act as if she had hired them.
  sneakJobIsOngoing() {
    return this.sneakJobQuest && this.sneakJobQuest.inProgress && !this.sneakJobQuest.hidden;
  }

  sneakJobFoundBeforeHire() {
    const quest = this.sneakJobQuest;

    return quest && quest.hidden && quest.inProgress && quest.isObjectiveCompleted("findSpy");
  }

  sneakJobSpyKilled() {
    return this.sneakJobQuest && this.sneakJobQuest.getVariable("killedSpy", 0) == 1;
  }

  sneakJobHasFoundSpy() {
    return this.sneakJobQuest && this.sneakJobQuest.isObjectiveCompleted("findSpy");
  }

  sneakJobSpyFoundAndAlive() {
    return this.sneakJobHasFoundSpy() && !this.sneakJobQuest.isObjectiveCompleted("solveSpy");
  }

  sneakJobSpySolved() {
    return this.sneakJobQuest.isObjectiveCompleted("solveSpy");
  }

  sneakJobSpyTalked() {
    return this.sneakJobQuest.isObjectiveCompleted("learnAboutConfession");
  }

  sneakJobSavageConnection() {
    return this.sneakJobQuest.isObjectiveCompleted("learnAboutSavageConnection");
  }

  sneakJobFinished() {
    game.player.inventory.addItemOfType("bottlecaps", this.sneakJobReward);
    this.sneakJobQuest.completeObjective("report");
  }

  saboteurWasInterrogated() {
    return wasSaboteurInterrogatedByBibin();
  }

  saboteurCanReport() {
    return canReportSabotageToMatriarch();
  }

  get saboteurQuest() {
    return game.quests.getQuest("hillburrow/sabotage");
  }

  saboteurAcceptToGo() {
    const quest = game.quests.addQuest("hillburrow/sabotage", QuestFlags.HiddenQuest);

    game.worldmap.revealCity("hillburrow");
    quest.script.sentByMatriarch = true;
  }

  saboteurCanTellAboutBibinInvolvement() {
    return !this.dialog.npc.hasVariable("bibinInvolvedInSabotage");
  }

  saboteurToldAboutBibinInvolvement() {
    this.dialog.npc.setVariable("bibinInvolvedInSabotage", 1);
  }

  endSabotageReport() {
    sabotageReportedToMatriarch();
  }

  endSabotageReportWithBibinInvolvement() {
    bibinSabotageReportedToMatriarch();
  }
}
