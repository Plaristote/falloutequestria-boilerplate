import {QuestHelper} from "../helpers.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";

export default class extends QuestHelper {
  initialize() {
    this.model.location = "steel-rangers";
    if (!Council.isRangerMember())
      this.model.addObjective("join", this.tr("join"));
    this.model.addObjective("collect", this.tr("collect"));
  }

  getDescription() {
    return "<p>" + this.tr("description") + "</p>";
  }

  collect() {
    if (this.model.hasObjective("join"))
      this.model.completeObjective("join");
    this.model.completeObjective("collect");
    this.model.completed = true;
  }
}
