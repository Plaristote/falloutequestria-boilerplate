import {notifyPotiokDeath} from "../../quests/cristal-den/potioks.mjs";
import {CharacterBehaviour} from "../character.mjs";

class PotiokBoss extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.dialog = "hillburrow/potiok-boss";
  }

  get deathAttribution() { return "obvious"; }

  onDied() {
    game.setVariable("potiokBittyDead", 1);
    notifyPotiokDeath();
    super.onDied();
  }
}

export function create(model) {
  return new PotiokBoss(model);
}
