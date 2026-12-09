import {QuestHelper, QuestFlags} from "../helpers.mjs";

const questName = "hillburrow/oldSheriffMurder";

export function initializeOldSheriffMurderQuest() {
  game.quests.addQuest(questName);
}

export function hasOldSheriffMurderQuest() {
  return game.quests.hasQuest(questName);
}

export function hasActiveOldSheriffMurderQuest() {
  return hasOldSheriffMurderQuest() && game.quests.getQuest(questName).inProgress;
}

export function hasMetWaterCarrier() {
  const waterCarrier = game.getCharacter("hillburrow/water-carrier");
  const delivery     = game.quests.getQuest("cristal-den/bibins-sabotage-delivery");

  return (!!waterCarrier && waterCarrier.hasVariable("identity-known"))
      || (!!delivery && (delivery.isObjectiveCompleted("delivery") || delivery.script.hasEvent("learn-water-carrier-identity")));
}

export function onEvidenceRevealed() {
  const quest = game.quests.addQuest(questName, QuestFlags.HiddenQuest);
  quest.completeObjective("findMurderer");
  if (quest.script.hasEvent("talkedWithWaterCarrier"))
    quest.script.pushUniqueEvent("foundSheriffStar");
  else
    quest.script.pushUniqueEvent("foundSheriffStarAlt");
}

export function startWaterCarrierScene() {
  level.script.waterCarrierSheriffAmbushScene.initialize();
}

export function isAfterVengeanceSpeechEnabled(character) {
  const quest = game.quests.getQuest(questName);

  return quest
    && quest.isObjectiveCompleted("avenged")
    && !character.hasVariable("afterVengeanceSpeech");
}

export function onAfterVengeanceSpeechStarted(character) {
  character.setVariable("afterVengeanceSpeech", 1);
}

export function startOldSheriffVengeance() {
  const quest = game.quests.getQuest(questName);

  quest.setVariable("vengeanceOngoing", 1);
}

export function isVengeanceOngoing() {
  const quest = game.quests.getQuest(questName);

  return quest.hasVariable("vengeanceOngoing");
}

// Itchy goes after the water carrier alone. The quest ends when the dialog ends.
export function onSheriffLeftForVengeance() {
  const quest = game.quests.getQuest(questName);

  if (quest && !quest.completed) {
    quest.script.pushUniqueEvent("vengeanceAlone");
    quest.failObjective("avenged");
    quest.completed = true;
  }
}

// Itchy and the player decided to go after Bibin together: the old sheriff's case is closed.
export function onSheriffJoinedParty() {
  const quest = game.quests.getQuest(questName);

  if (quest && !quest.hidden && quest.inProgress && quest.isObjectiveCompleted("solveMurder")) {
    quest.script.pushUniqueEvent("vendettaPartnership");
    quest.completed = true;
  }
}

export function failVengeance() {
  const quest = game.quests.getQuest(questName);
  const waterCarrier = game.getCharacter("hillburrow/water-carrier");
  const sheriff = game.getCharacter("hillburrow/sheriff");

  if (sheriff)
    sheriff.takeSanctionedDamage(sheriff.statistics.hitPoints * 10, waterCarrier);
  quest.setVariable("vengeanceFailure", 1);
  quest.unsetVariable("vengeanceOngoing");
  if (!quest.completed) {
    quest.script.pushUniqueEvent("vengeanceAlone");
    quest.failObjective("avenged");
    quest.completed = true;
  }
}

// Bibin is dead. Quest is already done, but Itchy should react. 
export function onBibinKilled() {
  const quest = game.quests.getQuest(questName);
  const sheriff = game.getCharacter("hillburrow/sheriff");

  if (!quest || quest.hidden || !sheriff || !sheriff.isAlive())
    return ;
  if (quest.completed || sheriff.hasVariable("toldSheriffAboutBibin")) {
    sheriff.setVariable("bibinClosurePending", 1);
    if (game.playerParty.containsCharacter(sheriff))
      level.addTextBubble(sheriff, quest.script.tr("sheriff-justice-bubble"), 5000, "green");
  }
}

export function isBibinClosurePending(character) {
  return character.hasVariable("bibinClosurePending");
}

export function onBibinClosureSpoken(character) {
  character.unsetVariable("bibinClosurePending");
}

export function shouldMurdererDisappear() {
  const quest = game.quests.getQuest(questName);
  return quest && quest.hasVariable("vengeanceFailure");
}

export class OldSheriffMurder extends QuestHelper {
  initialize() {
    this.model.location = "hillburrow";
    this.model.addObjective("findMurderer", this.tr("find-murderer"));
    this.model.addObjective("solveMurder", this.tr("solve-murder"));
    this.model.addObjective("talkToDoctor", this.tr("talk-to-doctor"));
  }

  get xpReward() {
    let value = 2000;
    if (this.model.isObjectiveCompleted("solveMurder"))
      value += 1250;
    if (this.model.isObjectiveCompleted("avenged"))
      value += 1150;
    return value;
  }

  getDescription() {
    let text = this.tr("description");

    text += this.tr("desc-autopsy");
    this.events.forEach(event => {
      text += this.tr(`desc-${event}`);
    });
    return text;
  }

  onItemPicked(item) {
    if (item.itemType == "quest-hillburrow-murder-evidence")
      this.pushUniqueEvent("gotStarFromWaterCarrier");
  }

  onCharacterKilled(character, killer) {
    if (character.characterSheet == "hillburrow/sheriff" && isVengeanceOngoing()) {
      // Itchy Powder died in the fight against the water carrier.
      this.pushUniqueEvent("vengeanceFailure");
      this.model.setVariable("vengeanceFailure", 1);
      this.model.unsetVariable("vengeanceOngoing");
      this.model.failObjective("avenged");
      this.model.completed = true;
    }
    else if (character.characterSheet == "hillburrow/water-carrier" && isVengeanceOngoing()) {
      this.pushUniqueEvent("avenged");
      this.model.completeObjective("avenged");
      if (killer.characterSheet == "hillburrow/sheriff")
        this.model.setVariable("sherifffDealtFatalBlow", 1);
      this.model.unsetVariable("vengeanceOngoing");
      this.model.completed = true;
    }
  }
}
