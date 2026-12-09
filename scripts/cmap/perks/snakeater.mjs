export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.perks.filter(perk => perk === "snakeater").length < 2
    && characterSheet.endurance >= 3;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.poisonResistance += 25;
  else
    characterSheet.poisonResistance -= 25;
}
