import DialogHelper from "../helpers.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";
import {marchToBattle} from "../../behaviour/thornhoof/battle.mjs";
import {afterDialog} from "../../behaviour/spawn.mjs";
import * as Research from "../../behaviour/thornhoof/research.mjs";
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";

// Answers about the Golden Herd. After Silvertide's death her lieutenant uses the same dialog,
// with his own lines under "lieutenant/" keys.
export default class SiegeHub extends DialogHelper {
  get isLieutenant() {
    return !!this.dialog.npc.script.isSiegeLieutenant;
  }

  line(key) {
    return this.isLieutenant ? `lieutenant/${key}` : key;
  }

  isSiegeActive() {
    Herd.syncSiegeObjectives();
    return Herd.isSiegeActive();
  }

  canReportHerdCamp() {
    return Herd.isSiegeActive() && !Herd.isCampLocated() && Herd.playerKnowsHerdCamp();
  }

  canStartBattle() {
    return Herd.canStartBattle();
  }

  reportHerdCamp() {
    Herd.locateCamp();
    return { textKey: this.line("siege/camp-reported"), mood: "smile" };
  }

  battleWarningText() {
    return { textKey: this.line("siege/battle-warning"), mood: "dubious" };
  }

  // Only the final map exists for now; the tribe maps will come before it
  startBattle() {
    Herd.startBattle();
    afterDialog(this.dialog.npc, "marchToBattle", marchToBattle);
    return { textKey: this.line("siege/battle-started"), mood: "cocky" };
  }

  // The levy: ponies willing to carry Beryl's battery into the fight. Silvertide cannot spare any of her own.
  get levyQuest() {
    return game.quests.getQuest("thornhoof/levy");
  }

  get volunteerCount() {
    return Research.volunteerCount();
  }

  get volunteersNeeded() {
    return Research.volunteersNeeded;
  }

  canAskAboutLevy() {
    if (Herd.isBattleStarted())
      return false;
    return !!this.levyQuest || (!!game.quests.getQuest("thornhoof/berylResearch")?.completed && Research.isBerylAlive());
  }

  canStartLevy() {
    return !this.levyQuest;
  }

  onAskedAboutLevy() {
    if (!this.levyQuest)
      return "levy/entry";
    return this.levyQuest.inProgress ? "levy/status" : "levy/status-done";
  }

  startLevy() {
    requireQuest("thornhoof/levy", QuestFlags.NormalQuest).script.countFugitives();
  }

  levyEntryText() { return { textKey: this.line("levy/entry"), mood: "neutral" }; }
  levyWhereText() { return { textKey: this.line("levy/where"), mood: "dubious" }; }
  levyStatusText() { return { textKey: this.line("levy/status"), mood: "neutral" }; }
  levyStatusDoneText() { return { textKey: this.line("levy/status-done"), mood: "smile" }; }

  // The refugees Leaf spared may have signed up before she even asked
  levyAcceptedText() {
    const ready = this.volunteerCount >= this.volunteersNeeded;

    return { textKey: this.line(ready ? "levy/accepted-ready" : "levy/accepted"), mood: ready ? "smile" : "neutral" };
  }

  get siegeCampReportKey() {
    switch (Herd.campLocationState()) {
    case "sr":
      return "siege/camp-known-sr";
    default:
      return "siege/camp-known";
    case 0:
      return "siege/camp-unknown";
    }
  }

  get siegeCampReport() {
    return this.dialog.t(this.line(this.siegeCampReportKey));
  }

  get siegeForceReport() {
    if (Herd.isManpowerReady())
      return this.dialog.t(this.line("siege/forces-ready"));
    if (Herd.isRangerSupportLost())
      return this.dialog.t(this.line("siege/forces-alone"));
    return this.dialog.t(this.line("siege/forces-missing"));
  }

  get siegeVerdict() {
    if (Herd.isBattleStarted())
      return this.dialog.t(this.line("siege/verdict-started"));
    return this.dialog.t(this.line(Herd.canStartBattle() ? "siege/verdict-ready" : "siege/verdict-waiting"));
  }
}
