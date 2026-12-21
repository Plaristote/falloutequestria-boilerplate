import {volunteerCount} from "./research.mjs";
import {getDrunkCharges} from "../drunkenness.mjs";

export const RoundReputation = 25;
export const LikedThreshold = 25;
export const LevyStep = 20;
export const DrunkCharges = 2;

const variable = "thornhoofBarReputation";

export function barReputation() {
  return game.getVariable(variable, 0);
}

export function addBarReputation(points = 1) {
  game.setVariable(variable, barReputation() + points);
}

export function townReputation() {
  return game.dataEngine.getReputation("thornhoof");
}

export function liking() {
  return townReputation() + barReputation() * RoundReputation;
}

export function regularsLikePlayer() {
  return barReputation() >= 1 && liking() >= LikedThreshold;
}

export function levyLikingRequired() {
  return LikedThreshold + LevyStep * volunteerCount();
}

export function regularsAcceptLevy() {
  return barReputation() >= 1 && liking() >= levyLikingRequired();
}

export function isDrunkEnough(character) {
  return getDrunkCharges(character) >= DrunkCharges;
}
