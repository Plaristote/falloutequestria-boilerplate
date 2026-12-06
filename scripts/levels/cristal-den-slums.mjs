import LevelBase from "./cristal-den.mjs";
import {BibinMessengerComponent} from "./components/bibinMessenger.mjs";
import {potiokSpyQuestStarted, onEndPotiokSpyEscape, onExitPotiokSpyEscape} from "../quests/cristal-den/potioks-spy.mjs";
import {bibinFinalBattleOngoing, onExitBibinFinalBattle} from "../quests/cristal-den/bibins-final-battle.mjs";

export class CristalDenSlums extends LevelBase {
  constructor() {
    super();
    this.bibinMessenger = new BibinMessengerComponent(this);
  }

  onLoaded() {
    super.onLoaded();
    this.bibinMessenger.load();
  }

  get faction() {
    if (game.getVariable("bibinDead", 0) == 1)
      return super.faction;
    return "bibins-band";
  }

  onZoneEntered(zoneName, object) {
    console.log("CristalDenSlums onZoneEntered", zoneName, object.objectName, potiokSpyQuestStarted());
    if (zoneName == "escape-zone" && object.objectName == "potiok-spy" && potiokSpyQuestStarted())
      onEndPotiokSpyEscape(object);
  }

  onExit() {
    if (potiokSpyQuestStarted())
      onExitPotiokSpyEscape();
    if (bibinFinalBattleOngoing())
      onExitBibinFinalBattle();
  }
}
