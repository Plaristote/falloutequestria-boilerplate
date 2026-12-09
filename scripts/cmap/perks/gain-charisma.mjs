export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.charisma < 10;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.charisma += 1;
  else
    characterSheet.charisma -= 1;
}
