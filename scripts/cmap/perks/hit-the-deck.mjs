export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 4
    && characterSheet.agility >= 6;
}

export function modifyExplosionDamage(character, damage) {
  return damage * 0.5;
}
