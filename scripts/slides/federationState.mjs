// Who the towns answered to once Sentinel woke, and who joined the Crystal Federation when the player holds it.
// "player" builds a Federation out of the existing factions (members keep their own laws). "sombra" is the same
// player seized by the dark magic: nopony is asked. "rathian" replaces the factions with the New Crystal Empire.
import getSentinelController from "./sentinel.mjs";
import * as Herd from "../quests/thornhoof/herdState.mjs";
import {hasChosenHeir} from "../quests/cristal-den/heir-selection.mjs";
import {getBibinState} from "./cristalDenState.mjs";

// Liked or better on the Reputation tab
const goodReputation = 25;

export function hasGoodReputation(faction) {
  return game.dataEngine.getReputation(faction) >= goodReputation;
}

export function ruler() {
  return getSentinelController();
}

export function isFederation() {
  return ruler() === "player";
}

export function isTyranny() {
  return ruler() === "sombra";
}

// Only what the player went through: a town they never saw is not mentioned in the credits
export function knowsThornhoof() {
  return game.dataEngine.hasLevelBeenVisited("thornhoof-entrance") || game.quests.hasQuest("thornhoof/besiegedWalls");
}

export function knowsHillburrow() {
  return game.dataEngine.hasLevelBeenVisited("hillburrow");
}

export function knowsJunkville() {
  return game.dataEngine.hasLevelBeenVisited("junkville");
}

export function knowsRangers() {
  return isInitiate() || game.quests.hasQuest("steel-rangers/join") || game.dataEngine.getReputation("steel-rangers") != 0;
}

export function isInitiate() {
  return game.player.statistics.perks.indexOf("steel-ranger") >= 0;
}

// The Herd marched on Thornhoof and nothing stopped it before Sentinel did
export function isThornhoofDestroyed() {
  return Herd.isHerdUndefeated();
}

export function rangersJoin() {
  return isInitiate() && hasGoodReputation("steel-rangers");
}

export function thornhoofJoins() {
  return !isThornhoofDestroyed();
}

export function hillburrowJoins() {
  return hasGoodReputation("hillburrow");
}

export function junkvilleJoins() {
  return hasGoodReputation("junkville");
}

// The Potioks join if the player helped them to a successor, and nopony took the town from them
export function potioksJoin() {
  const {bibinRules, dynastyDead, successor} = getBibinState();

  return !bibinRules && !dynastyDead && hasChosenHeir() && successor !== "contested" && successor !== "none";
}
