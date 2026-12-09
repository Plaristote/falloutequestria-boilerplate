import {CharacterBehaviour} from "../character.mjs";
import {RoutineComponent} from "../../behaviour/routine.mjs";

export class BrianFargo extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.dialog = "cristal-den/brian-fargo";
    this.routine = new RoutineComponent(this, [
      { hour: "6", minute: "27", callback: "goToWork" },
      { hour: "3", minute: "0", callback: "goToSleep" }
    ]);
  }

  onDied() {
    game.setVariable("brianFargoDead", 1);
    super.onDied();
  }

  goToWork() {
    const actions = this.model.actionQueue;
    actions.reset();
    actions.pushMovement(48, 24);
    if (actions.start())
      this.lightLayer.visible = true;
  }

  goToSleep() {
    const actions = this.model.actionQueue;
    actions.reset();
    actions.pushReach(this.bed);
  }

  get bed() {
    return level.findObject("caravaneers.boss-room.bed");
  }

  get lightLayer() {
    return level.tilemap.getLightLayer("caravaneers");
  }
}
