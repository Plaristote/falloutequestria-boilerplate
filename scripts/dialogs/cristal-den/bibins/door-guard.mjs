const requiredSkill = { barter: 70, speech: 70 };

export default class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  getEntryPoint() {
    return this.dialog.npc.script.isBribed ? "already-bribed" : "entry";
  }

  bribeWithBarter() {
    return this.tryToBribe("barter");
  }

  bribeWithSpeech() {
    return this.tryToBribe("speech");
  }

  tryToBribe(skill) {
    if (game.player.statistics[skill] >= requiredSkill[skill]) {
      this.dialog.npc.script.onBribed();
      return "on-bribed";
    }
    return "on-refused";
  }
}
