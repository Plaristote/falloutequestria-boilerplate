import {LevelBase} from "./base.mjs";
import {AlarmLevel, callGuards} from "../characters/components/alarm.mjs";
import {StableOutsidersComponent} from "./components/stableOutsiders.mjs";

export default class extends LevelBase {
  get exteriorAmbiance() {
    return "vault";
  }

  constructor() {
    super();
    this.outsiders = new StableOutsidersComponent(this);
    this.faction = "stable-103";
  }

  onLoaded() {
    super.onLoaded();
    if (this.rathianQuest?.isObjectiveCrossedOff("dealWithRathian"))
      this.initializeEndGame();
    else
      this.outsiders.startWatching();
  }

  onCombatEnded() {
    this.outsiders.onCombatEnded();
  }

  onExit() {
    if (level.hasVariable("endGameOnExit"))
      game.gameFinished();
    else if (this.outsiders.isPlayerHostile) {
      if (!game.hasVariable("gameEnding"))
        game.setVariable("gameEnding", "stable-hostile");
      game.gameFinished();
    }
  }

  get rathianQuest() {
    return game.quests.getQuest("stable-103/rathian");
  }

  get isEndGame() {
    return level.hasVariable("endGameOnExit") || this.rathianQuest?.isObjectiveCrossedOff("dealWithRathian");
  }

  // The player got past the guards, and has yet to face the Overmare
  get awaitsOvermareConfrontation() {
    return level.hasVariable("guardsIntimidated") && !level.hasVariable("overmareConfronted");
  }

  get overmare() {
    return level.findObject("overmare");
  }

  get guards() {
    return level.findGroup("guards");
  }

  get exitZone() {
    return level.getTileZone("exit");
  }

  get exitZoneEnabled() {
    return this.exitZone.enabled;
  }

  set exitZoneEnabled(value) {
    this.exitZone.enabled = value;
  }

  isTrappedInJail(character) {
    const zone = level.getTileZone("containment-cell");
    const door = level.findObject("level#0.jail.door");
    return level.isInsideZone(zone, character) && !door.opened && door.locked;
  }

  moveCharacterToJail(character) {
    const door = level.findObject("level#0.jail.door");

    door.opened = false;
    door.locked = true;
    level.moveCharacterToZone(character, "containment-cell", 0);
    game.playerParty.removeCharacter(character);
  }

  initializeEndGame() {
    level.setVariable("endGameOnExit", 1);
    this.exitZoneEnabled = false;
    this.initializeEndGameRathian();
    if (!level.hasVariable("guardsIntimidated"))
      this.initializePreEndGameScene();
  }

  initializeEndGameRathian() {
    const rathian = game.getCharacter("rathian");

    if (game.playerParty.containsCharacter(rathian)) {
      rathian.setScript("rathian/stable103-end-scene");
    }
  }

  initializePreEndGameScene() {
    let guardIndex = 0;

    this.guards.objects.forEach(guard => {
      level.setCharacterPosition(guard, 32 + guardIndex, 47, 0);
      guardIndex++;
    });
    level.tasks.addUniqueTask("startPreEndGameDialog", 1, 1);
  }

  startPreEndGameDialog() {
    level.initializeDialog(this.guards.objects[0], "stable103/guards-end-scene");
  }

  initializeEndGameScene() {
    let guardIndex = 0;

    level.setCharacterPosition(this.overmare, 29, 25, 2);
    level.insertPartyIntoZone(game.playerParty, "overmare-office");
    this.guards.objects.forEach(guard => {
      level.setCharacterPosition(guard, 27 + guardIndex, 21, 2);
      guardIndex++;
    });
    level.initializeDialog(this.overmare, "stable103/overmare-end-scene");
  }

  startFight() {
    game.diplomacy.setAsEnemy(true, "player", "stable-103");
    callGuards(this.guards, game.player, AlarmLevel.ShootOnSight);
  }
}
