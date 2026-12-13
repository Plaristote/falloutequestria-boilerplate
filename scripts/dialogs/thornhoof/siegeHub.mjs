import DialogHelper from "../helpers.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";
import {marchToBattle} from "../../behaviour/thornhoof/battle.mjs";
import {afterDialog} from "../../behaviour/spawn.mjs";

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
