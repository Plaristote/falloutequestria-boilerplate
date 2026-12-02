import {CharacterBehaviour} from "../character.mjs";

function isCharacterInPonyPen(character) {
  return character.isInZone(level.getTileZone("pony-pen"))
}

export class PackMember extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.xpBaseValue = 40;
  }
  
  onObservationTriggered() {
    this.watchForIntruders();
  }

  watchForIntruders() {
    if (!level.hasVariable("player-known") && this.model.fieldOfView.isDetected(game.player)) {
      this.startDialog("junkville/guard-dog");
    }
    else if (level.getVariable("player-in-pen") === true) {
      const sendToPen = this.model.fieldOfView.isDetected(game.player)
                     && !isCharacterInPonyPen(game.player)
                     && this.model.hasLineOfSight(game.player);
      if (sendToPen)
        this.startDialog("junkville/dog-jail");
    }
  }

  playReactionSound(reaction) {
    if (reaction === "damaged")
      game.sounds.play(this.model, "critters/dog/damaged-1");
    else if (reaction === "dead")
      game.sounds.play(this.model, "critters/dog/dead");
  }

  onDied() {
    console.log("PackMember onDied");
    level.script.onDogDied(this.model);
    super.onDied();
  }
}
