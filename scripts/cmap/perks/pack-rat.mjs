export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.carryWeight += 50;
  else
    characterSheet.carryWeight -= 50;
}
