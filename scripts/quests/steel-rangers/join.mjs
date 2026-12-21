import {QuestHelper} from "../helpers.mjs";

export const plaqueType = "ranger-plaque";
export const plaqueTotal = 3;
const reputationReward = 50;

function partyMembers() {
  return Array.from(game.playerParty.list);
}

function countInParty(itemType) {
  return partyMembers().reduce((total, member) => total + member.inventory.count(itemType), 0);
}

function removeFromParty(itemType, quantity) {
  partyMembers().forEach(member => {
    const removed = Math.min(quantity, member.inventory.count(itemType));

    if (removed > 0) {
      member.inventory.removeItemOfType(itemType, removed);
      quantity -= removed;
    }
  });
}

export default class extends QuestHelper {
  initialize() {
    this.model.location = "capital";
    this.model.addObjective("find-ranger-plaques", this.tr("find-ranger-plaques"));
    this.checkPlaques();
  }

  get xpReward() {
    return 2000;
  }

  getDescription() {
    return "<p>" + this.tr("description") + "</p>";
  }

  get turnedIn() {
    return this.model.getVariable("turnedIn", 0) == 1;
   }

  get plaqueCount() {
    if (this.turnedIn)
      return plaqueTotal;
    return Math.min(plaqueTotal, countInParty(plaqueType));
  }

  get hasAllPlaques() {
    return this.plaqueCount >= plaqueTotal;
  }

  checkPlaques() {
    if (this.hasAllPlaques && !this.model.isObjectiveCompleted("find-ranger-plaques"))
      this.model.completeObjective("find-ranger-plaques");
  }

  onItemPicked(item) {
    if (item.itemType === plaqueType)
      this.checkPlaques();
  }

  onCharacterKilled(character) {
    if (character.objectName === "cabbit" && this.model.inProgress)
      this.model.failed = true;
  }

  turnIn() {
    if (this.model.inProgress && this.hasAllPlaques) {
      this.checkPlaques();
      removeFromParty(plaqueType, plaqueTotal);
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
        label: this.tr("find-plaques", { count: plaqueTotal, currentCount: this.plaqueCount }),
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
