export const DEFAULT_COMPANION_STRATEGY = "solo";
export const DEFAULT_COMPANION_DISTANCE = "medium";

export const COMPANION_DISTANCES = {
  close:  2,
  medium: 4,
  far:    8,
};

export function getCompanionDistance(name) {
  return COMPANION_DISTANCES[name] != undefined ? COMPANION_DISTANCES[name] : COMPANION_DISTANCES[DEFAULT_COMPANION_DISTANCE];
}
