import {OsiTerminal} from "./osi-terminal.mjs";

export class TerminalOffices extends OsiTerminal {
  constructor(model) {
    super(model);
    this.dialogEntryState = "offices/entry";
    this.hackable = true;
    this.terminalDifficulty = 1;
  }
}
