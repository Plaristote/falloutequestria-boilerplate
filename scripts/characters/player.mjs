import {CharacterBehaviour} from "./character.mjs";
import {canRunWhileSneaking} from "./components/movement.mjs";

class Player extends CharacterBehaviour {
  constructor(model) {
    super(model);
    delete this.trashTalker;
  }

  // See Scavenger.recoverDrops
  get recoversOnce() {
    return true;
  }

  get isResting() {
    return this.model.getVariable("resting") == true;
  }

  getAvailableInteractions() {
    // TODO: restore `return super.getAvailableInteractions();` once the player has interactions
    return [];
  }

  onSneakingChanged(sneaking) {
    for (const member of game.playerParty.findAll(() => true)) {
      if (member === this.model || !member.isAlive() || member.sneaking === sneaking)
        continue ;
      member.toggleSneaking(sneaking);
      if (sneaking && !canRunWhileSneaking(member))
        member.movementMode = "walking";
    }
  }

  onTurnStart() {
  }

  onActionQueueCompleted() {
  }

  insertedIntoZone() {
    level.cameraFocusRequired(this.model);
  }

  get invulnerable() { return this.model.getVariable("godmode", 0) == 1; }
  set invulnerable(value) { this.model.setVariable("godmode", value ? 1 : 0); }

  mitigateDamage(damage, type, dealer) {
    if (dealer && this.invulnerable && damage >= this.model.statistics.hitPoints) {
      if (typeof dealer.script.onPlayerBeaten == "function") {
        dealer.script.onPlayerBeaten();
        this.model.fallUnconscious();
      } else {
        this.model.addBuff("ko");
      }
      return 0;
    }
    return super.mitigateDamage(damage, type, dealer);
  }
}

export function create(model) {
  return new Player(model);
}
