import {spellCast, spellSuccessRate, soundStep, isLivingCharacter, refuseTarget} from "./base.mjs";
import {getMagicDamage, dealMagicDamage, criticalFailureSelfDamage} from "./helpers/magic.mjs";

const difficulty = 1;
export const damageRange = [4, 9];
export const damageType = "energy";
export const targetMode = 1;
export const actionPointCost = 3;

export function use(character, target) {
  if (!isLivingCharacter(target))
    return refuseTarget(character);

  const result = spellCast(difficulty, character, {
    success: triggerUse.bind(null, character, target),
    criticalFailure: criticalFailure.bind(null, character)
  });

  if (result.success) {
    return {
      steps: [
        { type: "Animation", animation: "use", object: character },
        soundStep(character, "arcane-bolt"),
        getBoltAnimationStep(character, target)
      ]
    };
  }
  return {
    steps: [
      { type: "Animation", animation: "damaged", object: character },
      soundStep(character, "failure")
    ],
    callback: result.callback
  };
}

export function triggerUse(character, target) {
  dealDamageTo(character, target);
  return true;
}

export function criticalFailure(character) {
  criticalFailureSelfDamage(character, getMagicDamage(character, damageRange), damageType);
}

export function dealDamageTo(character, target, spell = "arcane-bolt") {
  return dealMagicDamage(character, target, getMagicDamage(character, damageRange), damageType, {
    item: i18n.t(`spells.${spell}`)
  });
}

export function getBoltAnimationStep(character, target) {
  const from = character.spritePosition;
  const to = target.spritePosition;
  const animation = `arcane-ball-${character.orientation}`;

  return {
    type: "Sprite",
    name: "effects",
    animation,
    fromX: from.x, fromY: from.y,
    toX: to.x, toY: to.y,
    speed: 300
  };
}

export function getUseSuccessRate(user, target) {
  return isLivingCharacter(target) ? spellSuccessRate(difficulty, user) : 0;
}
