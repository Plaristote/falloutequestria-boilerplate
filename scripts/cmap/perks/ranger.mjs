export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.perception >= 6;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.outdoorsman += 15;
  else
    characterSheet.outdoorsman -= 15;
}
