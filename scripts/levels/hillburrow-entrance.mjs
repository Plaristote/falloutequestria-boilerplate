import {Hillburrow} from "./hillburrow.mjs";

export class HillburrowEntrance extends Hillburrow {
  get guards() {
    const guards = [];
    const sheriff = level.findObject("sheriff");

    level.findGroup("guards").objects.forEach(guard => guards.push(guard));
    if (!game.playerParty.containsCharacter(sheriff))
      guards.push(sheriff);
    return guards;
  }

  onExit() {
    const sheriff = level.find(object => object.characterSheet == "hillburrow/sheriff");

    if (sheriff.length > 0 && sheriff[0].tasks.hasTask("offscreenVengeance"))
      sheriff[0].script.finalizeOffscreenVengeance();
  }
}
