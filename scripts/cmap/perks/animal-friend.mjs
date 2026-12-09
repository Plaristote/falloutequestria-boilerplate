export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.charisma >= 5
    && characterSheet.outdoorsman >= 60;
}

export function onLevelChanged(character) {
  if (character === game.player) {
    game.diplomacy.setAsEnemy(false, "player", "critters");
    game.diplomacy.setAsEnemy(false, "critters", "player");
  }
}
