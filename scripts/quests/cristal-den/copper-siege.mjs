import {QuestHelper} from "../helpers.mjs";
import {herdSiegeLevelName, ensureHerdSiegeLocation} from "./herd-siege-location.mjs";

export default class extends QuestHelper {
  constructor(model) {
    super(model);
    this.xpReward = 1200;
  }

  initialize() {
    this.model.addObjective("kill-herd");
    this.model.addObjective("report");
    ensureHerdSiegeLocation();
  }

  get location() {
    return this.model.isObjectiveCompleted("kill-herd") ? "cristal-den" : "wasteland";
  }

  get rescueQuest() {
    return game.quests.getQuest("cristal-den/bibins-rescue-herd");
  }

  get herdEscaped() {
    const rescue = this.rescueQuest;

    return !!rescue && rescue.isObjectiveCompleted("rescue");
  }

  getDescription() {
    let text = `<p>${this.tr("description")}</p>`;

    if (this.model.isObjectiveCompleted("kill-herd"))
      text += `<p>${this.tr("desc-herd-killed")}</p>`;
    else if (this.herdEscaped)
      text += `<p>${this.tr("desc-herd-escaped")}</p>`;
    return text;
  }

  onCharacterKilled(character) {
    if (typeof level == "undefined" || level.name != herdSiegeLevelName)
      return ;
    const herd = level.findGroup("herd");

    if (character.parent == herd && herd.objects.filter(object => object.isAlive()).length == 0)
      this.model.completeObjective("kill-herd");
  }

  onSuccess() {
    super.onSuccess();
    game.dataEngine.addReputation("cristal-den", 25);
  }

  onFailed() {
    super.onFailed();
    game.dataEngine.addReputation("cristal-den", -15);
  }
}
