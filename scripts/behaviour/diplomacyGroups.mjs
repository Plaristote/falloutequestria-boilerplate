export const DiplomacyGroups = [
  { when: "cristal-den", hostileTo: ["potioks", "cristal-den-guard", "bibins-band", "cristal-den-slavers", "cristal-den-slaves", "cristal-den-brothel"] },
  { when: "potioks",     hostileTo: ["hillburrow-potioks"] },
  { when: "hillburrow",  hostileTo: ["hillburrow-potioks"] }
];

export function applyDiplomacyGroups(factions, hostility, groups = DiplomacyGroups) {
  if (!hostility || factions.indexOf("player") < 0)
    return ;
  groups.filter(group => factions.indexOf(group.when) >= 0)
        .forEach(group => group.hostileTo.forEach(faction => game.diplomacy.setAsEnemy(true, "player", faction)));
}

export function heatSources(faction, groups = DiplomacyGroups) {
  const sources = new Set();
  const pending = [faction];

  while (pending.length > 0) {
    const current = pending.pop();

    groups.filter(group => group.hostileTo.indexOf(current) >= 0 && group.when !== faction && !sources.has(group.when))
          .forEach(group => { sources.add(group.when); pending.push(group.when); });
  }
  return [...sources];
}
