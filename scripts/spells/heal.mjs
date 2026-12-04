import {spellCast, spellSuccessRate, isLivingCharacter, refuseTarget} from "./base.mjs";
import {getValueFromRange} from "../behaviour/random.mjs";
import {dealDamage} from "../behaviour/damage.mjs";

const difficulty = 2;

export const targetMode = 1;

export const actionPointCost = 4;

export function use(character, target) {
  if (!isLivingCharacter(target))
    return refuseTarget(character);
  return spellCast(difficulty, character, {
    criticalSuccess: criticalSuccess.bind(null, character, target),
    criticalFailure: criticalFailure.bind(null, character),
    success: triggerUse.bind(null, character, target),
  }, "heal");
}

export function getUseSuccessRate(user, target) {
  return isLivingCharacter(target) ? spellSuccessRate(difficulty, user) : 0;
}

export function triggerUse(character, target, critical) {
  const stats = target.statistics;
  const skill = character.statistics.medicine;
  const maxHeal = stats.maxHitPoints - stats.hitPoints;
  const healed = Math.floor(Math.min(maxHeal, 5 + getValueFromRange(1, skill / 9)));
	
  stats.hitPoints += healed;
  reportHealing(character, target, healed);
}

export function criticalSuccess(character, target) {
  const healed = target.statistics.maxHitPoints - target.statistics.hitPoints;

  target.statistics.hitPoints += healed;
  reportHealing(character, target, healed, "critical-success");
}

export function criticalFailure(character) {
  var damage = character.statistics.maxHitPoints / 3;

  if (damage > character.statistics.hitPoints)
    damage = character.statistics.hitPoints - 1;
  dealDamage(character, damage, null, {
    outcome: "critical-failure",
    actor:   character,
    key:     "log.spell-backlash"
  });
}

function reportHealing(character, target, healed, outcome) {
  game.log({
    category: "heal",
    outcome:  outcome,
    actor:    character,
    target:   target,
    item:     i18n.t("spells.heal"),
    amount:   healed
  });
}
