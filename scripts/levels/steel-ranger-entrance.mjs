import {LevelBase} from "./base.mjs";
import * as Council from "../behaviour/steel-rangers/council.mjs";
import rangerColumn from "../behaviour/thornhoof/rangerColumn.mjs";
import {spawnCharacter} from "../behaviour/spawn.mjs";
import {paladinEquipment, paladinItems} from "../equipments/steel-paladins.mjs";

const sergeantName = "column-sergeant";

export default class extends LevelBase {
  onLoaded() {
    super.onLoaded();
    this.updateColumnSergeant();
    // The Elder can agree while the player is downstairs: check again on every load
    level.tasks.addUniqueTask("updateColumnSergeant", 2000, 0);
    if (Council.areRangersHostile())
      Council.cancelReinforcements();
  }

  get isColumnWaiting() {
    const quest = game.quests.getQuest("thornhoof/rangerColumn");

    return !!quest && quest.inProgress && !quest.script.departed;
  }

  updateColumnSergeant() {
    const sergeant = level.findObject(sergeantName);

    if (this.isColumnWaiting && !sergeant) {
      spawnCharacter({
        name: sergeantName, sheet: "steel-rangers/paladin", script: "steel-rangers/column-sergeant.mjs",
        position: [23, 21], equipment: paladinEquipment, items: paladinItems
      });
    } else if (!this.isColumnWaiting && sergeant && sergeant.isAlive()) {
      level.deleteObject(sergeant);
    }
  }

  departColumn() {
    const sergeant = level.findObject(sergeantName);

    if (sergeant)
      level.deleteObject(sergeant);
    level.tasks.removeTask("updateColumnSergeant");
    rangerColumn().start();
  }

  popOutCaravanFromCity() {
    if (game.quests.getQuest("thornhoof/caravan")?.script?.caravanInProgress)
      return ;
    super.popOutCaravanFromCity();
  }
}

