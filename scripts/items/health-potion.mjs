import {Consumable} from "./consumable.mjs";
import {getValueFromRange} from "../behaviour/random.mjs";

class HealthPotion extends Consumable {
  constructor(model) {
    super(model);
    this.minHeal = 12;
    this.maxHeal = 27;
  }

  consumedBy(target) {
    const stats   = target.statistics;
    const maxHeal = stats.maxHitPoints - stats.hitPoints;
    var   healed  = getValueFromRange(this.minHeal, this.maxHeal);

    healed = healed * this.user.statistics.medicine / 100;
    healed = Math.min(Math.max(healed, this.minHeal), maxHeal);
    healed = Math.floor(healed);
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

export function create(model) {
  return new HealthPotion(model);
}
