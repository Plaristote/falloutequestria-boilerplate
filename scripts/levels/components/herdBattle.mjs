// What the three camps of the Golden Herd have in common: a garrison, a chief, and the battle of Thornhoof.
// A camp's script extends this and describes its garrison, its chief and what makes it special.
import {LevelBase} from "../base.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";
import * as Battle from "../../behaviour/thornhoof/battle.mjs";
import {spawnCharacter} from "../../behaviour/spawn.mjs";
import {paladinInventory} from "../../equipments/steel-paladins.mjs";
import militiaInventory from "../../equipments/thornhoof-militia.mjs";
import {batterySpell} from "../../behaviour/thornhoof/research.mjs";
import {releaseOnAssault, releaseWhenHurt} from "../../behaviour/thornhoof/batterySpell.mjs";

export const alliesName = "battle-allies";
const warriorGear = { armor: "metal-armor", saddle: "saddle", "use-1": "assault-rifle", "use-2": "combat-knife" };

export default class HerdBattleLevel extends LevelBase {
  // --- what a camp describes
  get garrisonSize() { return 16; }
  get garrisonPositions() { return []; }
  get chief() { return null; }        // { name, sheet, script, position, equipment, items }

  get stageIndex() {
    return Battle.stageIndexOf(level.name);
  }

  get stage() {
    return Battle.stages[this.stageIndex];
  }

  onLoaded() {
    super.onLoaded();
    if (Herd.hasHerdRetreated())
      this.removeHerd();
    else {
      this.placeChief();
      this.placeGarrison();
    }
    this.onCampLoaded();
    this.updateExits();
    if (Battle.isBattleRunning() && this.stageIndex == Battle.currentStage()) {
      if (level.hasVariable("assaultStarted"))
        this.watchBattle();
      else
        this.startAssault();
    }
  }

  onCampLoaded() {}

  // --- people
  get warriors() {
    return level.find(object => object.type == "Character" && object.statistics.faction == "golden-herd")
      .filter(warrior => warrior.isAlive());
  }

  placeChief() {
    const chief = this.chief;

    if (!chief || level.hasVariable("chiefPlaced") || this.isChiefDown || Herd.isHerdBeaten())
      return ;
    spawnCharacter(chief);
    level.setVariable("chiefPlaced", 1);
  }

  placeGarrison() {
    if (level.hasVariable("garrisonPlaced") || Herd.isHerdBeaten())
      return ;
    this.garrisonPositions.forEach((position, i) => this.spawnWarrior(`warrior#${i + 1}`, i, position));
    level.setVariable("garrisonPlaced", 1);
  }

  spawnWarrior(name, i, position, script = "golden-herd/guard.mjs") {
    return spawnCharacter({
      name: name, sheet: `golden-herd/warrior#${(i % 5) + 1}`, script: script, position: position,
      equipment: warriorGear, items: { "5.56-ammo": 25 }
    });
  }

  // The tribe has gone: nobody is left in the camp
  removeHerd() {
    this.warriors.forEach(warrior => level.deleteObject(warrior));
  }

  // --- the battle
  // The garrison the camp should have once the assault starts. A camp which lost warriors is brought back to strength.
  get reinforcementSize() {
    return this.garrisonSize;
  }

  startAssault() {
    if (level.hasVariable("assaultStarted"))
      return ;
    level.setVariable("assaultStarted", 1);
    this.reinforceGarrison();
    this.deployAllies();
    game.diplomacy.setAsEnemy(true, "golden-herd", "player");
    this.releaseBatterySpell();
    this.watchBattle();
  }

  // The lullaby is a single use. The frost ward and the field mend come with every map.
  releaseBatterySpell() {
    const spell = batterySpell();

    if (spell != "lullaby" || this.stageIndex == 0)
      releaseOnAssault(spell, this.warriors);
  }

  reinforceGarrison() {
    const positions = this.garrisonPositions;
    const missing = Math.min(positions.length, this.reinforcementSize - this.warriors.length);

    for (let i = 0 ; i < missing ; ++i)
      this.spawnWarrior(`reinforcement#${i + 1}`, i, positions[i]);
  }

  // The militia, plus whoever each route brought: Paladins or volunteers. Whoever survived the previous map marches on.
  deployAllies() {
    const members = [];
    const add = (count, sheet, inventory) => {
      for (let i = 0 ; i < count ; ++i)
        members.push({ "sheet": sheet, "script": "thornhoof/battle-ally.mjs", "inventory": inventory() });
    };
    const roster = Battle.roster();

    add(roster.militia, "thornhoof/milita", militiaInventory);
    add(roster.paladin, "steel-rangers/paladin", paladinInventory);
    if (members.length == 0)
      return ;
    const group = game.createNpcGroup({ name: alliesName, members: members, faction: "player" });
    level.insertPartyIntoZone(group, "thornhoof-army");
  }

  get allies() {
    return level.find(object => object.objectName.indexOf(alliesName) == 0 && object.type == "Character");
  }

  // No way back while the battle is on, and no way forward before the chief is down
  watchBattle() {
    this.updateExits();
    level.tasks.addUniqueTask("checkBattle", 1500, 0);
  }

  updateExits() {
    const running = Battle.isBattleRunning();
    const cleared = Battle.isStageCleared(this.stageIndex);

    if (this.stageIndex < 0)
      return ;
    this.stage.back.forEach(name => { level.getTileZone(name).enabled = !running; });
    this.stage.next.forEach(name => { level.getTileZone(name).enabled = !running || cleared; });
  }

  // Overridden where a map has its own way of being won
  get isChiefDown() {
    return Herd.isChiefDead(this.stage.boss);
  }

  get isStageWon() {
    return this.isChiefDown;
  }

  checkBattle() {
    const quest = game.quests.getQuest("thornhoof/battle");

    if (!Battle.isBattleRunning())
      return ;
    releaseWhenHurt(batterySpell());
    this.onBattleTick();
    Battle.saveRoster(this.allies);
    if (this.isStageWon && !Battle.isStageCleared(this.stageIndex)) {
      Battle.clearStage(this.stageIndex);
      this.updateExits();
      quest.script.stageWon(this.stageIndex);
      if (!Battle.isBattleRunning()) {
        level.tasks.removeTask("checkBattle");
        this.updateExits();
      }
    }
  }

  onBattleTick() {}

  onExit() {
    if (Battle.isBattleRunning())
      Battle.saveRoster(this.allies);
    super.onExit();
  }
}
