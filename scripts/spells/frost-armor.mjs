import {spellCast, spellSuccessRate, isLivingCharacter, refuseTarget} from "./base.mjs";

const difficulty = 2;
const buffName = "frost-armor";

export const targetMode = 1;

export const actionPointCost = 3;

export function getUseSuccessRate(user, target) {
  if (!isLivingCharacter(target) || target.getBuff(buffName))
    return 0;
  return spellSuccessRate(difficulty, user);
}

export function use(character, target = character) {
  if (!isLivingCharacter(target) || target.getBuff(buffName))
    return refuseTarget(character);
  return spellCast(difficulty, character, triggerUse, "frost-armor");
}

export function triggerUse(character, target = character) {
  const buff = target.getBuff(buffName);
  const message = "messages." + (target == character ? "spellcast-success" : "spellcast-success-on");

  if (!buff) {
    target.addBuff(buffName);
    game.log({
      category: "spell",
      actor:    character,
      text:     i18n.t(message, {
        character: character.displayName,
        target: target.displayName,
        spell: i18n.t(`cmap.buffs.${buffName}`)
      })
    });
  }
}
