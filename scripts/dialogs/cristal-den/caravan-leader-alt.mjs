import {Dialog} from "./caravan-leader.mjs";

// Bare-bones version of Laurie's dialog, for generic caravan leaders:
// caravan trips, ghoul expeditions and the Thornhoof caravan.
class ReplacementDialog extends Dialog {
  onThornhoofCaravan() {
    return this.thornhoofWasValidatedByFargo()
      ? "thornhoof-caravan/accept-approved"
      : "thornhoof-caravan/need-approval";
  }

  thornhoofCaravanAccepted() {
    this.thornhoofCaravan.setVariable("convincedReplacement", 1);
    super.thornhoofCaravanAccepted();
  }
}

export function create(dialog) {
  return new ReplacementDialog(dialog);
}
