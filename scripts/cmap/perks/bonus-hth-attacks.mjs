export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 15
    && characterSheet.agility >= 6;
}

export function modifyActionPointCost(character, cost, weapon) {
  return weapon.isRangedWeapon() ? cost : cost - 1;
}
