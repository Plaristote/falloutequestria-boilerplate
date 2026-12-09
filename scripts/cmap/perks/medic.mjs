export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.medicine >= 40;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.medicine += 10;
  else
    characterSheet.medicine -= 10;
}
