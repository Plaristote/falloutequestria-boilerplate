export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 9
    && characterSheet.perception >= 6
    && characterSheet.agility >= 4
    && characterSheet.luck >= 6;
}

export function modifyCriticalDamage(character, damage) {
  return Math.ceil(damage * 1.2);
}
