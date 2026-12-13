import DialogHelper from "../helpers.mjs";
import {skillCheck} from "../../cmap/helpers/checks.mjs";
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";
import {afterDialog} from "../../behaviour/spawn.mjs";

// The parley: the three chiefs sit in Stormhide's tent, and each needs a different reason to leave.
// One try each; the first chief to refuse ends it.
const speechTargets = { highcrest: 100, cinderjaw: 140, stormhide: 120 };
const chiefs = Object.keys(speechTargets);

export default class extends DialogHelper {
  get parley() {
    return game.quests.getQuest("thornhoof/parley");
  }

  canParley() {
    return Herd.canParley() || (!!this.parley && this.parley.inProgress);
  }

  startParley() {
    requireQuest("thornhoof/parley", QuestFlags.NormalQuest);
  }

  isUndecided(chief) {
    return !!this.parley && this.parley.inProgress && !this.parley.isObjectiveCompleted(chief);
  }

  canArgueHighcrest() { return this.isUndecided("highcrest"); }
  canArgueCinderjaw() { return this.isUndecided("cinderjaw"); }
  canArgueStormhide() { return this.isUndecided("stormhide"); }

  argue(chief) {
    if (!skillCheck(game.player, "speech", { target: speechTargets[chief] })) {
      this.parley.script.fail(chief);
      Herd.failParley();
      return "parley/failed";
    }
    this.parley.completeObjective(chief);
    if (chiefs.every(name => this.parley.isObjectiveCompleted(name))) {
      this.parley.script.succeed();
      Herd.endHerdThreat({ retreated: true });
      return "parley/agreed";
    }
  }

  argueHighcrest() { return this.argue("highcrest"); }
  argueCinderjaw() { return this.argue("cinderjaw"); }
  argueStormhide() { return this.argue("stormhide"); }

  // The chief who just gave in answers first
  councilText() {
    const previous = this.dialog.previousAnswer || "";

    if (previous.indexOf("argue-") == 0)
      return { textKey: "parley/yes-" + previous.substring(6), mood: "neutral" };
  }

  failedText() {
    const outcome = this.parley.getVariable("outcome", "refused-stormhide");

    return { textKey: "parley/no-" + outcome.substring(8), mood: "dubious" };
  }

  stepBack() {}

  // The camp breaks once the dialog closes
  herdLeaves() {
    afterDialog(this.dialog.npc, "herdLeaves", () => level.script.removeHerd());
  }
}
