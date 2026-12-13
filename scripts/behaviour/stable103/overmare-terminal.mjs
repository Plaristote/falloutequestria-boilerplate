import Terminal from "../terminal.mjs";
import * as Lore from "../../quests/stable-103/sentinelLore.mjs";

export default class extends Terminal {
  constructor(model) {
    super(model);
    this.model = model;
    this.dialog = "stable103/overmare-terminal";
    this.resolved = false;
  }

  initialize() {
    this.enabled = true;
  }

  get canBeUsed() {
    return Lore.knowsAboutSentinel() || this.model.hasVariable("justHacked");
  }

  get terminalDifficulty() {
    return 3;
  }

  get hackable() {
    return !Lore.knowsAboutSentinel();
  }

  onHackingSuccess() {
    super.onHackingSuccess();
    Lore.learnAboutSentinel();
    this.model.setVariable("justHacked", 1);
    level.initializeDialog(this.model, this.dialog);
  }

  get sprite() {
    return "wall-terminal-right";
  }

  onEnabledChanged() {
    this.model.setAnimation(this.sprite + "-sleep");
  }
}
