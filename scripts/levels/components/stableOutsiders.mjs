import {AlarmLevel, callGuards} from "../../characters/components/alarm.mjs";

const stableFaction = "stable-103";
const watchTaskName = "watchForOutsiders";
const purgeVariable = "outsidersPurge";
const factionBackupVariable = "stableIntruderOriginalFaction";
const commentCount = 3;

function initialFaction(character) {
  return character.getVariable("_originalFaction", character.statistics.faction);
}

function isFit(character) {
  return character.isAlive() && !character.unconscious;
}

export class StableOutsidersComponent {
  constructor(parent) {
    this.parent = parent;
    this.parent[watchTaskName] = this.watch.bind(this);
  }

  get guards() {
    return this.parent.guards.objects.filter(isFit);
  }

  get intruders() {
    return level
      .find(c => c.type == "Character" && game.diplomacy.areEnemies(c.statistics.faction, stableFaction))
      .filter(isFit);
  }

  get outsiders() {
    return game.playerParty.findAll(character => character !== game.player && initialFaction(character) != stableFaction);
  }

  get isEnabled() {
    return !this.parent.isEndGame && !this.isPlayerHostile;
  }

  get isPlayerHostile() {
    return game.diplomacy.areEnemies("player", stableFaction);
  }

  startWatching() {
    level.tasks.addUniqueTask(watchTaskName, 1000, 0);
  }

  get guardsSeePlayer() {
    return this.guards.some(guard => guard.fieldOfView.isDetected(game.player) && guard.hasLineOfSight(game.player));
  }

  watch() {
    if (!level.combat && this.isEnabled && !level.hasVariable(purgeVariable)
        && this.outsiders.length > 0 && this.guardsSeePlayer) {
      this.expelOutsiders();
    }
  }

  expelOutsiders() {
    const outsiders = this.outsiders;

    level.setVariable(purgeVariable, 1);
    outsiders.forEach(outsider => {
      game.playerParty.removeCharacter(outsider);
      game.diplomacy.setAsEnemy(true, outsider.statistics.faction, stableFaction);
      outsider.setVariable(factionBackupVariable, outsider.statistics.faction);
    });
    outsiders.forEach(outsider => callGuards(this.parent.guards, outsider, AlarmLevel.ShootOnSight));
  }

  get expelled() {
    return level.find(character => character.type == "Character" && character.hasVariable(factionBackupVariable));
  }

  onCompanionsWon() {
    const companions = this.expelled.filter(character => character.isAlive());

    companions.forEach(companion => game.playerParty.addCharacter(companion));
    game.diplomacy.setAsEnemy(true, "player", stableFaction);
    this.makeCompanionComment(companions.filter(isFit));
  }

  makeCompanionComment(companions) {
    if (companions.length == 0)
      return ;
    const speaker = companions[Math.floor(Math.random() * companions.length)];
    const line = 1 + Math.floor(Math.random() * commentCount);

    speaker.actionQueue.pushSpeak(i18n.t(`stable-outsiders.companion-comment-${line}`), 4500, "white");
  }

  onCombatEnded() {
    if (!level.hasVariable(purgeVariable))
      return ;
    const intruders = this.intruders;
    const guards = this.guards;

    if (intruders.length > 0 && guards.length > 0) {
      callGuards(this.parent.guards, intruders[0], AlarmLevel.ShootOnSight);
      return ;
    }
    level.unsetVariable(purgeVariable);
    if (guards.length == 0 && intruders.length > 0)
      this.onCompanionsWon();
    else {
      if (guards.length > 0 && !this.isPlayerHostile)
        level.initializeDialog(guards[0], "stable103/outsiders-scolding");
    }
  }
}
