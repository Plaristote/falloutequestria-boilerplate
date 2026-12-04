import {CharacterBehaviour} from "../character.mjs";

const homeVariable = "companionHome";

export const StalkingDistances = {
  "close":  2,
  "medium": 6,
  "far":    10
};

export class CompanionCharacter extends CharacterBehaviour {
  get party() {
    return game.playerParty;
  }

  get canSplitUp() {
    return true;
  }

  get isInParty() {
    return this.party.containsCharacter(this.model);
  }

  rememberHome() {
    if (this.canSplitUp && !this.model.hasVariable(homeVariable) && typeof level != "undefined") {
      const position = this.model.position;

      this.home = { level: level.name, x: position.x, y: position.y, z: this.model.floor };
    }
  }

  set home(value) {
    this.model.setVariable(homeVariable, JSON.stringify(value));
  }

  get home() {
    return this.model.hasVariable(homeVariable) ? JSON.parse(this.model.getVariable(homeVariable)) : null;
  }

  startCompanionship() {
    this.party.addCharacter(this.model);
  }

  leaveParty() {
    this.party.removeCharacter(this.model);
  }

  goHome() {
    const home = this.home;

    this.leaveParty();
    if (home.level == level.name)
      level.setCharacterPosition(this.model, home.x, home.y, home.z);
    else
      game.uniqueCharacterStorage.sendTo(this.model, home.level, home.x, home.y, home.z);
  }

  endCompanionship() {
    this.party.removeCharacter(this.model);
  }

  onPartyJoined(party) {
    super.onPartyJoined(party);
    this.rememberHome();
    this.model.attacksOnSight = false;
    this.playerStalking();
  }

  onPartyLeft(party) {
    super.onPartyLeft(party);
    this.model.attacksOnSight = true;
    this.model.tasks.removeTask("playerStalking");
  }

  lookForCombatTargetInParty() {
    for (let i = 0 ; i < this.party.list.length ; ++i) {
      const companion = this.party.list[i];
      const enemies = companion.fieldOfView.getEnemies();

      if (enemies.length) {
        this.combatTarget = enemies[0];
        return true;
      }
    }
    return false;
  }

  findCombatTarget() {
    if (super.findCombatTarget() !== true)
      return this.lookForCombatTargetInParty();
    return true;
  }

  onDied() {
    super.onDied();
    this.endCompanionship();
  }

  playerStalking() {
    if (this.model.isAlive()) {
      const distanceSetting = this.model.getVariable("stalkingSetting", "medium");

      this.model.tasks.addTask("playerStalking", 3000 + Math.random() * 7000);
      if (!this.scavenger.isFetching)
        this.followPlayer(StalkingDistances[distanceSetting]);
    }
  }
}
