import {CompanionCharacter} from "../components/companion.mjs";

export default class Sheriff extends CompanionCharacter {
  constructor(model) {
    super(model);
    this.dialog = "companions/sheriff";
    this.fallbackFaction = "hillburrow";
  }

  get cityRemarks() {
    return {
      "capital": "companion-remarks.sheriff.capital"
    };
  }

  get home() {
    return {
      level: "hillburrow-entrance",
      x: 11, y: 25, z: 0
    };
  }
}
