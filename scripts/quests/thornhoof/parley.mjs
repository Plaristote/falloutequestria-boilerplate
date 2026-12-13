import {QuestHelper} from "../helpers.mjs";

// All three chiefs must be convinced, in any order. The first refusal ends the parley.
export default class extends QuestHelper {
  initialize() {
    this.model.location = "golden-herd";
    ["highcrest", "cinderjaw", "stormhide"].forEach(name => this.model.addObjective(name, this.tr(name)));
  }

  getDescription() {
    let html = "<p>" + this.tr("description") + "</p>";

    if (this.model.hasVariable("outcome"))
      html += "<p>" + this.tr(`desc-${this.model.getVariable("outcome")}`) + "</p>";
    return html;
  }

  succeed() {
    this.model.setVariable("outcome", "agreed");
    this.model.completed = true;
  }

  fail(chief) {
    this.model.setVariable("outcome", `refused-${chief}`);
    this.model.failObjective(chief);
    this.model.failed = true;
  }

  get xpReward() {
    return 4000;
  }
}
