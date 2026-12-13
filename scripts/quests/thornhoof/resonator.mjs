import {QuestHelper} from "../helpers.mjs";
import * as Herd from "./herdState.mjs";

const receiver = "resonator-receiver";
// World map cases of the ridge east of Thornhoof, on the road to Basalburg
const ridge = { fromX: 21, toX: 23, fromY: 17, toY: 20 };

export default class extends QuestHelper {
  initialize() {
    this.model.location = "thornhoof";
    this.model.addObjective("find-receiver", this.tr("find-receiver"));
    this.model.addObjective("tuning-stone", this.tr("tuning-stone"));
    if (game.player.inventory.getItemOfType(receiver))
      this.onReceiverFound();
  }

  onItemPicked(item) {
    if (item.itemType == receiver && this.model.inProgress)
      this.onReceiverFound();
  }

  onReceiverFound() {
    this.model.completeObjective("find-receiver");
    if (!this.model.hasObjective("repair-receiver"))
      this.model.addObjective("repair-receiver", this.tr("repair-receiver"));
  }

  repairReceiver() {
    this.model.completeObjective("repair-receiver");
    this.checkAssembly();
  }

  giveTuningStone() {
    this.model.completeObjective("tuning-stone");
    this.checkAssembly();
  }

  checkAssembly() {
    if (this.model.isObjectiveCompleted("repair-receiver") && this.model.isObjectiveCompleted("tuning-stone")) {
      this.model.addObjective("bearing-siege", this.tr("bearing-siege"));
      this.model.addObjective("bearing-ridge", this.tr("bearing-ridge"));
      game.setVariable("resonatorBearings", 1);
    }
  }

  get bearingsTaken() {
    return this.model.isObjectiveCompleted("bearing-siege") && this.model.isObjectiveCompleted("bearing-ridge");
  }

  // Called while the player walks the world map
  updateBearings() {
    const position = game.worldmap.currentCase;
    let found = null;

    if (!this.model.inProgress || !game.player.inventory.getItemOfType(receiver))
      return ;
    if (game.worldmap.getCurrentZones().indexOf("golden-horde-siege") >= 0)
      found = "bearing-siege";
    else if (position.x >= ridge.fromX && position.x <= ridge.toX && position.y >= ridge.fromY && position.y <= ridge.toY)
      found = "bearing-ridge";
    if (!found || this.model.isObjectiveCompleted(found))
      return ;
    this.model.completeObjective(found);
    game.appendToConsole(this.tr("bearing-taken"));
    if (this.bearingsTaken) {
      game.unsetVariable("resonatorBearings");
      this.model.addObjective("report", this.tr("report"));
    }
  }

  plotCamp() {
    this.model.completeObjective("report");
    game.player.inventory.removeItemOfType(receiver);
    this.model.completed = true;
    Herd.locateCamp();
  }

  // The camp was found some other way: the instrument isn't needed anymore
  skip() {
    this.model.setVariable("skipped", 1);
    game.unsetVariable("resonatorBearings");
    this.model.completed = true;
  }

  getDescription() {
    return "<p>" + this.tr(this.model.hasVariable("skipped") ? "desc-skipped" : "description") + "</p>";
  }

  get xpReward() {
    return this.model.hasVariable("skipped") ? 1 : 900;
  }
}
