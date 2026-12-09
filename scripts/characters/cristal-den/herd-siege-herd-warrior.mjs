import {CharacterBehaviour} from "./../character.mjs";
import toLevelExitAction from "../components/pathfinding/goToLevelExit.mjs";
import SeekAndDestroyComponent from "../components/seekAndDestroy.mjs";

export default class extends CharacterBehaviour {
  constructor(model) {
    super(model);
    // Once the herd goes on the offensive, its warriors hunt down the enforcers
    this.seekAndDestroy = new SeekAndDestroyComponent(this, this.getEnforcerTarget.bind(this));
  }

  onLoaded() {
    this.seekAndDestroy.onLoaded();
  }

  get enforcers() {
    const group = level.findGroup("scouts");

    return group ? Array.from(group.objects) : [];
  }

  isEnforcer(character) {
    return character.parent == level.findGroup("scouts");
  }

  getEnforcerTarget() {
    return this.enforcers
      .filter(enforcer => enforcer.isAlive())
      .sort((a, b) => a.getDistance(this.model) - b.getDistance(this.model))[0];
  }

  isInsideBuilding(character) {
    return level.getTileZone("building").isInside(character.position.x, character.position.y, character.floor);
  }

  // An enforcer coming into the herd's hideout (lured in by the player, for instance) is an enemy.
  // Enforcers seen through a window from outside are not: the siege is a standoff until then.
  onCharacterDetected(character) {
    if (this.isEnforcer(character)) {
      if (character.isAlive() && this.isInsideBuilding(character))
        level.script.declareHerdWar();
    }
    else
      super.onCharacterDetected(character);
  }

  initialize() {
    this.model.statistics.faction = "cristal-den-golden-herd";
    this.model.attacksOnSight = false;
  }

  goToLevelExit() {
    const reschedule = () => this.model.tasks.addTask("goToLevelExit", 5000, 1);

    toLevelExitAction(this.model, reschedule);
  }
}
