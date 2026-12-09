export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && (characterSheet.repair >= 40 || characterSheet.science >= 40);
}

export function onToggled(characterSheet, toggled) {
  if (toggled) {
    characterSheet.repair += 10;
    characterSheet.science += 10;
  } else {
    characterSheet.repair -= 10;
    characterSheet.science -= 10;
  }
}
