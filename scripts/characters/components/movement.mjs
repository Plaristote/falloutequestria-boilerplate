// Running is noisy: only those with the silent-running perk can do it without giving up on sneaking
export function canRunWhileSneaking(model) {
  return model.statistics.perks.indexOf("silent-running") >= 0;
}

function onSneakRunning(model) {
  if (!canRunWhileSneaking(model))
    model.toggleSneaking(false);
}

export class MovementComponent {
  constructor(model) {
    this.model = model;
  }

  onMovementStart() {
    if (this.model.currentMovementMode === "running" && this.model.sneaking)
      onSneakRunning(this.model);
  }

  onMovementEnded() {
  }

  followCharacter(character, distance = 3) {
    if (typeof level !== "undefined" && !level.combat) {
      const actions = this.model.actionQueue;

      this.model.movementMode = this.model.sneaking && !canRunWhileSneaking(this.model) ? "walking" : "running";
      actions.reset();
      actions.pushReach(character, distance);
      actions.start();
    }
  }

  followPlayer(distance = 3) {
    if (typeof level !== "undefined")
      this.followCharacter(level.player, distance);
  }
}
