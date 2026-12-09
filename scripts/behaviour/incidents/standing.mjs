// Factions that share the reputation and the heat of another one, while keeping their own diplomacy
export const SharedStandings = {
};

export function standingFaction(faction, shared = SharedStandings) {
  return (faction && shared[faction]) || faction;
}
