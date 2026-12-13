import {CharacterBehaviour} from "../../character.mjs";

// Where he disappears, on floor 1
const exit = {x: 13, y: 13, z: 0};

export default class extends CharacterBehaviour {
  get fleeing() {
    return this.model.hasVariable("fleeing");
  }

  get dialog() {
    return this.fleeing ? null : "capital/obsidian/scavenger";
  }

  get hasReachedExit() {
    const position = this.model.position;

    return (position.z || 0) === exit.z
        && Math.abs(position.x - exit.x) <= 1
        && Math.abs(position.y - exit.y) <= 1;
  }

  flee() {
    if (this.fleeing)
      return ;
    this.model.setVariable("fleeing", 1);
    this.model.tasks.addUniqueTask("fleeTick", 500, 0);
  }

  // Outside of combat
  fleeTick() {
    if (!this.model.isAlive())
      this.model.tasks.removeTask("fleeTick");
    else if (this.hasReachedExit)
      this.vanish();
    else if (!level.isInCombat(this.model) && this.model.actionQueue.isEmpty()) {
      this.model.actionQueue.pushMovement(exit.x, exit.y, exit.z);
      this.model.actionQueue.start();
    }
  }

  // In combat he never fights: he runs
  onTurnStart(isContinuation = false) {
    this.flee();
    if (this.hasReachedExit)
      return this.vanish();
    if (!isContinuation && this.model.actionPoints > 0) {
      this.model.actionQueue.reset();
      this.model.actionQueue.pushMovement(exit.x, exit.y, exit.z);
      this.model.actionQueue.start();
      if (!this.model.actionQueue.isEmpty())
        return true;
    }
    level.passTurn(this.model);
  }

  onAttacked(dealer, damage, flags) {
    super.onAttacked(dealer, damage, flags);
    this.flee();
  }

  vanish() {
    level.deleteObject(this.model);
  }
}
