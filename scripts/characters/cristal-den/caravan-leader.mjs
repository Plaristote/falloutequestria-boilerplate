import CharacterBehaviour from "./caravan-leader-alt.mjs";
import {onLaurieDied} from "../../behaviour/cristal-den/caravanLeadership.mjs";

export class CaravanLeader extends CharacterBehaviour {
  get deathAttribution() { return "suspected"; }

  constructor(model) {
    super(model);
  }

  get dialogName() {
    return "cristal-den/caravan-leader";
  }

  onDied() {
    onLaurieDied();
    super.onDied();
  }
}
