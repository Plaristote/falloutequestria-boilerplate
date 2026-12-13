import DialogHelper from "../helpers.mjs";

export default class extends DialogHelper {
  // He asked once. Anyone who comes back after refusing hears it again, shorter.
  offerText() {
    if (this.dialog.npc.hasVariable("refusedDuel"))
      return { textKey: "offer-again", mood: "neutral" };
  }

  beginDuel() {
    this.dialog.npc.unsetVariable("refusedDuel");
    level.script.beginDuel();
  }

  declined() {
    this.dialog.npc.setVariable("refusedDuel", 1);
  }
}
