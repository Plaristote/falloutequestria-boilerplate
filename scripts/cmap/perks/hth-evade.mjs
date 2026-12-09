export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.unarmed >= 75;
}

function isFightingUnarmed(character) {
  for (const slot of ["use-1", "use-2"]) {
    const item = character.inventory.getEquippedItem(slot);

    if (item && !item.isVirtual && item.script?.skill && item.script.skill !== "unarmed")
      return false;
  }
  return true;
}

// If unarmed, *2 + 12% of unarmed skill
export function modifyArmorClassBonus(character, bonus, actionPoints) {
  if (!isFightingUnarmed(character))
    return bonus;
  return bonus + actionPoints + Math.floor(character.statistics.unarmed / 12);
}
