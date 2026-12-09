export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 9
    && characterSheet.agility >= 6;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.armorClass += 5;
  else
    characterSheet.armorClass -= 5;
}
