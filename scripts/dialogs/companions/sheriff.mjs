import DialogHelper from "../companion.mjs";
import {isBibinClosurePending, onBibinClosureSpoken} from "../../quests/hillburrow/oldSheriffMurder.mjs";

export default class extends DialogHelper {
  getEntryPoint() {
    if (isBibinClosurePending(this.dialog.npc))
      return this.bibinClosureDialog();
    return super.getEntryPoint();
  }

  // Bibin died while she was not around to say it: she muses about what to do now.
  bibinClosureDialog() {
    onBibinClosureSpoken(this.dialog.npc);
    this.dialog.mood = "sad";
    return {
      text: this.tr("bibin-dead-closure"),
      answers: [
        {
          symbol:   "bibin-closure-stay",
          textHook: () => this.tr("bibin-closure-stay"),
          hook:     this.entryDialog.bind(this)
        },
        {
          symbol:   "bibin-closure-free",
          textHook: () => this.tr("bibin-closure-free"),
          hook:     this.entryDialog.bind(this)
        }
      ]
    };
  }
}
