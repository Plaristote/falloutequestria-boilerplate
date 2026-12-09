// See dialogs/town-guard.mjs for the effect

export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 8
    && characterSheet.charisma >= 3;
}
