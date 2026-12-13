import {QuestHelper, QuestFlags, requireQuest} from "../helpers.mjs";
import * as Herd from "./herdState.mjs";

export default class extends QuestHelper {
  initialize() {
    this.model.location = "thornhoof";
    this.model.addObjective("talk-beryl", this.tr("talk-beryl"));
  }

  meetBeryl() {
    this.model.completeObjective("talk-beryl");
    this.model.completed = true;
    if (!Herd.isCampLocated())
      requireQuest("thornhoof/resonator", QuestFlags.NormalQuest);
    requireQuest("thornhoof/batteryCharge", QuestFlags.NormalQuest);
    requireQuest("thornhoof/levy", QuestFlags.NormalQuest).script.countFugitives();
  }
}
