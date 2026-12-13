import HerdBattleLevel from "./components/herdBattle.mjs";
import * as Herd from "../quests/thornhoof/herdState.mjs";
import {spawnCharacter} from "../behaviour/spawn.mjs";
import {isBattleRunning} from "../behaviour/thornhoof/battle.mjs";

// The Ashed Manes: a burnt hamlet, fires, and the captives taken at Basalburg in two pens.
// The pens are shut. The captives are freed when their guards fall, and are executed one by one until then.
const executionDelay = 40000;
const garrison = [
  [12, 40], [17, 56], [12, 49],                                         // Cinderjaw's guards
  [30, 35], [26, 52], [40, 35], [47, 44], [54, 49],                     // the camp
  [48, 31], [49, 24], [27, 12], [41, 23],                               // the fires
  [68, 28], [67, 33], [47, 19], [54, 15]                                // the road in
];
const penGuards = [[41, 51], [55, 51], [51, 68], [61, 68], [45, 68]];
const captives = [[60, 61], [55, 55], [57, 64], [42, 63], [46, 55], [39, 64]];

export default class extends HerdBattleLevel {
  get garrisonPositions() { return garrison; }

  get chief() {
    return {
      name: "cinderjaw", sheet: "golden-herd/cinderjaw", script: "golden-herd/cinderjaw.mjs", position: [14, 56],
      equipment: { armor: "metal-armor", saddle: "saddle", "use-1": "power-sledgehammer", "use-2": "combat-knife" },
      items: { "health-potion": 3 }
    };
  }

  onCampLoaded() {
    if (level.hasVariable("pensPlaced") || Herd.isHerdBeaten())
      return ;
    penGuards.forEach((position, i) => this.spawnWarrior(`pen-guard#${i + 1}`, i, position));
    captives.forEach((position, i) => {
      spawnCharacter({
        name: `captive#${i + 1}`, sheet: `thornhoof/refugees/refugee#${(i % 3) + 1}`, script: "golden-herd/captive.mjs", position: position
      });
    });
    level.setVariable("pensPlaced", 1);
  }

  get captives() {
    return level.find(object => object.objectName.indexOf("captive#") == 0 && object.isAlive());
  }

  get penGuards() {
    return level.find(object => object.objectName.indexOf("pen-guard#") == 0 && object.isAlive());
  }

  get areCaptivesResolved() {
    return level.hasVariable("captivesResolved");
  }

  watchBattle() {
    super.watchBattle();
    if (!this.areCaptivesResolved)
      level.tasks.addUniqueTask("executeCaptive", executionDelay, 0);
  }

  onBattleTick() {
    if (!this.areCaptivesResolved && this.penGuards.length == 0)
      this.freeCaptives();
  }

  executeCaptive() {
    const victim = this.captives[0];

    if (!isBattleRunning() || this.areCaptivesResolved || !victim)
      return level.tasks.removeTask("executeCaptive");
    victim.takeDamage(victim.statistics.hitPoints + 1, null);
    Herd.addCaptivesLost(1);
    game.appendToConsole(i18n.t("quests.thornhoof/battle.captive-executed"));
  }

  // The guards are dead, so the pens open and the captives run for Thornhoof
  freeCaptives() {
    const freed = this.captives;

    level.setVariable("captivesResolved", 1);
    level.tasks.removeTask("executeCaptive");
    if (freed.length == 0)
      return ;
    freed.forEach(captive => level.deleteObject(captive));
    Herd.addCaptivesFreed(freed.length);
    game.dataEngine.addReputation("thornhoof", 3 * freed.length);
    game.appendToConsole(i18n.t("quests.thornhoof/battle.captives-freed"));
  }
}
