import {skillCheck} from "../../../cmap/helpers/checks.mjs";
import {canWarnPotioksAboutBibin} from "../../../quests/hillburrow/sabotage.mjs";
import {hasPotiokSpyQuest} from "../../../quests/cristal-den/potioks-spy.mjs";
import {RanchAccess} from "../../../levels/cristal-den-ranch.mjs";

class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  get matriarch() {
    return game.getCharacter("cristal-den/potioks/matriarch");
  }

  wasSentByBitty() {
    return canWarnPotioksAboutBibin();
  }

  wasSentByPat() {
    return level.getVariable("sentByPat", 0) == 1 && !hasPotiokSpyQuest();
  }

  wasSentByEnforcers() {
    return game.getVariable("cristalDenEnforcersRecommendToPotiok", 0) == 1 && !hasPotiokSpyQuest();
  }

  matriarchWillReceiveAboutBitty() {
    const result = this.matriarchWillReceiveAboutJob();

    if (result != "on-matriarch-dead")
      this.matriarch.setVariable("sabotagePrompt", 1);
    level.script.grantAccess(RanchAccess.MatriarchOffice);
    return "on-sent-by-bitty";
  }

  matriarchWillReceiveAboutJob() {
    if (!this.matriarch || !this.matriarch.isAlive()) {
      this.dialog.npc.script.onMatriarchDeathNoticed();
      return "on-matriarch-dead";
    } else {
      this.matriarch.setVariable("jobPrompt", 1);
    }
    level.script.grantAccess(RanchAccess.MatriarchOffice);
    return "on-sent-by-bitty";
  }

  matriarchWillReceiveAboutApplyingForJob() {
    if (this.matriach)
      this.matriarch.setVariable("jobPrompt", 1);
    return this.matriarchWillReceiveAboutJob();
  }

  hasMatriarchQuest() {
    return hasPotiokSpyQuest();
  }

  hasSpyNews() {
    const quest = game.quests.getQuest("cristal-den/potioks-spy");

    return !!quest && quest.hidden && quest.isObjectiveCompleted("findSpy") && !quest.completed;
  }

  matriarchWillReceiveAboutNews() {
    if (!this.matriarch || !this.matriarch.isAlive()) {
      this.dialog.npc.script.onMatriarchDeathNoticed();
      return "on-matriarch-dead";
    }
    level.script.grantAccess(RanchAccess.MatriarchOffice);
    return "on-sent-by-bitty";
  }

  get persuasionCooldown() { return 6 * 60 * 60; }

  hasMetMatriarch() {
    return !!this.matriarch && this.matriarch.hasVariable("met");
  }

  canTryToPersuade() {
    const failedAt = this.dialog.npc.getVariable("persuasionFailedAt", 0);

    return this.hasMetMatriarch()
        && (failedAt == 0 || game.timeManager.getTimestamp() - failedAt > this.persuasionCooldown);
  }

  persuadeSecretary() {
    if (skillCheck(game.player, "speech", { dice: 100, target: 110 }))
      return this.matriarchWillReceiveAboutNews();
    this.dialog.npc.setVariable("persuasionFailedAt", game.timeManager.getTimestamp());
    return "persuade-failure";
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
