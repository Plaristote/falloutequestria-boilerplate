import {CharacterBehaviour} from "../character.mjs";
import {onBibinKilled} from "../../quests/hillburrow/oldSheriffMurder.mjs";

export class Bibin extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.dialog = "cristal-den/bibin";
  }

  get deathAttribution() { return "obvious"; }

  onDied() {
    game.setVariable("bibinDead", 1);
    game.dataEngine.addReputation("potioks", 100);
    onBibinKilled();
    super.onDied();
  }
}
