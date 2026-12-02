import {StackableBuff} from "./helpers/stackable.mjs";

class Ko extends StackableBuff {
  initialize() {
    const target = this.model.target;
    const message = target === game.player ? "player-ko" : "ko";

    this.charges = 1;
    target.fallUnconscious();
    if (!target.hasVariable("ko-reported")) {
      game.log({
        category: "effect",
        effect:   "ko",
        target:   target,
        key:      `messages.${message}`,
        params:   { target: target.displayName }
      });
    }
    this.model.tasks.addTask("trigger", 10000, 0);
  }

  trigger() {
    this.charges--;
    if (this.charges <= 0)
      this.model.remove();
  }
  
  finalize() {
    this.model.target.wakeUp();
  }
}

export function create(model) {
  return new Ko(model);
}
