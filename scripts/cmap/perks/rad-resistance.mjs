export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.perks.filter(perk => perk === "rad-resistance").length < 2
    && characterSheet.endurance >= 6
    && characterSheet.intelligence >= 4;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.radiationResistance += 15;
  else
    characterSheet.radiationResistance -= 15;
}
