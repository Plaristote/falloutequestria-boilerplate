import {Generator as DefaultGenerator} from "../../generator.mjs";

// Repairable. The OSI terminals will read this to know whether they have power.
export default class extends DefaultGenerator {
  onRunningChanged() {
    super.onRunningChanged();
    level.setVariable("power", this.running ? 1 : 0);
    level.script.updateTerminals?.();
  }
}
