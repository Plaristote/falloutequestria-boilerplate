export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.endurance < 10;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.endurance += 1;
  else
    characterSheet.endurance -= 1;
}
