import {GuardBehaviour} from "./../guard.mjs";

export default class extends GuardBehaviour {
  constructor(model) {
    super(model);
  }

  // A guard stationed in the bar joins the drinks
  get drinksNearBar() {
    return true;
  }

  onCharacterDetected(character) {
    if (game.getVariable("unlawfullyEnteredThornhoof", 0) == 1)
      game.diplomacy.setAsEnemy(true, "thornhoof", "player");
    return super.onCharacterDetected(character);
  }
}
