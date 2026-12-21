import {SleepingRanger} from "./sleeper.mjs";
import PrivateZone from "../../behaviour/privateZone.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";

const bedName = "elder-home.bedroom.bed";
// The door of his office, which he has to cross to reach his bedroom (not the bedroom's own door)
const officeDoorName = "elder-home.door";
const privateZoneName = "elder-private";

class ElderPrivateZone extends PrivateZone {
  constructor(elder) {
    super(elder.model);
    this.elder = elder;
  }

  get ownerFaction() {
    return "steel-rangers";
  }

  get trespassIsCrime() {
    return !Council.areRangersHostile();
  }

  isInPrivateZone(character) {
    const zone = level.getTileZone(privateZoneName);

    return !!zone && level.isInsideZone(zone, character);
  }
}

export default class extends SleepingRanger {
  constructor(model) {
    super(model);
    this.privateZone = new ElderPrivateZone(this);
  }

  get wakeHour() { return 7; }
  get sleepHour() { return 21; }
  get sleepingBubbleKey() { return "dialogs.steel-rangers/elder.sleeping-bubble"; }

  get dialog() {
    return Council.areRangersHostile() || this.isRefusingToTalk ? null : "steel-rangers/elder";
  }

  // An audience is never postponed to the morning, nor is he sent to bed in the middle of it
  get isOccupied() {
    return Council.isVisiting();
  }

  get bed() {
    return typeof level != "undefined" ? level.findObject(bedName) : null;
  }

  get workPosition() {
    return Council.elderPost;
  }

  get officeDoor() {
    return typeof level != "undefined" ? level.findObject(officeDoorName) : null;
  }

  // Locked while he sleeps in his bedroom, which is behind it: he locks it once through
  onFellAsleep() {
    const door = this.officeDoor;

    if (door && this.isAsleep() && this.isAtBed() && !this.isOccupied)
      door.locked = true;
  }

  onWokeUp() {
    this.unlockOffice();
  }

  unlockOffice() {
    const door = this.officeDoor;

    if (door && door.locked)
      door.locked = false;
  }

  trespassWatch() {
    this.privateZone.trespassWatch();
  }

  onCharacterDetected(character) {
    if (character === game.player && !this.isRefusingToTalk)
      this.privateZone.checkTrespassing(true);
    super.onCharacterDetected(character);
  }

  onDied() {
    super.onDied();
    Council.onElderDied();
  }
}
