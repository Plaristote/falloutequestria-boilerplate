export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 3;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.addExperience(characterSheet.xpNextLevel - characterSheet.experience);
  else
    console.log("Cannot untoggle here-and-now perk: removing experience/level is not supported");
}
