export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 9
    && characterSheet.perception >= 7
    && characterSheet.intelligence >= 6;
}

// +2 perception for the range modifiers
export function modifyRangePerception(character, perception) {
  return perception + 2;
}
