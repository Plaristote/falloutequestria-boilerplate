import {CompanionCharacter} from "../components/companion.mjs";

export default class Sheriff extends CompanionCharacter {
  constructor(model) {
    super(model);
    this.dialog = "companions/mercenary";
    this.fallbackFaction = "ash-aven";
  }

  get cityRemarks() {
    return {
      "cristal-den": "companion-remarks.mercenary.cristal-den"
    };
  }

  get home() {
    return {
      level: "capital-theater",
      x: 14, y: 36, z: 0
    };
  }
}
