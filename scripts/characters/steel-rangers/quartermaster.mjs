import {SleepingRanger} from "./sleeper.mjs";
import * as incidents from "../../behaviour/incidents/index.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";

const bunksPattern = "officer-dormitory.beds.bed*";
const bunkVar = "bunk";
const postVar = "workPosition";

export default class extends SleepingRanger {
  get wakeHour() { return 6; }
  get sleepHour() { return 22; }
  get sleepingBubbleKey() { return "dialogs.steel-rangers/quartermaster.sleeping-bubble"; }

  get dialog() {
    return Council.areRangersHostile() || this.isRefusingToTalk ? null : "steel-rangers/quartermaster";
  }

  initialize() {
    this.workPosition = { x: this.model.position.x, y: this.model.position.y, z: this.model.floor };
    this.bed = this.beds[Math.floor(Math.random() * this.beds.length)].objectName; 
  }

  get workPosition() {
    try {
      return JSON.parse(this.model.getVariable(postVar));
    } catch (err) {
      return null;
    }
  }

  set workPosition(value) {
    this.model.setVariable(postVar, JSON.stringify(value));
  }

  get beds() {
    return level.find(bunksPattern);
  }

  get bed() {
    const name = this.model.getVariable(bunkVar, "");
    const bed = this.beds.find(candidate => candidate.objectName == name);

    return bed ? bed : this.beds[Math.floor(Math.random() * this.beds.length)];
  }

  set bed(value) {
    this.model.setVariable(bunkVar, value.objectName);
  }

  // The terminal use was unseen when it happened (otherwise it would have been charged on the spot). If Rivet only
  // notices the player afterwards and comes to talk, he does not turn it into an accusation.
  onTalkTo() {
    const computer = level.findObject("storage-room.quartermaster-computer");

    if (computer)
      incidents.dismissPending(computer);
    return super.onTalkTo();
  }

  // What he sells: the shelves of the storage room, but shelf#3 (the stock reserved for the scribes' orders).
  // The dialog's merchant helper asks `shop.script` to plug these into the barter screen.
  get shelves() {
    return level.find("storage-room.shelf*").filter(shelf => shelf.inventory && shelf.objectName != "shelf#3");
  }

  get shop() {
    const shelves = () => this.shelves;
    const owner = this.model;

    return {
      script: {
        initializeBarterController(barter) {
          barter.removeInventory(owner.inventory);
          shelves().forEach(shelf => barter.addInventory(shelf.objectName, shelf.inventory));
        }
      }
    };
  }

  get isWorking() {
    return this.model.isAlive() && !this.model.unconscious && !this.isAsleep() && this.isAtWork();
   }
}
