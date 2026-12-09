export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.strength < 10;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.strength += 1;
  else
    characterSheet.strength -= 1;
}
