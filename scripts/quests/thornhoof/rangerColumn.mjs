import {QuestHelper} from "../helpers.mjs";
import * as Herd from "./herdState.mjs";

export default class extends QuestHelper {
  initialize() {
    this.model.location = "steel-rangers";
    this.model.addObjective("march", this.tr("march"));
  }

  getDescription() {
    let html = "<p>" + this.tr("description") + "</p>";

    if (this.model.hasVariable("outcome")) {
      html += "<p>" + this.tr(`desc-${this.model.getVariable("outcome")}`, {
        count: this.model.getVariable("survivors", 0)
      }) + "</p>";
    }
    return html;
  }

  get departed() {
    return this.model.hasVariable("departed");
  }

  depart() {
    this.model.setVariable("departed", 1);
    this.model.location = "thornhoof";
  }

  // Thornhoof resents the battery trade whatever the Elder was told
  arrive(survivors, abandoned = false) {
    this.model.setVariable("survivors", survivors);
    this.model.setVariable("outcome", abandoned ? "abandoned" : "arrived");
    game.setVariable("thornhoofPaladins", survivors);
    game.dataEngine.addReputation("thornhoof", -50);
    this.model.completeObjective("march");
    this.model.completed = true;
    Herd.locateCamp("sr");
    Herd.setManpowerReady();
  }

  wipedOut() {
    this.fail("wiped-out");
  }

  cancel() {
    this.fail("cancelled");
  }

  fail(outcome) {
    this.model.setVariable("outcome", outcome);
    this.model.failObjective("march");
    this.model.failed = true;
    Herd.loseRangerSupport();
  }

  get xpReward() {
    return 1500;
  }
}
