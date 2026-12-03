import {GuardBehaviour} from "../guard.mjs";
import {GuardComponent} from "../components/guard.mjs";
import {RoutineComponent} from "../../behaviour/routine.mjs";

const routine = [
  { hour: "8",  minute: "0", callback: "guardRoutine" },
  { hour: "21", minute: "3", callback: "drinkRoutine" },
  { hour: "2",  minute: "0", callback: "sleepRoutine" }
];

class CustomGuardComponent extends GuardComponent {
  shouldReachGuardPosition() {
    return this.parent.routineComponent.getCurrentRoutineName() == "guardRoutine"
        && super.shouldReachGuardPosition();
  }
}

export default class Guard extends GuardBehaviour {
  constructor(model) {
    super(model);
    this.guardComponent = new CustomGuardComponent(this);
    this.routineComponent = new RoutineComponent(this, routine);
  }

  guardRoutine() {
    // Handled by CustomGuardComponent
  }

  drinkRoutine() {
    const bar = level.findGroup("bar");
    this.model.actionQueue.pushMoveToZone(bar.controlZone);
    this.model.actionQueue.start();
  }

  sleepRoutine() {
    // TODO give them a sleeping location
  }
}
