export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 24
    && characterSheet.strength >= 8
    && characterSheet.agility >= 8
    && characterSheet.unarmed >= 80;
}

// Every unarmed or melee attack that lands is a critical hit
export function shouldHitBeCritical(character, weapon) {
  return !weapon.isRangedWeapon();
}
