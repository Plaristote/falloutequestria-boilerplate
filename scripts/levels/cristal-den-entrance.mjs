import LevelBase from "./cristal-den.mjs";
import {replaceDeadCaravanLeader} from "../behaviour/cristal-den/caravanLeadership.mjs";

function importCaravaners() {
  const caravanLeader = game.uniqueCharacterStorage.getCharacter("cristal-den/caravan-leader");

  if (game.quests.getQuest("thornhoof/caravan")?.script?.caravanInProgress)
     return ;
  if (caravanLeader && caravanLeader.isAlive())
    game.uniqueCharacterStorage.loadCharacterToCurrentLevel("cristal-den/caravan-leader", 17, 26);
  else
    replaceDeadCaravanLeader();
}

export class CristalDenEntrance extends LevelBase {
  get isCaravanLeaderHome() {
    return true;
  }

  onLoaded() {
    super.onLoaded();
    importCaravaners();
  }
}
