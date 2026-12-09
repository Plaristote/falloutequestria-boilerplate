import {skillCheck} from "../../../cmap/helpers/checks.mjs";

const strengthToIntimidate = 8;

class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  getEntryPoint() {
    this.quest.script.pushUniqueEvent("met-herd-leader");
    if (this.herdAssaultLaunched)
      return this.hasKilledEnforcers() ? "after-herd-assault" : "assault-ongoing";
    if (this.dialog.npc.hasVariable("onBibinStart"))
      return "on-bibin-start";
    if (this.quest.script.foughtAlongHerd)
      return "after-fight";
  }

  get quest() {
    return this.dialog.npc.script.quest;
  }

  sentByBibin() {
    return !this.quest.hidden;
  }

  canTryToNegotiate() {
    return this.quest.hasVariable("sentToNegotiate");
  }

  hasKilledEnforcers() {
    return this.quest.isObjectiveCompleted("kill-scouts") || this.quest.script.enforcersWithdrewPeacefully;
  }

  get herdAssaultLaunched() {
    return this.quest.hasVariable("herdAssaultLaunched");
  }

  get strongestAlly() {
    return game.playerParty.mostSkilledAt("strength");
  }

  canPersuadeToFight() {
    return !this.hasKilledEnforcers()
        && !this.herdAssaultLaunched
        && !this.dialog.npc.hasVariable("fightPersuadeAttempted");
  }

  // Playing on the herd's pride
  persuadeToFight() {
    this.dialog.npc.setVariable("fightPersuadeAttempted", 1);
    return skillCheck(game.player, "speech", { target: 110 }) ? "fight-persuade-success" : "fight-persuade-failure";
  }

  canIntimidateToFight() {
    return this.dialog.npc.hasVariable("fightPersuadeAttempted")
        && !this.dialog.npc.hasVariable("fightIntimidateAttempted")
        && !this.hasKilledEnforcers()
        && !this.herdAssaultLaunched
        && this.strongestAlly.statistics.strength >= strengthToIntimidate;
  }

  intimidateToFight() {
    this.dialog.npc.setVariable("fightIntimidateAttempted", 1);
    return skillCheck(this.strongestAlly, "strength", { dice: 5, target: 11 }) ? "fight-intimidate-success" : "fight-intimidate-failure";
  }

  startHerdAssault() {
    this.quest.setVariable("herdAssaultLaunched", 1);
    this.quest.script.pushUniqueEvent("herd-incited");
    level.addTextBubble(this.dialog.npc, this.dialog.tr("assault-bubble"), 4500, "yellow");
    level.script.launchHerdAssault();
  }

  onBibinStart() {
    if (this.dialog.npc.hasVariable("onBibinStart"))
      return { textKey: "on-bibin-restart" };
    else
      this.dialog.npc.setVariable("onBibinStart", 1);
  }

  completeQuest() {
    if (this.herdAssaultLaunched)
      this.quest.script.pushUniqueEvent("herd-wiped-out-enforcers");
    else if (this.quest.script.foughtAlongHerd)
      this.quest.script.pushUniqueEvent("fought-off-enforcers");
    this.quest.script.pushUniqueEvent("rescued-herd");
    this.quest.completeObjective("rescue");
    this.quest.completed = true;
    level.addTextBubble(this.dialog.npc, this.dialog.tr("leave-bubble"), 4500, "yellow");
    level.script.herdWithdraw();
  }

  startFight() {
    this.quest.script.pushUniqueEvent("betrayed-herd");
    level.findGroup("herd").objects.forEach(model => model.attacksOnSight = true);
    this.dialog.npc.setAsEnemy(game.player);
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
