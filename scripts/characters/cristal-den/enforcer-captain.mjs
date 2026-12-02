import {CharacterBehaviour} from "./../character.mjs";

export default class extends CharacterBehaviour {
  get lawfulness() { return 80; }

  constructor(model) {
    super(model);
    this.dialog = "cristal-den/enforcer-captain";
  }

  get deathAttribution() { return "obvious"; }
}
