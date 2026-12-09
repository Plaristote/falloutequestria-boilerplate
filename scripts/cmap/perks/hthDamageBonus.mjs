export function isAvailableFor(characterSheet) {
  let count = characterSheet.perks.filter(name => name === "hthDamageBonus").length;

  if (characterSheet.level >= 3 && count < 3)
    return characterSheet.strength >= 6 && characterSheet.agility >= 6;
  return false;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.meleeDamage += 2;
  else
    characterSheet.meleeDamage -= 2;
}
