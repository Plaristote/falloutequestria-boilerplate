import {spellCast, spellSuccessRate} from "./base.mjs";

const difficulty = 4;
export const targetMode = 2;
export const actionPointCost = 2;

function isInRange(character, x, y) {
  const range = Math.floor(character.statistics.spellcasting / 12);

  return character.getDistance(x, y) <= range;
}

export function getUseSuccessRateAt(user, x, y) {
  return isInRange(user, x, y) ? spellSuccessRate(difficulty, user) : 0;
}

export function use(character, x, y) {
  if (!isInRange(character, x, y)) {
    if (character === game.player)
      game.appendToConsole(i18n.t("messages.out-of-range"));
    return false;
  }
  return spellCast(difficulty, character, triggerUse, "teleport");
}

export function triggerUse(character, x, y) {
  game.log({
    category: "spell",
    actor:    character,
    text:     i18n.t("messages.spellcast-success", {
      character: character.displayName,
      spell: i18n.t("spells.teleport")
    })
  });
  level.setCharacterPosition(character, x, y);
}
