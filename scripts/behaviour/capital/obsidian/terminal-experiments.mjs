import {OsiTerminal} from "./osi-terminal.mjs";

export class TerminalExperiments extends OsiTerminal {
  constructor(model) {
    super(model);
    this.dialogEntryState = "experiments/entry";
  }

  updateSprite() {}
}
