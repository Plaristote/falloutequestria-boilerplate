import {CharacterBehaviour} from "../character.mjs";
import SeekAndDestroyComponent from "../components/seekAndDestroy.mjs";
import {RoutineComponent} from "../../behaviour/routine.mjs";
import {routine} from "./slave-routine.mjs";
import * as SlaveRiot from "../../quests/hillburrow/slaveRiot.mjs";

function findBed() {
  const beds = level.find("house.slave-pen.bed*");
  const randomIt = Math.floor(Math.random() * beds.length);
  return beds[randomIt];
}

export class Slave extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.routineComponent = new RoutineComponent(this, routine);
    this.seekAndDestroy = new SeekAndDestroyComponent(this, function () { return SlaveRiot.getGuardTarget(model); });
  }

  onLoaded() {
    this.seekAndDestroy.onLoaded();
    if (!this.model.hasVariable("bed"))
      this.model.setVariable("bed", findBed().path);
    this.startRoutineTask();
  }

  initialize() {
    this.model.setVariable("workX", this.model.position.x);
    this.model.setVariable("workY", this.model.position.y);
    this.startRoutineTask();
  }

  startRoutineTask() {
    this.model.tasks.addUniqueTask("runRoutine", Math.random() * 5000 + 5000, 0);
  }

  runRoutine() {
    if (SlaveRiot.getState() < SlaveRiot.states.Rioting && !this.isBusy) {
      switch (this.routineComponent.getCurrentRoutine().callback) {
        case "dayShift":   this.goToWorkStation(); break ;
        case "nightShift": this.goToBed(); break ;
      }
    }
  }

  goToWorkStation() {
    this.model.actionQueue.pushMovement(...this.workPosition);
    if (!this.model.actionQueue.start())
      console.log(`Slave ${this.model.objectName}: could not head to its work station`, this.workPosition);
  }

  goToBed() {
    this.model.actionQueue.pushReach(this.bed, 2);
    if (!this.model.actionQueue.start())
      console.log(`Slave ${this.model.objectName}: could not head to its bed ${this.model.getVariable("bed")}, from`, this.model.position.x, this.model.position.y);
  }

  get workPosition() {
    return this.model.getVariables(["workX", "workY"]).concat(0);
  }

  get isInPen() {
    const pen = level.findGroup("house.slave-pen");
    return pen && pen.controlZone.isInside(this.model.position.x, this.model.position.y, 0);
  }

  get isAtWork() {
    const expected = this.workPosition;
    return this.model.position.x == expected[0] && this.model.position.y == expected[1];
  }

  get bed() {
    return level.findObject(this.model.getVariable("bed"));
  }
}
