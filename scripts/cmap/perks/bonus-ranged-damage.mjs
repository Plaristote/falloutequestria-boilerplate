export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.perks.filter(perk => perk === "bonus-ranged-damage").length < 2
    && characterSheet.agility >= 6
    && characterSheet.luck >= 6;
}

export function modifyDamage(character, damage, weapon) {
  return weapon.isRangedWeapon() ? damage + 2 : damage;
}
