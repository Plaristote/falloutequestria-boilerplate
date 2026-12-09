import {CharacterBehaviour} from "../character.mjs";
import {onBibinKilled} from "../../quests/hillburrow/oldSheriffMurder.mjs";
import {RoutineComponent} from "../../behaviour/routine.mjs";

const workPosition = { x: 18, y: 27, z: 1 };

export class Bibin extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.dialog = "cristal-den/bibin";
    this.routine = new RoutineComponent(this, [
      { hour: "3", minute: "0", callback: "goToSleep" },
      { hour: "7", minute: "0", callback: "goToWork" }
    ]);
  }

  get deathAttribution() { return "obvious"; }

  get bed() {
    return this.model.parent.findObject("bedroom.bed");
  }

  get bedroomDoor() {
    return this.model.parent.findObject("bedroom.door");
  }

  lockBedroomDoor() {
    const door = this.bedroomDoor;

    if (door) {
      door.opened = false;
      door.locked = true;
    }
  }

  goToSleep() {
    const bed = this.bed;
    const actions = this.model.actionQueue;

    if (this.bedroomDoor)
      this.bedroomDoor.locked = false;
    actions.reset();
    actions.pushReach(bed);
    actions.pushScript({
      onTrigger: () => this.lockBedroomDoor(),
      onCancel: () => {
        if (this.routine.isActiveRoutine("goToSleep"))
          this.model.tasks.addUniqueTask("goToSleep", 1500 + Math.random() * 6500, 1);
      }
    });
    actions.start();
  }

  goToWork() {
    const actions = this.model.actionQueue;

    if (this.bedroomDoor)
      this.bedroomDoor.locked = false;
    actions.reset();
    actions.pushReachCase(workPosition.x, workPosition.y, workPosition.z, 0);
    actions.pushScript({
      onTrigger: () => this.lockBedroomDoor(),
      onCancel: () => {
        if (this.routine.isActiveRoutine("goToWork"))
          this.model.tasks.addUniqueTask("goToWork", 1500 + Math.random() * 6500, 1);
      }
    });
    actions.start();
  }

  onDied() {
    game.setVariable("bibinDead", 1);
    game.dataEngine.addReputation("potioks", 100);
    onBibinKilled();
    super.onDied();
  }
}
