import {CharacterBehaviour} from "../character.mjs";
import {RoutineComponent} from "../../behaviour/routine.mjs";

export class SleepingRanger extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.routineComponent = new RoutineComponent(this, [
      { hour: `${this.wakeHour}`,  minute: "0", name: "day",   callback: "goToWork" },
      { hour: `${this.sleepHour}`, minute: "0", name: "night", callback: "goToSleep" }
    ]);
    this.routineComponent.enablePersistentRoutine();
    this.model.tasks.addUniqueTask("checkRoutineProgress", 6000, 0);
  }

  get wakeHour() { return 7; }
  get sleepHour() { return 21; }
  get bed() { return null; }
  get workPosition() { return null; }
  get sleepingBubbleKey() { return null; }
  get bubbleColor() { return "white"; }

  get lawfulness() { return 60; }

  onFellAsleep() {}
  onWokeUp() {}

  // Something that keeps him from his bed (an audience, a scene)
  get isOccupied() {
    return false;
  }

  get isBusy() {
    return super.isBusy || this.isOccupied;
  }

  isAsleep() {
    return this.routineComponent.isActiveRoutine("night");
  }

  get isRefusingToTalk() {
    return this.isAsleep() && !this.isOccupied;
  }

  get textBubbles() {
    if (this.isRefusingToTalk && this.sleepingBubbleKey && !this.model.isEnemy(game.player)) {
      return [{
        content: i18n.t(this.sleepingBubbleKey),
        duration: 3500,
        color: this.bubbleColor
      }];
    }
    return null;
  }

  get speakOnDetection() {
    return false;
  }

  get bedFloor() {
    const bed = this.bed;
    const floor = [bed?.floor, bed?.position?.z].find(value => typeof value == "number");

    return floor === undefined ? this.model.floor : floor;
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

    this.onWokeUp();
    if (t && !this.isAtWork()) {
      this.model.actionQueue.pushReachCase(t.x, t.y, t.z, 0);
      this.model.actionQueue.start();
    }
  }

  goToSleep() {
    const bed = this.bed;

    if (!bed)
      console.log("(!) Steel Ranger has no bed:", this.model.path);
    else if (this.isAtBed())
      this.onFellAsleep();
    else {
      const position = bed.position;
      const actions = this.model.actionQueue;

      actions.pushReachCase(position.x, position.y, this.bedFloor, 1);
      actions.pushScript({ onTrigger: () => { this.onFellAsleep(); }, onCancel: () => {} });
      actions.start();
    }
  }

  // TODO should that really be HERE ? Shouldn't it be, like, generalized to routines ?
  // Retries when something blocked the way (a door shut behind him, a pony in the corridor)
  checkRoutineProgress() {
    const position = this.model.position;
    const key = `${position.x},${position.y},${this.model.floor}`;
    const waiting = !level.combat && !this.isInActiveScene() && !this.routineComponent.interrupted
                 && !this.isOccupied && this.model.actionQueue.isEmpty()
                 && !(this.isAsleep() ? this.isAtBed() : this.isAtWork());

    if (this.isAsleep() && this.isAtBed())
      this.onFellAsleep();
    this.stalledChecks = waiting && key === this.lastCheckedPosition ? (this.stalledChecks || 0) + 1 : 0;
    this.lastCheckedPosition = key;
    if (this.stalledChecks >= 2) {
      console.log("Steel Ranger: stalled on the way, retrying:", this.model.path);
      this.stalledChecks = 0;
      this.model.actionQueue.reset();
      if (this.isAsleep())
        this.goToSleep();
      else
        this.goToWork();
    }
  }
}
