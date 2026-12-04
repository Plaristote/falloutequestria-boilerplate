import {spellCast} from "./base.mjs";
import {getMagicDamage, criticalFailureSelfDamage} from "./helpers/magic.mjs";
import {damageRange, damageType, dealDamageTo, getBoltAnimationStep} from "./arcane-bolt.mjs";
import {getValueFromRange} from "../behaviour/random.mjs";

const difficulty = 2;
const missileCount = 3;
export const targetMode = 0;
export const actionPointCost = 5;

function missileCountBonus(character) {
  const skill = character.statistics.spellcasting;
  const tier = Math.max(0, Math.floor((skill - 100) / 10));

  return tier;
}

function pickTargets(character) {
  character.fieldOfView.detectCharacters();
  const visible = character.fieldOfView.getEnemies().filter(enemy => enemy.isAlive() && character.hasLineOfSight(enemy));
  const targets = [];
  const count   = missileCount + missileCountBonus(character);

  while (targets.length < count && visible.length > 0) {
    const index = getValueFromRange(0, visible.length) - 1;

    targets.push(visible.splice(index, 1)[0]);
  }
  return targets;
}

export function use(character) {
  const targets = pickTargets(character);

  if (targets.length === 0) {
    if (character === game.player)
      game.appendToConsole(i18n.t("messages.no-visible-enemy"));
    return false;
  }

  const result = spellCast(difficulty, character, {
    success: triggerUse.bind(null, character, targets),
    criticalFailure: criticalFailure.bind(null, character)
  }, "arcane-missile");

  if (result.success)
    result.steps.push(targets.map(target => getBoltAnimationStep(character, target)));
  return result;
}

export function triggerUse(character, targets) {
  game.log({
    category: "spell",
    actor:    character,
    text:     i18n.t("messages.spellcast-success", {
      character: character.displayName,
      spell: i18n.t("spells.arcane-missile")
    })
  });
  targets.forEach(target => dealDamageTo(character, target, "arcane-missile"));
  return true;
}

export function criticalFailure(character) {
  criticalFailureSelfDamage(character, getMagicDamage(character, damageRange), damageType);
}
