import {CharacterBehaviour} from "../character.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";

export default class extends CharacterBehaviour {
  // He only talks to someone who is not at war with the Herd, and never once the assault has begun
  get dialog() {
    if (Herd.isBattleStarted() || game.diplomacy.areEnemies("golden-herd", "player"))
      return null;
    return "golden-herd/stormhide";
  }

  onDied() {
    super.onDied();
    Herd.killStormhide();
  }
}
