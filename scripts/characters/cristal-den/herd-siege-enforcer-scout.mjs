import CharacterBehaviour from "./guard.mjs";
import toLevelExitAction from "../components/pathfinding/goToLevelExit.mjs";
import SeekAndDestroyComponent from "../components/seekAndDestroy.mjs";

export default class extends CharacterBehaviour {
  constructor(model) {
    super(model);
    // Once the herd war is declared, enforcers go after the herd, whether or not a fight is already going on
    this.seekAndDestroy = new SeekAndDestroyComponent(this, this.getHerdTarget.bind(this));
  }

  onLoaded() {
    if (super.onLoaded)
      super.onLoaded();
    this.seekAndDestroy.onLoaded();
  }

  getHerdTarget() {
    return Array.from(level.findGroup("herd").objects)
      .filter(herder => herder.isAlive())
      .sort((a, b) => a.getDistance(this.model) - b.getDistance(this.model))[0];
  }

  goToLevelExit() {
    const reschedule = () => this.model.tasks.addTask("goToLevelExit", 5000, 1);

    toLevelExitAction(this.model, reschedule);
  }
}
