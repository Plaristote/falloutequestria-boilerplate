import {Terminal} from "../laboratory/terminal.mjs";
import GenericTerminal from "../../terminal.mjs";

// TODO we would ideally need to rewrite this, making the laboratory Terminal inherit to GenericTerminal to avoid the patching crap

// The generic terminal's science hacking (hacked flag, xp, skill check), for a terminal
// that also depends on the generator. Set `hackable = true` and `terminalDifficulty` on the subclass.
const hackingMembers = ["hacked", "xpReward", "onUseScience", "hackTerminal", "onHackingSuccess", "onHackingCriticalFailure"];

// Wall terminal of the OSI tower. Works only while the floor 3 generator runs.
export class OsiTerminal extends Terminal {
  onUse(user) {
    if (user === game.player) {
      if (this.alimented)
        level.initializeDialog(this.model, "capital/obsidian/terminal", this.dialogEntryState);
      else
        game.appendToConsole(i18n.t("capital.laboratory.terminal-not-alimented"));
    }
    return true;
  }

  // What the generic hacking code calls "enabled" is the generator's power here
  get enabled() {
    return this.alimented;
  }

  get terminalId() {
    return this.dialogEntryState.split("/")[0];
  }
}

for (const name of hackingMembers)
  Object.defineProperty(OsiTerminal.prototype, name, Object.getOwnPropertyDescriptor(GenericTerminal.prototype, name));
