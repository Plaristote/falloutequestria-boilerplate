export function isAvailableFor(characterSheet) {
  const count = characterSheet.perks.filter(perk => perk == "wizard").length;

  switch (count) {
  case 0:
    return characterSheet.level >= 9 && characterSheet.spellcast >= 75;
  case 1:
    return characterSheet.level >= 13 && characterSheet.spellcast >= 95;
  }
  return false;
}

export function modifySpellExhaustion(character, castCount, exhaustion) {
  return exhaustion * 0.5;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.spellcasting += 5;
  else
    characterSheet.spellcasting -= 5;
}
