export const HarmlessKillLimit = 5;
export const HarmlessRaces = ["earth-pony", "unicorn", "pegasus", "griffon"];

export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.steal >= 50
    && HarmlessRaces.reduce((kills, race) => kills + characterSheet.getKillCount(race), 0) < HarmlessKillLimit;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.steal += 20;
  else
    characterSheet.steal -= 20;
}
