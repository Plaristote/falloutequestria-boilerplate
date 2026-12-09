export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 9
    && characterSheet.charisma >= 7
    && characterSheet.barter >= 60;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.barter += 25;
  else
    characterSheet.barter -= 25;
}
