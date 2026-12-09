export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.perks.filter(perk => perk === "lifegiver").length < 2
    && characterSheet.endurance >= 4;
}

// The sheet computes hit points from the level, so this counts every level, not only the next ones
export function modifyBaseStatistic(characterSheet, name, value) {
  return name === "maxHitPoints" ? value + 4 * characterSheet.level : value;
}
