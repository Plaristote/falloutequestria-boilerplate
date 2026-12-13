import {QuestHelper} from "../helpers.mjs";
import * as Herd from "./herdState.mjs";

export default class extends QuestHelper {
  initialize() {
    this.model.location = "thornhoof";
    this.model.addObjective("meet-council", this.tr("go-to-council-room"));
  }

  getDescription() {
    const lines = ["description"];

    if (this.model.isObjectiveCompleted("meet-council"))
      lines.push("desc-council-offices");
    if (Herd.isCampLocated())
      lines.push("desc-camp-located");
    if (Herd.isManpowerReady())
      lines.push("desc-forces-ready");
    else if (Herd.isRangerSupportLost())
      lines.push("desc-no-rangers");
    if (Herd.isBattleStarted())
      lines.push("desc-battle");
    if (Herd.hasHerdRetreated())
      lines.push("desc-retreat");
    else if (Herd.isHerdBeaten())
      lines.push("desc-victory");
    return lines.map(line => "<p>" + this.tr(line) + "</p>").join("");
  }

  // Called at the end of the council meeting
  startGroupedQuest() {
    Herd.syncSiegeObjectives();
  }

  get xpReward() {
    return 5000;
  }
}
