// What became of Silvertide, who held the walls of Thornhoof.
//
//   Herd undefeated        : she held the breach to the end
//   Dead before the end    : the militia carries on in her name
//   Herd beaten, alive     : her place in the town depends on who holds the battery (or, under Rathian or Sombra, on the empire),
//                            then on whether the player left her a friend (and the bottle she owed Laurie)
import * as Herd from "../quests/thornhoof/herdState.mjs";
import {batteryGivenToRangers} from "../behaviour/thornhoof/rangerSupport.mjs";
import {isLaurieDead} from "../behaviour/cristal-den/caravanLeadership.mjs";
import {hasGoodReputation} from "./federationState.mjs";
import {slide, tellsThornhoofStory, getEmpire} from "./thornhoofState.mjs";

function getSilvertide() {
  return game.uniqueCharacterStorage.getCharacter("thornhoof/silvertide");
}

function playerMetSilvertide() {
  const silvertide = getSilvertide();

  return !!(silvertide && silvertide.script && silvertide.script.metPlayer) || game.quests.hasQuest("thornhoof/caravan");
}

// The bottle she owed Laurie was promised in the caravan quest, so only that player heard of it
function getBottleLine() {
  if (!game.quests.hasQuest("thornhoof/caravan"))
    return "";
  if (isLaurieDead())
    return " She kept a bottle of rhum on her desk for Laurie, and never opened it.";
  return " A bottle of rhum finally crossed the wasteland to Crystal Den, for a caravaneer who had been owed it for years.";
}

function getAliveSlides() {
  const rangers = batteryGivenToRangers();
  const trusted = hasGoodReputation("thornhoof");
  const role = getEmpire()
    ? slide("Silvertide came out of the siege with scars and a reputation, and a republic to defend that no longer existed. The empire folded the militia into its garrison and offered her a commission. She accepted, saying that a soldier who could not save her town should at least stand where she could watch it.", 12000)
    : rangers
    ? slide("Silvertide came out of the siege with scars and a reputation. The Council had lost the people's trust, and the militia had kept it. She turned down the offer to rule more than once, and accepted the title of marshal, which was almost as good.", 12000)
    : slide("Silvertide came out of the siege with scars and a reputation. The Council made her marshal of the republic, and the militia she had trained became its standing army. A few corrupt politicians learned not to meet her eyes in the corridors.", 12000);

  if (!playerMetSilvertide())
    return [role];
  return [
    role,
    slide(trusted
      ? "She never forgot the outsider who brought the caravan through the Herd's lines, and the gate of Thornhoof was never closed to that pony." + getBottleLine()
      : "She remembered the outsider's name, and not fondly. In her ledger, it stood among those the gates of Thornhoof would not open to again.", 10000)
  ];
}

export default function getSilvertideSlides() {
  if (!tellsThornhoofStory() || !playerMetSilvertide())
    return [];
  if (Herd.isHerdUndefeated())
    return [slide("Silvertide held the breach until there was nopony left to hold it with. Her militia's last stand is still told by the ponies who carried it, in chains, to the slave markets of the Golden Herd.", 11000)];
  if (game.getVariable("silvertideDead", 0) == 1)
    return [slide("Silvertide did not see the end of the siege. Her ponies carried on without her, and the militia she trained still stands the night watch at the walls of Thornhoof under her name.", 10000)];
  return getAliveSlides();
}
