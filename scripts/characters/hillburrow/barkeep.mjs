import {CharacterBehaviour} from "../character.mjs";

export class Barkeep extends CharacterBehaviour {
  get deathAttribution() { return "suspected"; }
  get courage() { return 20; }

  constructor(model) {
    super(model);
    this.dialog = "hillburrow/barkeep";
  }
}
