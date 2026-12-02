import {Consumable} from "./consumable.mjs";
import {getValueFromRange} from "../behaviour/random.mjs";

export class Food extends Consumable {
  consumedBy(target) {
    const stats   = target.statistics;
    const maxHeal = stats.maxHitPoints - stats.hitPoints;
    const healed = Math.min(maxHeal, Math.floor(getValueFromRange(2, 8)));

    stats.hitPoints += healed;
    game.log({
      category: "heal",
      actor:    this.user,
      target:   target,
      item:     this.model,
      amount:   healed
    });
  }
}
