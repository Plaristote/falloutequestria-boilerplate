export const herdSiegeLevelName = "cristal-den-herd-siege";

export function ensureHerdSiegeLocation() {
  let location = game.worldmap.getCity(herdSiegeLevelName);

  if (!location) {
    location = game.worldmap.createCity(herdSiegeLevelName);
    location.level = herdSiegeLevelName;
    location.position.x = 1170;
    location.position.y = 1705;
    location.size = 20;
  }
  game.worldmap.revealCity(location);
  return location;
}
