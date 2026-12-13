import LevelBase from "./thornhoof.mjs";
import * as Herd from "../quests/thornhoof/herdState.mjs";
import {paladinInventory} from "../equipments/steel-paladins.mjs";

// The Paladins of the Iron Column camp in the zone "tent" until they march on the Golden Herd.
// The rest of the column (if there are more than tentSize of them) is only counted in the battle roster.
const tentZone = "tent";
const tentRangers = "tent-ranger";
const tentSize = 4;

export default class extends LevelBase {
  get interiorAmbiance() {
    return "crafty-interior";
  }

  get storedSilvertide() {
    return game.uniqueCharacterStorage.getCharacter("thornhoof/silvertide");
  }

  onLoaded() {
    super.onLoaded();
    if (this.storedSilvertide?.script?.shouldBeAtThornhoofEntrance)
      game.uniqueCharacterStorage.loadCharacterToCurrentLevel("thornhoof/silvertide", 26, 7, 0);
    if (game.hasVariable("refugeesHousedInInn"))
      level.findGroup("inn").script.hostRefugees();
    this.updateTentRangers();
  }

  // --- the Steel Rangers camp
  get tentRangersWanted() {
    if (Herd.isBattleStarted() || Herd.isHerdBeaten() || Herd.hasHerdRetreated())
      return 0;
    return Math.min(tentSize, game.getVariable("thornhoofPaladins", 0));
  }

  get tentRangersPresent() {
    return level.find(object => object.type == "Character" && object.objectName.indexOf(tentRangers) == 0);
  }

  updateTentRangers() {
    const wanted = this.tentRangersWanted;

    if (wanted == 0)
      this.tentRangersPresent.forEach(ranger => level.deleteObject(ranger));
    else if (!level.hasVariable("tentRangersPlaced"))
      this.placeTentRangers(wanted);
  }

  // Spawns the Paladins in the tilezone "tent": move, resize or reshape the zone in the editor to place them
  placeTentRangers(count) {
    const members = [];

    for (let i = 0 ; i < count ; ++i) {
      members.push({
        "sheet": "steel-rangers/paladin",
        "script": "steel-rangers/steel-ranger.mjs",
        "inventory": paladinInventory()
      });
    }
    level.insertPartyIntoZone(game.createNpcGroup({ name: tentRangers, members: members, faction: "steel-rangers" }), tentZone);
    level.setVariable("tentRangersPlaced", 1);
  }

  get caravanQuest() {
    return game.quests.getQuest("thornhoof/caravan");
  }

  get unlawfullyEntered() {
    return game.getVariable("unlawfullyEnteredThornhoof", 0) == 1;
  }

  set unlawfullyEntered(value) {
    game.setVariable("unlawfullyEnteredThornhoof", value ? 1 : 0);
  }

  loadCaravanIntoCity() {
    super.loadCaravanIntoCity();
    if (this.caravanQuest?.script.caravanInProgress)
      this.caravanQuest.completeObjective("lead-caravan");
  }

  onZoneEntered(zoneName, character) {
    if (zoneName == "authorized-zone") {
      this.unlawfullyEntered = false;
    } else if (zoneName == "forbidden-zone" && !this.caravanQuest.completed) {
      this.unlawfullyEntered = true;
    }
  }
}
