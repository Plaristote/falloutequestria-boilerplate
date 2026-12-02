import {CharacterBehaviour} from "./../character.mjs";
import {finishedAllQuests} from "./../../quests/cristal-den/bibins-meta.mjs";

export class BibinBartender extends CharacterBehaviour {
  get deathAttribution() { return "suspected"; }
  get courage() { return 20; }

  constructor(model) {
    super(model);
    this.dialog = "cristal-den/bibin-bartender";
  }

  get merchantDiscount() {
    return finishedAllQuests() ? 0.3 : 0;
  }
}
