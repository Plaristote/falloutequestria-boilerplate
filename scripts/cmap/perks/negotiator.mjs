export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.barter >= 50
    && characterSheet.speech >= 50;
}

export function onToggled(characterSheet, toggled) {
  if (toggled) {
    characterSheet.speech += 10;
    characterSheet.barter += 10;
  } else {
    characterSheet.speech -= 10;
    characterSheet.barter -= 10;
  }
}
