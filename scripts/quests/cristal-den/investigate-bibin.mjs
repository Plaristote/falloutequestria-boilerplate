import {QuestHelper} from "../helpers.mjs";

export class InvestigateBibin extends QuestHelper {
  initialize() {
    this.model.location = "cristal-den";
    this.model.addObjective("findEvidence");
  }

  get xpReward() {
    let xp = 1250;
    if (this.metHerdLeader) xp += 250;
    if (this.hasNoteEvidence) xp += 250;
    if (this.hasHerdLetter) xp += 250;
    return xp;
  }

  getDescription() {
    let text = `<p>${this.model.tr("description")}</p>`;

    if (this.mustSneak)
      text += `<p>${this.model.tr("desc-sneaky-job")}</p>`;
    if (this.metHerdLeader)
      text += `<p>${this.model.tr("desc-met-herd-leader")}</p>`;
    else if (this.hasHerdLetter)
      text += `<p>${this.model.tr("desc-found-herd-letter")}</p>`;
    else if (this.hasNoteEvidence)
      text += `<p>${this.model.tr("desc-found-note")}</p>`;
    if (this.model.completed)
      text += `<p>${this.model.tr("desc-completed")}</p>`;
    return text;
  }

  get mustSneak() {
    if (!this.isObjectiveCompleted("findEvidence") && game.diplomacy.areEnemies("player", "bibins-band"))
      this.model.setVariable("bibinEnemy", 1);
    return this.model.getVariable("bibinEnemy", 0);
  }

  get herdSiegeQuest() {
    return game.quests.getQuest("cristal-den/bibins-rescue-herd");
  }

  // Only counts when Bibin sent the player (the rescue quest is then visible): the herd leader
  // tells them so herself. Meeting her any other way proves nothing about Bibin.
  get metHerdLeader() {
    const rescue = this.herdSiegeQuest;

    return !!rescue && !rescue.hidden && rescue.script.hasEvent("met-herd-leader");
  }

  get hasHerdLetter() {
    return this.hasEvent("read-herd-letter");
  }

  get hasNoteEvidence() {
    return this.hasEvent("read-outpost-note");
  }

  canReportOutpostNote() {
    const outpostQuest = game.quests.getQuest("cristal-den/copper-outpost");
    return this.hasNoteEvidence && outpostQuest?.script?.reportedGoldenHerdInvolvement === true;
  }

  isObjectiveCompleted(name) {
    if (name === "findEvidence" && (this.metHerdLeader || this.hasNoteEvidence || this.hasHerdLetter))
      return true;
    return null;
  }

  completeObjective(name) {
    switch (name) {
      case "confirmTies":
        this.model.completed = true;
        break;
    }
  }
}
