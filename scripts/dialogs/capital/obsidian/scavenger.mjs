export default class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  canCallHimOut() {
    return game.player.statistics.speech >= 60;
  }

  runAway() {
    this.dialog.npc.script.runAway();
  }

  canAskAboutRangers() {
    return game.quests.hasQuest("steel-rangers/join");
  }
}
