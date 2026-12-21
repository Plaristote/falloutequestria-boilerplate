// Science needed to restore the deleted data, and the XP it gives (once per terminal)
const decrypt = {
  accounting:  { science: 50, xp: 50 },
  experiments: { science: 60, xp: 100 },
  offices:     { science: 75, xp: 150 }
};

export default class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  canDecrypt(terminal) {
    return game.playerParty.highestStatistic("science") >= decrypt[terminal].science;
  }

  canDecryptAccounting() { return this.canDecrypt("accounting"); }
  canDecryptOffices() { return this.canDecrypt("offices"); }
  canDecryptExperiments() { return this.canDecrypt("experiments"); }

  get safe() {
    return level.findObject("floor#5.safe");
  }

  // The safe next to the offices terminal: only once the terminal has been hacked (science)
  canUnlockSafe() {
    const script = this.safe?.script;

    return !!script && script.locked && !!this.dialog.npc.script?.hacked;
  }

  unlockSafe() {
    if (this.canUnlockSafe()) {
      this.safe.script.toggleLocked();
      game.appendToConsole(i18n.t("messages.locker-unlocked"));
    }
  }

  rewardOnce(terminal) {
    const variable = `decrypted-${terminal}`;
    const xp = decrypt[terminal].xp;

    if (level.hasVariable(variable))
      return ;
    level.setVariable(variable, 1);
    game.player.statistics.addExperience(xp);
    game.appendToConsole(i18n.t("messages.xp-gain", {xp}));
  }

  decryptedAccounting() { this.rewardOnce("accounting"); }
  decryptedOffices() { this.rewardOnce("offices"); }
  decryptedExperiments() { this.rewardOnce("experiments"); }
}
