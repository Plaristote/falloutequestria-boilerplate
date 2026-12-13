import {CharacterBehaviour} from "../character.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";

export default class extends CharacterBehaviour {
  get dialog() {
    return null;
  }

  onDied() {
    super.onDied();
    Herd.killChief("cinderjaw");
  }
}
