import {OsiTerminal} from "./osi-terminal.mjs";

export class TerminalAccounting extends OsiTerminal {
  constructor(model) {
    super(model);
    this.dialogEntryState = "accounting/entry";
  }
}
