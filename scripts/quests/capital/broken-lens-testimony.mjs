import {QuestHelper} from "../helpers.mjs";

const testimony = "osi-testimony-holodisk";

export default class extends QuestHelper {
  get xpReward() {
    return 750;
  }

  initialize() {
    this.model.location = "capital";
    this.model.addObjective("find-testimony", this.tr("find-testimony"));
    if (game.player.inventory.count(testimony) > 0)
      this.model.completeObjective("find-testimony");
    this.model.addObjective("give-testimony", this.tr("give-testimony"));
  }

  getDescription() {
    return this.model.tr("description") + "<br><br>" + this.model.tr("description-end");
  }

  onItemPicked(item) {
    if (item.itemType === testimony)
      this.model.completeObjective("find-testimony");
  }

  completeObjective(name) {
    if (name === "give-testimony") {
      this.model.hidden = false;
      this.model.completed = true;
    }
  }
}
