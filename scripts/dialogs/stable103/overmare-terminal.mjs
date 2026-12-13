import {SentinelOutcome} from "../../characters/rathian/flags.mjs";
import * as Lore from "../../quests/stable-103/sentinelLore.mjs";

export default class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  get overmare() {
    return level.script.overmare;
  }

  get sentinelOutcome() {
    return Lore.sentinelOutcome();
  }

  get sentinelActivated() {
    return game.getVariable("sentinelActivated", null);
  }

  get isResolved() {
    return this.dialog.npc.script.resolved;
  }

  get overmareWillActivate() {
    return this.sentinelActivated === "overmare";
  }

  get playerCanActivate() {
    return this.sentinelOutcome === SentinelOutcome.AppliedToPlayer;
  }

  getEntryPoint() {
    if (this.dialog.npc.hasVariable("justHacked")) {
      this.dialog.npc.unsetVariable("justHacked");
      return "hacked/entry";
    }
    if (this.isResolved)
      return "already-resolved";
    if (this.overmareWillActivate)
      return "overmare-activates/entry";
    if (this.playerCanActivate)
      return "player-options/entry";
    if (this.sentinelOutcome === SentinelOutcome.AppliedToRathian)
      return "not-yours/entry";
    return "nothing-to-do/entry";
  }

  resolve(ending) {
    this.dialog.npc.script.resolved = true;
    game.setVariable("gameEnding", ending);
    game.gameFinished();
  }

  overmareActivatesSentinel() {
    this.resolve("sentinel-overmare");
  }

  activateSentinelAsPlayer() {
    this.resolve("sentinel-player");
  }

  destroySentinelAtTerminal() {
    this.resolve("sentinel-destroyed");
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
