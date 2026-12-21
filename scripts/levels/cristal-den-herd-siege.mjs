import {LevelBase} from "./base.mjs";
import {addHeat, respondToHeat} from "../behaviour/incidents/heat.mjs";
import {HeatTiers} from "../behaviour/incidents/config.mjs";

function removeLiveCharacter(character) {
  if (character.isAlive())
    level.deleteObject(character);
}

export default class extends LevelBase {
  get quest() {
    return game.quests.getQuest("cristal-den/bibins-rescue-herd");
  }

  get scouts() {
    return Array.from(level.findGroup("scouts").objects);
  }

  get herders() {
    return Array.from(level.findGroup("herd").objects);
  }

  onLoaded() {
    super.onLoaded();
    level.tasks.addUniqueTask("watchEnforcersInHideout", 1200, 0);
  }

  watchEnforcersInHideout() {
    if (!this.herdWarDeclared) {
      const zone = level.getTileZone("building");

      if (zone && this.herders.some(character => character.isAlive())) {
        const intruder = this.scouts.some(scout => {
          return scout.isAlive() && !scout.unconscious && zone.isInside(scout.position.x, scout.position.y, scout.floor);
        });

        if (intruder)
          this.declareHerdWar(false);
      }
      return true;
    }
    return false;
  }

  onExit() {
    if (this.playerFledFromWar)
      this.onPlayerFled();
    if (this.quest) {
      if (this.quest.isObjectiveFailed("rescue"))
        this.scoutRemoval();
      else if (this.quest.isObjectiveCompleted("rescue"))
        this.herdRemoval();
    }
  }

  // Leaving while the fight is still on: the surviving enforcers report to the Crystal Den
  get playerFledFromWar() {
    return this.herdWarDeclared
        && this.quest && !this.quest.completed && !this.quest.hasVariable("fledFromSiege")
        && this.scouts.some(character => character.isAlive())
        && this.herders.some(character => character.isAlive());
  }

  onPlayerFled() {
    const faction = "cristal-den";

    this.quest.setVariable("fledFromSiege", 1);
    this.quest.script.pushUniqueEvent("fled-from-siege");
    respondToHeat(faction, game.player, addHeat(faction, HeatTiers.war).tier);
  }

  get herdWarDeclared() {
    return this.herders.some(character => character.hasVariable("seekAndDestroy"));
  }

  get enforcerFaction() {
    const scout = this.scouts[0];

    return scout ? scout.getFactionName() : "cristal-den-guard";
  }

  // The herd and the enforcers are now enemies, and the herd attacks on sight. The player's side is dragged into it:
  // the player is at war with the enforcers (a faction of their own, so not with the Crystal Den as a whole, which
  // only happens if the player runs away: see onPlayerFled).
  declareHerdWar(playerInvolved = true) {
    if (!this.herdWarDeclared) {
      const herd   = this.herders.filter(character => character.isAlive());
      const scouts = this.scouts.filter(character => character.isAlive());

      herd.forEach(herder => {
        herder.attacksOnSight = true;
        scouts.forEach(scout => {
          herder.addGrudge(scout);
          scout.addGrudge(herder);
        });
      });
      if (playerInvolved)
        game.diplomacy.setAsEnemy(true, "player", this.enforcerFaction);
      game.playerParty.requireJoinCombat();
      // Both sides converge on each other instead of waiting for the first duel to be settled
      herd.concat(scouts).forEach(character => character.script.seekAndDestroy.enable());
    }
  }

  // The herd leaves its hideout and goes after every enforcer
  launchHerdAssault() {
    this.declareHerdWar();
  }

  herdWithdraw() {
    this.herders.forEach(character => character.script.goToLevelExit());
  }

  scoutWithdraw() {
    this.scouts.forEach(character => character.script.goToLevelExit());
  }

  scoutRemoval() {
    this.scouts.forEach(removeLiveCharacter);
  }

  herdRemoval() {
    this.herders.forEach(removeLiveCharacter);
  }
}
