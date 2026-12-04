import {CharacterBehaviour} from "../character.mjs";

export class BrianFargo extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.dialog = "cristal-den/brian-fargo";
  }

  onDied() {
    game.setVariable("brianFargoDead", 1);
    super.onDied();
  }
}
