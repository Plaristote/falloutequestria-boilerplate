import CharacterBehaviour from "./caravan-leader-alt.mjs";

export class CaravanLeader extends CharacterBehaviour {
  get deathAttribution() { return "suspected"; }

  constructor(model) {
    super(model);
  }

  startGhoulHunterExpedition() {
    game.script.ghoulHunterExpedition.startExpedition(
      game.worldmap.getCurrentCity().name
    );
  }
}
