import {QuestHelper, QuestFlags, requireQuest} from "../helpers.mjs";
import * as Herd from "../thornhoof/herdState.mjs";

export default class extends QuestHelper {
  initialize() {
    this.model.location = "steel-rangers";
    this.model.addObjective("meet-elder", this.tr("meet-elder"));
  }

  getDescription() {
    let html = "<p>" + this.tr("description") + "</p>";

    if (this.model.hasVariable("outcome"))
      html += "<p>" + this.tr(`desc-${this.model.getVariable("outcome")}`) + "</p>";
    return html;
  }

  meetElder() {
    if (!this.model.isObjectiveCompleted("meet-elder")) {
      this.model.completeObjective("meet-elder");
      this.model.addObjective("convince", this.tr("convince"));
    }
  }

  convince() {
    this.meetElder();
    this.model.setVariable("outcome", "accepted");
    this.model.completeObjective("convince");
    this.model.completed = true;
    requireQuest("thornhoof/rangerColumn", QuestFlags.NormalQuest);
  }

  // reason: "refused", "disapproved" or "attacked". There is no second audience.
  refuse(reason) {
    this.model.setVariable("outcome", reason);
    if (this.model.hasObjective("convince"))
      this.model.failObjective("convince");
    else
      this.model.failObjective("meet-elder");
    this.model.failed = true;
    Herd.loseRangerSupport();
  }

  get xpReward() {
    return 750;
  }
}
