// What the Thornhoof slide files have in common.
import {getHerdOutcome} from "./herdOutcome.mjs";
import {knowsThornhoof, ruler} from "./federationState.mjs";

const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Thornhoof art

export function slide(subtitle, duration) {
  return { image, subtitle, duration };
}

// "rathian" or "sombra" when Sentinel's new empire has taken over Thornhoof's republic, null otherwise
export function getEmpire() {
  const holder = ruler();

  return holder == "rathian" || holder == "sombra" ? holder : null;
}

// Only what the player went through is told, and nothing of Thornhoof once Stormhide holds Sentinel
export function tellsThornhoofStory() {
  return knowsThornhoof() && getHerdOutcome() != "stormhide-sentinel";
}
