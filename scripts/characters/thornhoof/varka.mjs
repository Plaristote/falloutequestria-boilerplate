import {CharacterBehaviour} from "./../character.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";

class Varka extends CharacterBehaviour {
  constructor(model) {
    super(model);
  }

  // Wronging the Herd's emissary ends any honor the Tall Manes would have shown the player
  onAttacked(dealer, damage, flags) {
    super.onAttacked(dealer, damage, flags);
    if (dealer && (dealer === game.player || game.playerParty.containsCharacter(dealer)))
      Herd.wrongVarka();
  }

  onDied() {
    super.onDied();
    const killer = this.lastKiller;

    if (killer && (killer === game.player || game.playerParty.containsCharacter(killer)))
      Herd.wrongVarka();
  }
}

export function create(model) {
  return new Varka(model);
}