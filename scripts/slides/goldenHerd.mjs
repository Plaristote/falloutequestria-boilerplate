import * as Herd from "../quests/thornhoof/herdState.mjs";
import {getHerdOutcome} from "./herdOutcome.mjs";
import {knowsThornhoof} from "./federationState.mjs";

const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Golden Herd art

function slide(subtitle, duration) {
  return { image, subtitle, duration };
}

function getThornhoofFallSlides() {
  if (!knowsThornhoof())
    return [];
  if (Herd.isBattleStarted())
    return [slide("Thornhoof marched out to meet the Golden Herd, and the town's best did not come back. When the walls gave way, those who survived were marched out in chains, and the forges worked for new masters.", 11000)];
  return [slide("No help came to Thornhoof. When the walls gave way, those who survived were marched out in chains, and the forges worked for new masters.", 9000)];
}

export default function getGoldenHerdSlides() {
  switch (getHerdOutcome()) {
  case "stormhide-sentinel":
    return [
      slide("Rathian's secrets did not stay his for long. With Sentinel answering to Stormhide, he had no need to besiege anypony. His empire grew under an eye that never closed.", 10000),
      slide("Thornhoof, Junkville, Hillburrow and Crystal Den bowed one after the other, and nopony in the wasteland could challenge the Crystal Empire reborn. Its roads were safe, its granaries full, and its chains were never empty.", 12000)
    ];
  case "crushed":
    return [...getThornhoofFallSlides(), slide("Before the Golden Herd could march on another town, Sentinel marched on it. Its warriors met the old machines on the open plain, and the battle was over before the dust had settled. Stormhide's dream of an empire ended there.", 11000)];
  case "peace":
    return [slide("With the Golden Herd gone, the roads opened again. No crown replaced it. The towns of the Crystal Wasteland quarreled, traded and mended, each on its own terms.", 9000)];
  case "conquest-peaceful":
    return [
      ...getThornhoofFallSlides(),
      slide("Stormhide stopped running toward the horizon. Junkville and Hillburrow bent the knee, and Bibin opened the gates of Crystal Den. The new Crystal Empire thrived, and its chains were never empty.", 11000)
    ];
  case "conquest-force":
    return [
      ...getThornhoofFallSlides(),
      slide("Junkville and Hillburrow, with no walls to hide behind, bent the knee. Crystal Den did not open its gates. It was taken street by street, and Stormhide built his capital over ponies who need not have died. The new Crystal Empire thrived, on slave labor.", 13000)
    ];
  case "sack":
    return [
      ...getThornhoofFallSlides(),
      slide("Without Stormhide, nopony in the Herd wanted a roof. They took what they could carry from Junkville, Hillburrow and Crystal Den and burned the rest. The ponies remembered. In time, they rebuilt.", 11000)
    ];
  }
  return [];
}
