import {LevelBase} from "./base.mjs";

export default class extends LevelBase {
  get interiorAmbiance() {
    return "dirty-room";
  }

  get exteriorAmbiance() {
    return "city-ruins";
  }

  get faction() {
    return "cristal-den";
  }

  get exteriorAmbiance() {
    return "town-ruins";
  }

  get interiorAmbiance() {
    return "dirty-room";
  }

  get guardGroups() {
    return ["guards", "police-hq.front"];
  }

  get jail() {
    return { level: "cristal-den-center", path: "police-hq.cells" };
  }
}

