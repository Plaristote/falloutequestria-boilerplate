import CharacterBehaviour from "./council-routine.mjs";
import * as Research from "../../behaviour/thornhoof/research.mjs";

export default class Beryl extends CharacterBehaviour {
  constructor(model) {
    super(model);
  }

  get dialog() {
    if (game.quests.getQuest("thornhoof/berylResearch") || Research.canStartResearch())
      return "thornhoof/beryl";
    return null;
  }

  onDied() {
    super.onDied();
    Research.onBerylDied();
  }

  get bed() {
    return level.findObject("residence.floor#0.appartment#2.bed");
  }

  goToWork() {
    this.model.actionQueue.pushMovement(37, 3, 0);
    this.model.actionQueue.start();
  }
}
