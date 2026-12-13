import {QuestHelper} from "../helpers.mjs";

export const plaques = ["ranger-plaque-1", "ranger-plaque-2", "ranger-plaque-3"];
const reputationReward = 50;

function partyMembers() {
  return Array.from(game.playerParty.list);
}

function holderOf(itemType) {
  return partyMembers().find(member => member.inventory.count(itemType) > 0);
}

export default class extends QuestHelper {
  initialize() {
    this.model.location = "capital";
    this.model.addObjective("find-ranger-plaques", this.tr("find-ranger-plaques"));
    this.checkPlaques();
  }

  getDescription() {
    return "<p>" + this.tr("description") + "</p>";
  }

  get turnedIn() {
    return this.model.getVariable("turnedIn", 0) == 1;
   }

  get plaqueCount() {
    if (this.turnedIn)
      return plaques.length;
    return plaques.filter(itemType => holderOf(itemType)).length;
  }

  get hasAllPlaques() {
    return this.plaqueCount >= plaques.length;
  }

  checkPlaques() {
    if (this.hasAllPlaques && !this.model.isObjectiveCompleted("find-ranger-plaques"))
      this.model.completeObjective("find-ranger-plaques");
  }

  onItemPicked(item) {
    if (plaques.indexOf(item.itemType) >= 0)
      this.checkPlaques();
  }

  onCharacterKilled(character) {
    if (character.objectName === "cabbit" && this.model.inProgress)
      this.model.failed = true;
  }

  turnIn() {
    if (this.model.inProgress && this.hasAllPlaques) {
      this.checkPlaques();
      plaques.forEach(itemType => holderOf(itemType).inventory.removeItemOfType(itemType));
      this.model.setVariable("turnedIn", 1);

      const armorQuest = game.quests.getQuest("steel-rangers/powerArmor");

      if (armorQuest && armorQuest.hasObjective("join"))
        armorQuest.completeObjective("join");
      game.player.statistics.togglePerk("steel-ranger", true);
      game.dataEngine.addReputation("steel-rangers", reputationReward);
      this.model.completed = true;
      return true;
    }
    return false;
  }

  getObjectives() {
    return [
      {
        label: this.tr("find-plaques", { count: plaques.length, currentCount: this.plaqueCount }),
        success: this.hasAllPlaques
      },
      {
        label: this.tr("bring-to-cabbit"),
        success: this.turnedIn,
        failed: !this.turnedIn && this.model.failed
      }
    ];
  }

  completeObjective(name) {
  }
}
