import {noticedForBets, onBibinInvitationDelivered} from "../../../quests/cristal-den/bibins-meeting.mjs";

export default class {
  constructor(dialog) {
    this.dialog = dialog;
    onBibinInvitationDelivered();
  }

  invitation() {
    return this.dialog.t(noticedForBets() ? "entry-bets" : "entry");
  }

  reason() {
    return this.dialog.t(noticedForBets() ? "why-bets" : "why");
  }
}
