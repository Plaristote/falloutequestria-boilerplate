export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.perks.filter(perk => perk === "more-criticals").length < 3
    && characterSheet.luck >= 6;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.criticalChance += 5;
  else
    characterSheet.criticalChance -= 5;
}
