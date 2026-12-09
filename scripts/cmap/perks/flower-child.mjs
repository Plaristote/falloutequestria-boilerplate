export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 3
    && characterSheet.endurance >= 5;
}

export function modifyAddictionChance(character, chance) {
  return chance * 0.5;
}

export function modifyWithdrawalDuration(character, duration) {
  return duration * 0.5;
}
