import {QuestHelper} from "../helpers.mjs";
import * as Herd from "./herdState.mjs";

// One objective per tribe: the Tall Manes, the Ashed Manes, then the Grass Manes and Stormhide
const chiefObjectives = ["highcrest", "cinderjaw"];

export default class extends QuestHelper {
  initialize() {
    // If Stormhide died before the assault, what is left on the last map is to break his warriors
    this.model.setVariable("target", Herd.isStormhideAlive() ? "stormhide" : "rout");
    this.model.location = "golden-herd";
    this.model.addObjective(chiefObjectives[0], this.tr(chiefObjectives[0]));
  }

  // The last objective: kill Stormhide, or break his warriors if he is already dead
  get target() {
    return this.model.getVariable("target", "stormhide");
  }

  getDescription() {
    let html = "<p>" + this.tr("description") + "</p>";

    if (this.model.isObjectiveCompleted("highcrest"))
      html += "<p>" + this.tr(Herd.hasHighcrestYielded() ? "desc-highcrest-yielded" : "desc-highcrest") + "</p>";
    if (this.model.isObjectiveCompleted("cinderjaw"))
      html += "<p>" + this.tr("desc-cinderjaw") + "</p>";
    if (this.model.completed)
      html += "<p>" + this.tr("desc-victory") + "</p>";
    return html;
  }

  // index: 0 Tall Manes, 1 Ashed Manes, 2 Grass Manes
  stageWon(index) {
    if (index >= 2)
      return this.win();
    this.model.completeObjective(chiefObjectives[index]);
    const next = index + 1 < 2 ? chiefObjectives[index + 1] : this.target;

    if (!this.model.hasObjective(next))
      this.model.addObjective(next, this.tr(next));
  }

  win() {
    this.model.completeObjective(this.target);
    this.model.completed = true;
    Herd.endHerdThreat();
  }

  get xpReward() {
    return 3000;
  }
}
