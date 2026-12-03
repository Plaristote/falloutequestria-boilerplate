import DialogHelper from "./helpers.mjs";
import {imprisonPlayer} from "../behaviour/jail.mjs";

export default class extends DialogHelper {
  constructor(dialog) {
    super(dialog);
  }

  surrender() {
    if (!imprisonPlayer())
      this.resistArrest();
  }

  resistArrest() {
    const guard = this.dialog.npc;

    guard.setAsEnemy(this.dialog.player);
    guard.requireJoinCombat();
  }
}
