export const DiplomacyGroups = [
  { when: "cristal-den", hostileTo: ["potioks", "cristal-den-slavers", "cristal-den-slaves", "cristal-den-brothel"] },
  { when: "potioks",     hostileTo: ["hillburrow-potioks"] }
];

export function applyDiplomacyGroups(factions, hostility, groups = DiplomacyGroups) {
  if (!hostility || factions.indexOf("player") < 0)
    return ;
  groups.filter(group => factions.indexOf(group.when) >= 0)
        .forEach(group => group.hostileTo.forEach(faction => game.diplomacy.setAsEnemy(true, "player", faction)));
}
