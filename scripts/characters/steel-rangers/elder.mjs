import {CharacterBehaviour} from "../character.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";

export default class extends CharacterBehaviour {
  get dialog() {
    return Council.areRangersHostile() ? null : "steel-rangers/elder";
  }

  onDied() {
    super.onDied();
    Council.onElderDied();
  }
}
