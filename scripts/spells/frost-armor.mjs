import {spellCast, spellSuccessRate} from "./base.mjs";

const difficulty = 2;
const buffName = "frost-armor";

export const targetMode = 1;

export const actionPointCost = 3;

export function getUseSuccessRate(user, target) {
  // Always applies to the caster, TODO maybe frost armor should also be able to target others ?
  return user.getBuff(buffName) ? 0 : spellSuccessRate(difficulty, user);
}

export function use(character) {
  const buff = character.getBuff(buffName);

  if (buff) {
    game.appendToConsole(i18n.t("messages.invalid-target"));
    return false;
  }
  return spellCast(difficulty, character, triggerUse.bind(null, character));
}

export function triggerUse(character) {
  const buff = character.getBuff(buffName);

  if (!buff) {
    character.addBuff(buffName);
    game.appendToConsole(i18n.t("messages.spellcast-success", {
      character: character.displayName,
      spell: i18n.t(`cmap.buffs.${buffName}`)
    }));
  }
}
