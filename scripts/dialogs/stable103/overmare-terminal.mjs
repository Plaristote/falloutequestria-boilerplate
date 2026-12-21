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

  // Taking Sentinel makes the Overmare protest, unless she is dead. Under the dark magic, there is no debate.
  overmareOutOfTheWay() {
    return game.hasVariable("overmareDead");
  }

  isCursed() {
    return game.player.getBuff("dark-magic-buff") != null;
  }

  overmareWillProtest() {
    return !this.overmareOutOfTheWay() && !this.isCursed();
  }

  overmareWillProtestCursed() {
    return !this.overmareOutOfTheWay() && this.isCursed();
  }

  // The dwellers side with a player who can speak
  canWinOverStable() {
    return game.player.statistics.speech > 80;
  }

  cannotWinOverStable() {
    return !this.canWinOverStable();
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

  // "won": the dwellers chose the player. "kept": the Overmare kept her seat, and shares the imprint
  activateAndWinOverStable() {
    game.setVariable("overmareProtest", "won");
    this.resolve("sentinel-player");
  }

  // The curse does not argue: the Overmare dies, and the Stable ends up as if she had been dead before
  activateAndKillOvermare() {
    game.setVariable("overmareDead", 1);
    game.setVariable("overmareProtest", "killed");
    this.resolve("sentinel-player");
  }

  activateOvermareKeepsSeat() {
    game.setVariable("overmareProtest", "kept");
    this.resolve("sentinel-player");
  }

  destroySentinelAtTerminal() {
    this.resolve("sentinel-destroyed");
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
