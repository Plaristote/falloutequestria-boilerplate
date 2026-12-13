import DialogHelper from "../helpers.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";
import {afterDialog} from "../../behaviour/spawn.mjs";

export default class extends DialogHelper {
  isVisiting() {
    return Council.isVisiting();
  }

  entryText() {
    return { textKey: Council.isVisiting() ? "entry" : "idle", mood: "neutral" };
  }

  acceptEscort() {
    afterDialog(this.dialog.npc, "escortOut", () => Council.escortOut());
  }

  attack() {
    Council.turnRangersHostile();
    this.startFight();
  }
}
