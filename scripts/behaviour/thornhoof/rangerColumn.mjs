// The march of the Iron Column from the bunker to Thornhoof, with one unavoidable Golden Herd war party
import CaravanProcess from "../../caravan.mjs";
import goldenHerdWarParty from "../../worldmap/goldenHerdWarParty.mjs";
import {paladinInventory} from "../../equipments/steel-paladins.mjs";

const partyName = "iron-column";
const columnSize = 6;
const ambushRatio = 0.6;
const ambushSize = 14;
const desertionLosses = 2;

let instance = null;

export class RangerColumnProcess extends CaravanProcess {
  get quest() {
    return game.quests.getQuest("thornhoof/rangerColumn");
  }

  get variableStore() {
    return this.quest;
  }

  get hasCaravan() {
    return !!this.quest && this.goingTo !== null;
  }

  get caravanCount() { return 0; }
  get paysCaravanReward() { return false; }
  get withCaravanLeader() { return false; }

  start() {
    this.quest.script.depart();
    this.startCaravanWithPath(["steel-ranger-bunker", "thornhoof"]);
  }

  caravanPartyData(members = null) {
    if (members === null) {
      members = [];
      for (let i = 0 ; i < columnSize ; ++i) {
        members.push({
          "sheet": "steel-rangers/paladin",
          "script": "steel-rangers/steel-ranger.mjs",
          "inventory": paladinInventory()
        });
      }
    }
    return { "name": partyName, "members": members, "faction": "steel-rangers" };
  }

  loadCaravanParty() {
    if (!this.party && typeof level != "undefined") {
      const members = level.find(character => character.objectName.indexOf(partyName) == 0);
      this.party = game.createNpcGroup(this.caravanPartyData(members));
    }
    return this.party;
  }

  onCaravanStarted() {
    this.party = this.createCaravanParty();
    this.triggerNextStep();
  }

  get pendingGoldenHerdAmbushAt() {
    return this.quest.hasVariable("ambushed") ? null : this.duration * ambushRatio;
  }

  onGoldenHerdAmbush() {
    this.quest.setVariable("ambushed", 1);
    this.startCaravanEncounter([goldenHerdWarParty(ambushSize)], () => {
      game.diplomacy.setAsEnemy(true, "golden-herd", "steel-rangers");
    });
  }

  get survivors() {
    return this.party.list.filter(paladin => paladin.isAlive()).length;
  }

  // The player left the column: it marches on without them, and pays for it
  onCaravanFailure() {
    const alive = this.survivors;
    const arriving = alive > 0 ? alive - desertionLosses : 0;

    this.goingTo = null;
    this.currentDuration = 0;
    this.deleteCaravanParty();
    if (alive > 0)
      game.dataEngine.addReputation("steel-rangers", -60);
    if (arriving > 0)
      this.quest.script.arrive(arriving, true);
    else
      this.quest.script.wipedOut();
  }

  onDestinationReached() {
    const survivors = this.survivors;

    if (game.worldmap.discoveredCities.indexOf("thornhoof") < 0)
      game.worldmap.discoveredCities.push("thornhoof");
    game.switchToCity("thornhoof");
    this.goingTo = null;
    this.deleteCaravanParty();
    if (survivors > 0)
      this.quest.script.arrive(survivors);
    else
      this.quest.script.wipedOut();
  }
}

export default function rangerColumn() {
  if (!instance)
    instance = new RangerColumnProcess;
  return instance;
}
