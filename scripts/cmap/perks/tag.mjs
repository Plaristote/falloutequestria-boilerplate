export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.maxProficiencies += 1;
  else
    characterSheet.maxProficiencies -= 1;
}
