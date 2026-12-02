import {QuestHelper, QuestFlags, requireQuest} from "../helpers.mjs";

const questName = "cristal-den/potioks-spy";

export function potiokSpyQuestStarted() {
  return game.quests.getQuest(questName) != null;
}

export function hasPotiokSpyQuest() {
  const quest = game.quests.getQuest(questName);

  return quest && !quest.hidden;
}

export function knowsAboutPotiokSpyPrisoner() {
  const quest = game.quests.getQuest(questName);

  if (!quest || quest.completed || quest.failed || quest.isObjectiveCompleted("solveSpy"))
    return false;
  return !quest.hidden || quest.isObjectiveCompleted("findSpy");
}

export function onFoundPotiokSpy() {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  quest.completeObjective("findSpy");
}

export function foundPotiokSpy() {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  return quest.isObjectiveCompleted("findSpy");
}

export function onLearnedAboutPotiokSpyConfession() {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  quest.addObjective("learnAboutConfession", quest.script.tr("learnAboutConfession"));
  quest.completeObjective("learnAboutConfession");
}

export function onLearnedAboutSavageConnection() {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  quest.addObjective("learnAboutSavageConnection", quest.script.tr("learnAboutSavageConnection"));
  quest.completeObjective("learnAboutSavageConnection");
}

export function learnedAboutPotiokSpyConfession() {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  return quest.isObjectiveCompleted("learnAboutConfession");
}

export function learnedAboutSavageConnection() {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  return quest.isObjectiveCompleted("learnAboutSavageConnection");
}

export function onStartPotiokSpyEscape(spy) {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  spy.tasks.addTask("followPlayer", 2142, 0);
  game.playerParty.addCharacter(spy);
  quest.addObjective("escortSpy", quest.tr("escortSpy"));
}

export function onEndPotiokSpyEscape(spy) {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  if (quest.isObjectiveCompleted("escortSpy"))
    return ;
  spy.tasks.removeTask("followPlayer");
  game.playerParty.removeCharacter(spy);
  spy.script.delayedRemoval(60000); // in case the dialog never reaches its end
  quest.completeObjective("escortSpy");
  level.initializeDialog(spy, "cristal-den/bibins/potiok-spy", quest.hidden ? "escape-farewell" : "escape-farewell-hired");
}

export function onFinishPotiokSpyEscape(spy) {
  spy.script.delayedRemoval(1500);
}

const spySheet = "cristal-den/bibins/potiok-spy";

function findSpyInParty() {
  return Array.from(game.playerParty.list).find(character => character.characterSheet === spySheet);
}

export function onExitPotiokSpyEscape() {
  const quest = requireQuest(questName, QuestFlags.HiddenQuest);

  if (quest.hasObjective("escortSpy")) {
    const spyInParty = findSpyInParty();
    const spy = spyInParty || level.findObject("hostel.cell-room.potiok-spy");

    if (spyInParty) {
      game.playerParty.removeCharacter(spyInParty);
      spyInParty.tasks.removeTask("followPlayer");
    }
    if (!quest.isObjectiveCompleted("escortSpy")) {
      if (spyInParty)
        quest.completeObjective("escortSpy");
      else {
        quest.failObjective("escortSpy");
        quest.script.onSolvedSpyIssue();
      }
    }
    if (spy && !spyInParty)
      level.deleteObject(spy);
  }
}

export class PotioksSpy extends QuestHelper {
  initialize() {
    this.model.location = "cristal-den";
    this.model.addObjective("findSpy", this.tr("findSpy"));
  }

  get xpReward() {
    let base = 2000;

    if (this.model.isObjectiveCompleted("learnAboutConfession"))
      base += 275;
    if (this.model.isObjectiveCompleted("learnAboutSavageConnection"))
      base += 275;
    if (this.model.isObjectiveCompleted("escortSpy"))
      base += 315;
    return base;
  }

  completeObjective(name) {
    switch (name) {
      case "findSpy":
        this.model.addObjective("solveSpy", this.tr("solveSpy"));
        break ;
      case "escortSpy":
        this.onSolvedSpyIssue();
        break ;
      case "solveSpy":
        this.model.addObjective("report", this.tr("report"));
        break ;
      case "report":
        this.model.completed = true;
        break ;
    }
  }

  onSuccess() {
    super.onSuccess();
    game.dataEngine.addReputation("potioks", 38);
  }

  onCharacterKilled(character) {
    if (this.model.hasObjective("escortSpy"))
      this.model.failObjective("escortSpy");
    if (character.characterSheet === "cristal-den/bibins/potiok-spy")
      this.onKilledSpy();
  }

  onKilledSpy() {
    this.onSolvedSpyIssue();
    this.model.setVariable("killedSpy", 1);
  }

  onSolvedSpyIssue() {
    if (!this.model.hasObjective("solveSpy"))
      this.model.addObjective("solveSpy", this.tr("solveSpy"));
    this.model.completeObjective("solveSpy");
  }
}
