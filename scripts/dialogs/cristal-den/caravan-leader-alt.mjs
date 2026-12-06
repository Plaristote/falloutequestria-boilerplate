import Dialog from "./caravan-leader.mjs";
import {getFargoGrudge} from "../../behaviour/cristal-den/caravanLeadership.mjs";

export default class ReplacementDialog extends Dialog {
  onJoinCaravan() {
    if (getFargoGrudge() === "refused")
      return "banned-by-fargo";
    return super.onJoinCaravan();
  }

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
