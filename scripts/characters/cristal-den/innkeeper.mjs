import {CharacterBehaviour} from "./../character.mjs";

class Innkeeper extends CharacterBehaviour {
  get deathAttribution() { return "suspected"; }
  get courage() { return 20; }

  constructor(model) {
    super(model);
    this.dialog = "cristal-den/innkeeper";
  }
}

export function create(model) {
  return new Innkeeper(model);
}
