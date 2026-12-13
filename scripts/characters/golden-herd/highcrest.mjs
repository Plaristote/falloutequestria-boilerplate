import {CharacterBehaviour} from "../character.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";

export default class extends CharacterBehaviour {
  // He only speaks to offer the duel, or in the parley, which Stormhide holds for all three chiefs
  get dialog() {
    return level.script.isDuelOffered ? "golden-herd/highcrest" : null;
  }

  onDied() {
    super.onDied();
    Herd.killChief("highcrest");
  }
}
