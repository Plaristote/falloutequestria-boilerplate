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
    try {
      if (this.canSplitUp && !this.model.hasVariable(homeVariable) && typeof level != "undefined") {
        const position = this.model.position;

        this.home = { level: level.name, x: position.x, y: position.y, z: this.model.floor };
      }
    } catch (err) {
      console.log("Companion failed to remember home: ", err);
    }
  }

  set home(value) {
    this.model.setVariable(homeVariable, JSON.stringify(value));
  }

  get home() {
    return this.model.hasVariable(homeVariable) ? JSON.parse(this.model.getVariable(homeVariable)) : null;
  }

  get cityRemarks() {
    return {};
  }

  scheduleCityRemark() {
    if (this.isInParty && this.pendingCityRemark())
      this.model.tasks.addUniqueTask("sayCityRemark", 2500, 1);
  }

  pendingCityRemark() {
    const city = game.level ? game.worldmap.getCurrentCity() : null;
    const text = city ? this.cityRemarks[city.name] : null;

    return text && !this.model.hasVariable(`cityRemark:${city.name}`) ? { city: city.name, text } : null;
  }

  sayCityRemark() {
    const remark = this.pendingCityRemark();

    if (remark && this.isInParty && this.model.isAlive() && !this.model.unconscious) {
      this.model.setVariable(`cityRemark:${remark.city}`, true);
      level.addTextBubble(this.model, i18n.t(remark.text), 4500, "white");
    }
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
