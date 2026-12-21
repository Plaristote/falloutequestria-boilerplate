import GuardBehaviour from "./guard.mjs";
import {isSiegeActive} from "../../quests/thornhoof/herdState.mjs";

export default class extends GuardBehaviour {
  constructor(model) {
    super(model);
  }

  get metPlayer() {
    return this.model.getVariable("met", 0) == 1;
  }

  set metPlayer(value) {
    this.model.setVariable("met", value ? 1 : 0);
  }

  get dialog() {
    if (!this.metPlayer)
      return "thornhoof/entry-guard";
    if (game.getVariable("silvertideDead", 0) == 1 && isSiegeActive())
      return "thornhoof/silvertide";
    return null;
  }

  // Tells Silvertide's dialog that her lieutenant is the one speaking
  get isSiegeLieutenant() {
    return true;
  }

  get speakOnDetection() {
    return !this.metPlayer;
  }
}
