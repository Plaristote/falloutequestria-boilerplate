import {LevelBase} from "./base.mjs";

export default class extends LevelBase {
  get faction() {
    return "cristal-den";
  }

  get jail() {
    return { level: "cristal-den-center", path: "police-hq.cells" };
  }
}

