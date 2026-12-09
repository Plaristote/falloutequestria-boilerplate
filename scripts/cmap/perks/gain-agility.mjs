export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.agility < 10;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.agility += 1;
  else
    characterSheet.agility -= 1;
}
