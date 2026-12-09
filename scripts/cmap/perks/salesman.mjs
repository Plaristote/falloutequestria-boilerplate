export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.barter >= 50;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.barter += 20;
  else
    characterSheet.barter -= 20;
}
