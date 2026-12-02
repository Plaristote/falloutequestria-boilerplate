import {isLivingCharacter, refuseTarget} from "./base.mjs";

export const targetMode = 1;

export const actionPointCost = 3;

// No spellcasting check: it always works
export function getUseSuccessRate(user, target) {
  return isLivingCharacter(target) ? 100 : 0;
}

export function use(character, target) {
  return isLivingCharacter(target) || refuseTarget(character);
}

export function triggerUse(character, target) {
  target.addBuff("ko");
}
