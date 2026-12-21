import {CharacterBehaviour} from "./../../character.mjs";

export default class extends CharacterBehaviour {
  constructor(model) {
    super(model);
  }

  get isBarClient() {
    return true;
  }

  get dialog() {
    return "thornhoof/citizens/bar-patron";
  }
}
