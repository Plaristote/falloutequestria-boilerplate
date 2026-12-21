// What became of the ponies of Basalburg held in the Golden Herd's slave pens at Cinderjaw.
// Game variables: basalburgCaptivesFreed, basalburgCaptivesLost (set when the pens are resolved during the battle).
//
//   Herd undefeated, some were freed   : they were chained again when Thornhoof fell
//   Herd undefeated, none freed        : they never came home
//   Herd retreated, none freed         : the Herd took them along
//   Herd beaten, all freed             : they came home
//   Herd beaten, some freed, some lost : the bitter-sweet homecoming
//   Herd beaten, none freed            : lost, or left behind in the empty pens
import * as Herd from "../quests/thornhoof/herdState.mjs";
import {slide, tellsThornhoofStory} from "./thornhoofState.mjs";

function knowsCaptives(freed, lost) {
  return freed + lost > 0 || game.dataEngine.hasLevelBeenVisited("golden-herd-cinderjaw");
}

export default function getThornhoofCaptiveSlides() {
  if (!tellsThornhoofStory())
    return [];
  const freed = game.getVariable("basalburgCaptivesFreed", 0);
  const lost = game.getVariable("basalburgCaptivesLost", 0);

  if (!knowsCaptives(freed, lost))
    return [];
  if (Herd.isHerdUndefeated()) {
    if (freed > 0)
      return [slide("The captives of Basalburg who had run from the slave pens reached Thornhoof just in time to see its walls fall. Free for a single night, they were chained a second time, and this time nopony came for them.", 11000)];
    return [slide("Nopony opened the slave pens of Cinderjaw. The ponies of Basalburg who had survived the fall of their town spent the rest of their short lives in the Golden Herd's chains.", 10000)];
  }
  if (freed == 0) {
    if (Herd.hasHerdRetreated())
      return [slide("When the Golden Herd marched away, it took its captives along. The families of Basalburg waited at the roadside for years, watching every caravan for a face they knew.", 11000)];
    return [slide("Of the ponies of Basalburg held in the slave pens, none came back. The families searched the ruins of the camp for a long time, and found only chains.", 10000)];
  }
  if (lost == 0)
    return [slide("The captives of Basalburg walked out of the slave pens of Cinderjaw and followed the road home, to Thornhoof first, then to the ruins of their town. Every pony taken from Basalburg lived to see it rebuilt.", 12000)];
  return [
    slide("Not every captive of Cinderjaw walked out of the slave pens. The Herd's slavers killed what they could not carry as the guards fell, and the ponies of Basalburg buried them, one at a time, on the road to Thornhoof.", 12000),
    slide("The ones who lived went home. They rebuilt Basalburg around an empty chair at every table, and never forgot who had opened the gates of the pens.", 10000)
  ];
}
