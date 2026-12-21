import CharacterBehaviour from "./caravan-leader-alt.mjs";
import Cohesion from "../components/combat/cohesion.mjs";
import {onLaurieDied} from "../../behaviour/cristal-den/caravanLeadership.mjs";

export class CaravanLeader extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.leaderCohesion = new Cohesion(this, { range: 4, teammates: 2 });
  }

  get deathAttribution() { return "suspected"; }

  get dialogName() {
    return "cristal-den/caravan-leader";
  }

  get cohesion() {
    return this.leaderCohesion;
  }

  onDied() {
    onLaurieDied();
    super.onDied();
  }
}
