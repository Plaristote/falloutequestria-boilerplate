export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.intelligence < 10;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.intelligence += 1;
  else
    characterSheet.intelligence -= 1;
}
