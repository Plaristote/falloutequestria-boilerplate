import {CharacterBehaviour} from "./../../character.mjs";
import {RoutineComponent} from "../../../behaviour/routine.mjs";

export const sleepStartHour = 2;
export const sleepEndHour   = 7;

export const routine = [
  { hour: `${sleepEndHour}`,   minute: "0", name: "day",   callback: "goToWork" },
  { hour: `${sleepStartHour}`, minute: "0", name: "night", callback: "goToSleep" }
];

export function isSleepTime() {
  const hour = game.timeManager.hour;

  return hour >= sleepStartHour && hour < sleepEndHour;
}

export class TheaterGhoul extends CharacterBehaviour {
  constructor(model) {
    super(model);
    if (this.bedName) {
      this.routineComponent = new RoutineComponent(this, routine);
      this.routineComponent.enablePersistentRoutine();
      this.model.tasks.addUniqueTask("checkRoutineProgress", 6000, 0);
    }
  }

  get dialogName() {
    return null;
  }

  get bedName() {
    return null;
  }

  get defaultWorkPosition() {
    return null;
  }

  get refusesToTalkWhenAsleep() {
    return false;
  }

  get sleepingBubbleColor() {
    return "white";
  }

  get bed() {
    return this.bedName && typeof level != "undefined" ? level.findObject(this.bedName) : null;
  }

  get bedFloor() {
    const bed = this.bed;
    const floor = [bed?.floor, bed?.position?.z].find(value => typeof value == "number");

    return floor === undefined ? this.model.floor : floor;
  }

  get workPosition() {
    try {
      return JSON.parse(this.model.getVariable("workPosition"));
    } catch (err) {
      return this.defaultWorkPosition;
    }
  }

  isAsleep() {
    return !!this.routineComponent && this.routineComponent.isActiveRoutine("night");
  }

  get isRefusingToTalk() {
    return this.refusesToTalkWhenAsleep && this.isAsleep();
  }

  get dialog() {
    return this.isRefusingToTalk ? null : this.dialogName;
  }

  get textBubbles() {
    if (this.isRefusingToTalk) {
      return [{
        content: i18n.t(`dialogs.${this.dialogName}.sleeping-bubble`),
        duration: 3500,
        color: this.sleepingBubbleColor
      }];
    }
    return null;
  }

  get speakOnDetection() {
    return !this.isRefusingToTalk;
  }

  isAtWork() {
    const t = this.workPosition;

    return !t || (this.model.position.x == t.x && this.model.position.y == t.y && this.model.floor == t.z);
  }

  isAtBed() {
    const bed = this.bed;

    return !bed || (this.model.floor == this.bedFloor && this.model.getDistance(bed) < 2);
  }

  goToWork() {
    const t = this.workPosition;

    if (!this.isAtWork()) {
      this.model.actionQueue.pushReachCase(t.x, t.y, t.z, 0);
      this.model.actionQueue.start();
    }
  }

  goToSleep() {
    const bed = this.bed;

    if (!bed)
      console.log("(!) Theater ghoul has no bed:", this.model.path);
    else if (!this.isAtBed()) {
      const position = bed.position;

      this.model.actionQueue.pushReachCase(position.x, position.y, this.bedFloor, 1);
      this.model.actionQueue.start();
    }
  }

  checkRoutineProgress() {
    const position = this.model.position;
    const key = `${position.x},${position.y},${this.model.floor}`;
    const waiting = !level.combat && !this.isInActiveScene() && !this.routineComponent.interrupted
                 && !(this.isAsleep() ? this.isAtBed() : this.isAtWork());

    this.stalledChecks = waiting && key === this.lastCheckedPosition ? (this.stalledChecks || 0) + 1 : 0;
    this.lastCheckedPosition = key;
    if (this.stalledChecks >= 2) {
      console.log("TheaterGhoul: stalled on the way, retrying:", this.model.path);
      this.stalledChecks = 0;
      this.model.actionQueue.reset();
      if (this.isAsleep())
        this.goToSleep();
      else
        this.goToWork();
    }
  }
}
