export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.gambling >= 40;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.gambling += 20;
  else
    characterSheet.gambling -= 20;
}
