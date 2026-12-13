import {GuardBehaviour} from "../guard.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";

export default class extends GuardBehaviour {
  get dialog() {
    return Council.areRangersHostile() ? null : "steel-rangers/council-guard";
  }

  // They are not part of a level group: name the squad explicitly
  get squad() {
    return level.find(object => object.objectName.indexOf("council-guard") == 0);
  }
}
