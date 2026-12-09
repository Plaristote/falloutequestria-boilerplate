export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 9
    && characterSheet.agility >= 5
    && characterSheet.luck >= 5;
}

export function modifyTrapChance(character, chance) {
  return chance * 0.5;
}
