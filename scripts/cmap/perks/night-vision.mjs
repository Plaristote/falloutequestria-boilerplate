export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 3
    && characterSheet.perception >= 6;
}

// The darkness does not make the targets any harder to hit
export function modifyDarknessPenalty(character, penalty) {
  return 0;
}
