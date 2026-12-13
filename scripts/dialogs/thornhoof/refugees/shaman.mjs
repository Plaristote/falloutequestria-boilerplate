import {requireQuest, QuestFlags} from "./../../../quests/helpers.mjs";
import {multipleSkillCheck, skillCheck} from "./../../../cmap/helpers/checks.mjs";

import * as Research from "../../../behaviour/thornhoof/research.mjs";

class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  knowsAboutCrystalMagic() {
    return this.crystalsQuest && this.crystalsQuest.talkedAboutCrystalMagic;
  }

  gaveStolenCrystalForDemo() {
    game.dataEngine.addReputation("basalburg-refugees", -25);
    game.player.inventory.removeItemOfType("crystal-companion");
    this.dialog.npc.inventory.addItemOfType("crystal-companion");
  }

  hasCrystalCompanion() {
    return game.player.inventory.count("crystal-companion") > 0;
  }

  /*
   * Refugees Crystal Quest
   */
  get crystalsQuest() {
    return game.quests.getQuest("thornhoof/refugeesCrystals");
  }

  get crystalsQuestFlags() {
    return this.crystalsQuest?.script?.Flags;
  }

  canStartCrystalsTalk() {
    return this.crystalsQuest?.script?.canStartCrystalsTalkWithShaman;
  }

  canConvinceCrystalsTalk() {
    return game.player.statistics.speech >= 75;
  }

  canConvinceCooperate() {
    return this.canConvinceCrystalsTalk && this.knowsAboutCrystalMagic;
  }

  learnedAboutCrystalsHealing() {
    const quest = requireQuest("thornhoof/refugeesCrystals", QuestFlags.HiddenQuest);
    quest.script.onTalkedAboutCrystalMagic();
  }

  crystalsQuestTalked() {
    this.crystalsQuest.script.onTalkedWithShaman();
  }

  crystalsQuestConvince() {
    this.crystalsQuest.script.onShamanDebateEnded(this.crystalsQuestFlags.ShamanConvinced);
  }

  crystalsQuestCooperate() {
    this.crystalsQuest.script.onShamanDebateEnded(this.crystalsQuestFlags.ShamanCooperating);
  }

  crystalsQuestConvinced() {
    this.crystalsQuest.script.onShamanDebateEnded(this.crystalsQuestFlags.PlayerConvinced);
  }

  crystalsQuestRefusal() {
    this.crystalsQuest.script.onShamanDebateEnded(this.crystalsQuestFlags.ShamanRefusal);
  }

  crystalsQuestIntimidated() {
    this.crystalsQuest.script.flags.add(this.crystalsQuestFlags.ShamanIntimidated);
  }

  crystalsQuestIntimidateCheck() {
    const success = multipleSkillCheck(game.player, ["strength", "charisma"], {
      dice: 5,
      target: 10
    })
    return "about-crystals/intimidation/" + (success ? "success" : "failure");
  }

  get crystalsQuestIntimidateSpeechSucess() {
    if (this._cqiss === undefined)
      this._cqiss = skillCheck(game.player, "speech");
    return this._cqiss;
  }

  crystalsQuestIntimidateSpeechCheck() {
    return "about-crystals/intimidation/speech-"
      + (this.crystalsQuestIntimidateSpeechSuccess ? "success" : "failure");
  }

  crystalsQuestIntimidateSpeechText() {
    return this.dialog.t(
      "about-crystals/intimidated/answer002" +
      (this.crystalsQuestIntimidateSpeechSuccess ? "" : "-fail")
    );
  }

  get crystalsQuestHelpedRefugees() {
    return this.crystalsQuest.script.flags.has(this.crystalsQuestFlags.PlayerConvinced);
  }

  /*
   * Siege of Thornhoof: what Beryl and the militia need from her
   */
  needsTuningStone() {
    const quest = game.quests.getQuest("thornhoof/resonator");

    return !!quest?.inProgress && !quest.isObjectiveCompleted("tuning-stone")
      && !this.dialog.npc.hasVariable("gaveStone") && !game.player.inventory.getItemOfType("crystal-companion");
  }

  needsLullaby() {
    return !!game.quests.getQuest("thornhoof/batteryCharge")?.inProgress
      && game.getVariable("shamanTaughtLullaby", 0) != 1;
  }

  needsLattice() {
    return !!game.quests.getQuest("thornhoof/batteryCharge")?.inProgress
      && !Research.isResearchWiped() && game.getVariable("shamanGaveLattice", 0) != 1;
  }

  canAskVolunteers() {
    const levy = game.quests.getQuest("thornhoof/levy");

    return !!levy && !levy.script.hasRecruited("refugees") && !this.dialog.npc.hasVariable("refusedLevy")
      && game.getVariable("thornhoofBattleStarted", 0) != 1;
  }

  // Someone she resents has to talk her into it, and only gets one try at each request
  askFor(request) {
    this.request = request;
    if (Research.shamanAttitude() != "hostile")
      return this.grant();
    if (this.dialog.npc.hasVariable(`refused-${request}`))
      return "siege/refused";
    return "siege/hostile";
  }

  askStone() { return this.askFor("stone"); }
  askLullaby() { return this.askFor("lullaby"); }
  askLattice() { return this.askFor("lattice"); }

  pleadForHelp() {
    if (game.player.statistics.speech >= 110)
      return this.grant();
    this.dialog.npc.setVariable(`refused-${this.request}`, 1);
    return "siege/refused";
  }

  grant() {
    switch (this.request) {
    case "stone":
      this.dialog.npc.setVariable("gaveStone", 1);
      game.player.inventory.addItemOfType("crystal-companion");
      break ;
    case "lullaby":
      game.setVariable("shamanTaughtLullaby", 1);
      break ;
    case "lattice":
      game.setVariable("shamanGaveLattice", 1);
      break ;
    }
    const mood = Research.shamanAttitude() == "friendly" ? "friendly" : "grudging";
    return `siege/${this.request}-${mood}`;
  }

  askVolunteers() {
    if (game.dataEngine.getReputation("thornhoof-refugees") >= 15 || game.player.statistics.speech >= 100) {
      game.quests.getQuest("thornhoof/levy").script.addVolunteers("refugees", 3);
      return "siege/volunteers";
    }
    this.dialog.npc.setVariable("refusedLevy", 1);
    return "siege/volunteers-refused";
  }

  /*
   * Refugees Fight Quest
   */
  get fightQuest() {
    return game.quests.getQuest("thornhoof/refugeesFight");
  }

  canStartWoundedPonyTalk() {
    if (this.fightQuest && this.fightQuest.isObjectiveCompleted("interrogate-shaman"))
      return false;
    return this.fightQuest.script.woundedDetected > 0;
  }

  woundedPonyAlreadyDetected() {
    return this.fightQuest.script.woundedDetected > 1;
  }

  woundedPonyCanSkipConvincing() {
    return game.player.statistics.speech >= 80;
  }

  woundedPonyLearnAboutFriends() {
    this.fightQuest.script.learnAboutHideout = "shaman";
  }

  woundedPonyLearnAboutWounded() {
    this.fightQuest.script.woundedDetected = 2;
  }

  woundedPonyStart() {
    this.fightQuest.completeObjective("interrogate-shaman");
  }

  woundedPonyTryConvinceTellOnWounded() {
    if (this.crystalsQuestHelpedRefugees)
      return "about-wounded/path-1#2-success";
    return "about-wounded/path-1#2-failure-alt";
  }

  woundedPonyTryConvinceTellOnWoundedAlt() {
    let threshold = 80;

    if (this.crystalsQuestHelpedRefugees)
      threshold = 50;
    return game.player.statistics.speech >= threshold
      ? "about-wounded/path-1#2-success-alt"
      : "about-wounded/path-1#2-failure-alt";
  }

  woundedPonyTriConvinceTellOnWoudedAlt2() {
    if (this.crystalsQuestHelpedRefugees)
      return "about-wounded/path-1#2-success";
    return "about-wounded/P1A8-failure";
  }

  woundedPonyTryConvinceFairTrial() {
    if (this.crystalsQuestHelpedRefugees)
      return "about-wounded/convinced";
    return "about-wounded/thornhoof-justice-fail";
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
