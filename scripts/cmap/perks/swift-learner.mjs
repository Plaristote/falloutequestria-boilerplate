function ranks(characterSheet) {
  return characterSheet.perks.filter(perk => perk === "swift-learner").length
}

export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 3
    && ranks(characterSheet) < 3
    && characterSheet.intelligence >= 4;
}

export function modifyExperience(characterSheet, experience) {
  return experience * (1 + 0.05 * ranks(characterSheet));
}
