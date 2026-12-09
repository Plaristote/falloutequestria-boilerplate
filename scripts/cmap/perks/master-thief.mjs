export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.lockpick >= 50
    && characterSheet.steal >= 50;
}

export function onToggled(characterSheet, toggled) {
  if (toggled) {
    characterSheet.lockpick += 15;
    characterSheet.steal += 15;
  } else {
    characterSheet.lockpick -= 15;
    characterSheet.steal -= 15;
  }
}
