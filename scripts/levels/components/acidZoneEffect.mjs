import {ZoneEffectComponent} from "./zoneEffect.mjs";
import {getValueFromRange} from "../../behaviour/random.mjs";

export class AcidZoneEffect extends ZoneEffectComponent {
  applyEffectOn(character) {
    if (character.getObjectType() == "Character") {
      const resistance = character.statistics.poisonResistance;
      let damage = getValueFromRange(10, 20);

      damage = damage * (resistance / 100);
      damage = Math.ceil(damage);
      character.actionQueue.reset();
      if (character.isAlive()) {
        const lost = character.takeMitigableDamage(damage, "poison", null);

        game.log({ category: "damage", target: character, amount: lost });
      }
      character.addBuff("irradiated");
    }
  }
}
