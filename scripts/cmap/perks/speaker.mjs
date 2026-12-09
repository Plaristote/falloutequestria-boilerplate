export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 9
    && characterSheet.speech >= 50;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.speech += 20;
  else
    characterSheet.speech -= 20;
}
