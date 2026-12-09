export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.perks.filter(perk => perk === "educated").length < 3
    && characterSheet.intelligence >= 6;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.skillRate += 2;
  else
    characterSheet.skillRate -= 2;
}
