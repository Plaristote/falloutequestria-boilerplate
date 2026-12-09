import {CharacterBehaviour} from "../character.mjs";

const lethalOverkill = 20;

export class Boxer extends CharacterBehaviour {
  constructor(model) {
    super(model);
  }

  initialize() {
    this.model.tasks.addUniqueTask("updateRoutine", 10000 + Math.random() * 4321, 0);
  }

  get gym() {
    return this.model.parent;
  }

  get isFightingInRing() {
    return this.gym.script.combatOngoing && this.gym.script.ringCharacters.indexOf(this.model) >= 0;
  }

  get trainingAppliance() {
    const it = parseInt(this.model.objectName[6]) - 1;
    return this.gym.script.trainingAppliances[it];
  }

  get isPlayerOpponent() {
    return this.gym.script.isPlayerOpponent(this.model);
  }

  // In the ring, a punch is not supposed to kill: unless the blow is an outrageous
  // overkill, the boxer is left with one hit point and the fight is won by K.O.
  mitigateDamage(damage, type, dealer) {
    if (this.isPlayerOpponent) {
      const hitPoints = this.model.statistics.hitPoints;

      if (damage >= hitPoints && damage < hitPoints + lethalOverkill) {
        this.shouldTriggerPlayerVictory = true;
        console.log(`Boxer ${this.model.objectName}: lethal blow from ${dealer ? dealer.objectName : "unknown"} mitigated`);
        return hitPoints - 1;
      }
    }
    return damage;
  }

  onDamageTaken(damage, dealer) {
    super.onDamageTaken(damage, dealer);
    if (this.shouldTriggerPlayerVictory) {
      this.shouldTriggerPlayerVictory = false;
      this.model.fallUnconscious();
      this.gym.script.onPlayerWinsCombat();
    }
  }

  onDied() {
    super.onDied();
    console.log(`Boxer ${this.model.objectName} died, in ring: ${this.isPlayerOpponent}`);
    if (this.isPlayerOpponent)
      this.gym.script.onPlayerWinsCombat();
  }

  onPlayerBeaten() {
    this.gym.script.onPlayerLosesCombat(this.model);
  }

  updateRoutine() {
    if (!this.isBusy && !this.isFightingInRing) {
      const actions = this.model.actionQueue;
      const appliance = this.trainingAppliance;

      actions.pushReach(appliance);
      actions.pushLookAt(appliance);
      actions.pushAnimation("melee");
      actions.pushWait(3);
      actions.pushAnimation("melee");
      actions.pushWait(2);
      actions.pushAnimation("melee");
      actions.pushWait(4);
      actions.pushAnimation("melee");
      actions.start();
    }
  }
}
