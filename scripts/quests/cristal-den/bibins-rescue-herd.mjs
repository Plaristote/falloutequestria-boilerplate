import {QuestHelper, QuestFlags, requireQuest} from "../helpers.mjs";
import {herdSiegeLevelName, ensureHerdSiegeLocation} from "./herd-siege-location.mjs";

const levelName = herdSiegeLevelName;

export default class BibinsRescueHerd extends QuestHelper {
  initialize() {
    this.model.addObjective("rescue");
    ensureHerdSiegeLocation();
  }

  getDescription() {
    return this.events.map(event => `<p>${this.tr("desc-" + event)}</p>`).join("");
  }

  get xpReward() {
    return 2000;
  }

  get location() {
    return this.model.isObjectiveCrossedOff("rescue") ? "cristal-den" : "wasteland";
  }

  get locationWasVisited() {
    return game.dataEngine.hasLevelBeenVisited(levelName);
  }

  onCharacterKilled(character, killer) {
    if (typeof level != "undefined" && level.name == levelName) {
      if (character.parent == level.findGroup("scouts"))
        this.onScoutKilled(killer);
      else if (character.parent == level.findGroup("herd"))
        this.onHerdKilled();
    }
  }

  // Killing an enforcer while the herd is fighting them counts as fighting along the herd
  onScoutKilled(killer) {
    const group = level.findGroup("scouts");

    if (killer && game.playerParty.containsCharacter(killer) && level.script.herdWarDeclared)
      this.model.setVariable("tookPartInHerdWar", 1);
    if (group.find(object => object.isAlive()).length == 0) {
      if (this.model.hasVariable("tookPartInHerdWar"))
        this.foughtAlongHerd = true;
      this.model.completeObjective("kill-scouts");
      this.pushUniqueEvent("scouts-killed");
    }
  }

  onHerdKilled() {
    const group = level.findGroup("herd");

    if (group.find(object => object.isAlive()).length == 0) {
      this.model.failObjective("rescue");
      this.model.failed = true;
      this.pushUniqueEvent("herd-killed");
    }
  }

  get foughtAlongHerd() {
    return this.model.hasVariable("foughtAlongHerd");
  }

  set foughtAlongHerd(value) {
    value ? this.model.setVariable("foughtAlongHerd", 1) : this.model.unsetVariable("foughtAlongHerd");
  }

  get enforcersWithdrewPeacefully() {
    return this.model.hasVariable("enforcersWithdrewPeacefully");
  }

  set enforcersWithdrewPeacefully(value) {
    value ? this.model.setVariable("enforcersWithdrewPeacefully", 1) : this.model.unsetVariable("enforcersWithdrewPeacefully");
  }
}
