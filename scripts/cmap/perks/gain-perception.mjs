export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.perception < 10;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.perception += 1;
  else
    characterSheet.perception -= 1;
}
