import {getValueFromRange} from "../../behaviour/random.mjs";
import {dealDamage} from "../../behaviour/damage.mjs";

export function getSpellPower(character) {
  return character.statistics.spellcasting + character.statistics.intelligence;
}

export function getMagicDamage(character, range, powerDivisor = 20) {
  const bonus = Math.floor(getSpellPower(character) / powerDivisor);

  return getValueFromRange(range[0], range[1], character) + bonus;
}

export function dealMagicDamage(caster, target, damage, damageType, report = {}) {
  if (typeof target.script?.mitigateDamage == "function")
    damage = target.script.mitigateDamage(damage, damageType, caster);
  dealDamage(target, damage, caster, Object.assign({
    category: "attack", outcome: "hit", actor: caster
  }, report));
  return damage;
}

export function getVisibleEnemiesInZone(user, x, y, radius) {
  return user.fieldOfView.getEnemies().filter(enemy => {
    return user.hasLineOfSight(enemy) && enemy.getDistance(x, y) <= radius;
  });
}

export function criticalFailureSelfDamage(character, damage, damageType) {
  const backlash = Math.floor(damage / 2);

  const report = { outcome: "critical-failure", actor: character };

  if (backlash > 0) {
    dealMagicDamage(character, character, backlash, damageType, Object.assign({
      category: "damage", key: "log.spell-backlash"
    }, report));
  } else {
    game.log(Object.assign({
      category: "spell",
      key:      "messages.spellcast-critical-failure",
      params:   { character: character.displayName }
    }, report));
    character.addBuff("magic-exhaustion");
  }
}
