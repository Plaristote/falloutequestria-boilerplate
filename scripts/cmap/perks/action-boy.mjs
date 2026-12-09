export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.perks.filter(perk => perk === "action-boy").length < 2
    && characterSheet.agility >= 5;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.actionPoints += 1;
  else
    characterSheet.actionPoints -= 1;
}
