export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.luck < 10;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.luck += 1;
  else
    characterSheet.luck -= 1;
}
