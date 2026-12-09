export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 15
    && characterSheet.perception >= 6
    && characterSheet.intelligence >= 6
    && characterSheet.agility >= 7;
}

export function modifyActionPointCost(character, cost, weapon) {
  return weapon.isRangedWeapon() ? cost - 1 : cost;
}
