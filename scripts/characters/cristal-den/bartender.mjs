import {CharacterBehaviour} from "../character.mjs";

export class Bartender extends CharacterBehaviour {
  get deathAttribution() { return "suspected"; }
  get courage() { return 20; }

  constructor(model) {
    super(model);
    this.dialog = "cristal-den/bartender"
  }
}
