import HerdBattleLevel from "./components/herdBattle.mjs";
import * as Herd from "../quests/thornhoof/herdState.mjs";
import {isRathianQuestStarted} from "../quests/stable-103/sentinelLore.mjs";

// The Grass Manes: the police station, the patrol squads and Stormhide's tent. The last map of the battle.
// The warriors who already stand here are part of the level data, so the garrison is only topped up.
const garrisonSize = 20;
const honorWaveSize = 4; // what Highcrest's duel takes away
const garrisonPositions = [
  [66, 44], [66, 38], [46, 57], [50, 55], [40, 40], [42, 43], [20, 43], [23, 46],
  [15, 35], [61, 20], [49, 10], [53, 9], [57, 18], [36, 41], [23, 39], [47, 55],
  [8, 17], [6, 12], [10, 6], [6, 20]
];

export default class extends HerdBattleLevel {
  get garrisonPositions() { return garrisonPositions; }

  get reinforcementSize() {
    return garrisonSize - (Herd.hasHighcrestYielded() ? honorWaveSize : 0);
  }

  get chief() {
    return {
      name: "stormhide", sheet: "golden-herd/stormhide", script: "golden-herd/stormhide.mjs", position: [6, 9],
      equipment: { armor: "metal-armor", saddle: "saddle", "use-1": "assault-rifle", "use-2": "combat-knife" },
      items: { "5.56-ammo": 60, "health-potion": 3 }
    };
  }

  placeGarrison() {}

  // Rathian is held here only once the Overmare has sent the player after him (the quest exists and is visible)
  onCampLoaded() {
    const rathian = game.uniqueCharacterStorage.getCharacter("rathian");

    if (isRathianQuestStarted() && rathian && rathian.script.shouldBeAtGoldenHerd && rathian.isAlive()) {
      const shelf = level.findObject("police-station.cells.storage-chest");
      game.uniqueCharacterStorage.loadCharacterToCurrentLevel("rathian", 17, 5, 0);
      game.diplomacy.setAsEnemy(false, "rathian", "player");
      rathian.setScript("rathian/captive.mjs");
      rathian.script.trackingQuest.location = "golden-herd";
      rathian.tasks.removeTask("moveToHome");
      ["use-1", "use-2"].forEach(slot => rathian.inventory.unequipItem(slot));
      rathian.inventory.transferTo(shelf.inventory);
    }
  }

  // If Stormhide died before the assault, what is left is to break his warriors
  get isStageWon() {
    const target = game.quests.getQuest("thornhoof/battle").script.target;

    return target == "stormhide" ? !Herd.isStormhideAlive() : this.warriors.length == 0;
  }

  onExit() {
    const rathian = game.getCharacter("rathian");

    super.onExit();
    if (game.playerParty.containsCharacter(rathian)) {
      rathian.script.onEscapedWithPlayer();
    }
  }

  onZoneEntered(zoneName, object) {
    if (object == game.player && zoneName == "rathian-track-target") {
      const quest = game.quests.getQuest("stable-103/rathian");
      quest?.completeObjective("trackCulprit");
    }
  }
}
