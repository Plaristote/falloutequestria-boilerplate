// How the battle of Thornhoof ends for the town, from the state of the game when the credits roll.
//
//   Herd undefeated                        : Thornhoof is sacked, and its people sold into slavery
//   Herd beaten, battery with the council  : the republic thrives
//   Herd beaten, battery with the Rangers  : the republic loses the people's trust
//   Herd beaten                            : the refugees go back to Basalburg. Some stay if Thornhoof treated them well,
//                                            else Basalburg stops selling its gems at a fair price
//
// When Rathian or Sombra rule through Sentinel, the victory is short lived: the republic is replaced by the empire's bureaucracy.
//
// When Stormhide holds Sentinel, the Crystal Empire slides tell how Thornhoof bowed.
import * as Herd from "../quests/thornhoof/herdState.mjs";
import {batteryGivenToRangers} from "../behaviour/thornhoof/rangerSupport.mjs";
import {hasGoodReputation} from "./federationState.mjs";
import {slide, tellsThornhoofStory, getEmpire} from "./thornhoofState.mjs";

function getSackSlides() {
  if (Herd.isBattleStarted())
    return [slide("Thornhoof marched out to meet the Golden Herd, and the town's best did not come back. When the walls gave way, those who survived were marched out in chains, and the forges worked for new masters.", 11000)];
  return [slide("No help came to Thornhoof. When the walls gave way, those who survived were marched out in chains, and the forges worked for new masters.", 9000)];
}

function getThrivingSlides() {
  return [
    slide("The Golden Herd broke against the walls of Thornhoof, and the battery stayed in the hooves of the Council. Caravans came, then settlers, then bankers. Within a generation, Thornhoof was the largest city of the Crystal Wasteland.", 12000),
    slide("Its republic guaranteed every citizen the protection of the law, and order followed. A few families grew rich enough to buy the Council seats one by one, but the markets were full and the gates open, and nopony cared enough to object.", 12000)
  ];
}

function getStrugglingSlides() {
  return [
    slide("The Golden Herd broke against the walls of Thornhoof, but the siege had emptied its granaries and burned its workshops. The battery had gone to the Steel Rangers, and the republic that traded it away never won back the trust of its people.", 12000),
    slide("Thornhoof rebuilt, one lean winter after another, and blamed the Council for every one of them.", 7000)
  ];
}

function getEmpireSlides(empire) {
  const rangers = batteryGivenToRangers();
  const victory = rangers
    ? "The Golden Herd broke against the walls of Thornhoof, but the siege had emptied its granaries and burned its workshops, and the battery had gone to the Steel Rangers. The republic had won the battle, and nothing else."
    : "The Golden Herd broke against the walls of Thornhoof, and the battery stayed in the hooves of the Council. For a few weeks, the republic believed that it had won.";
  const takeover = empire == "rathian"
    ? "The victory was short lived. Sentinel's machines reached the gates before the walls were mended. The Council was dissolved without a vote, and the laws, courts and markets of the republic were handed to the clerks of the New Crystal Empire."
    : "The victory was short lived. Sentinel's machines reached the gates before the walls were mended. The Council was dissolved without a vote, and the laws, courts and markets of the republic were handed to the governors of your Crystal Empire.";

  return [slide(victory, 11000), slide(takeover, 12000)];
}

// Basalburg rebuilds, and the empire counts it among its own
function getRefugeeEmpireSlide(empire) {
  const bond = hasGoodReputation("thornhoof-refugees")
    ? "The bond with Thornhoof survived the change of masters, as a road between two provinces."
    : "The quarrel with Thornhoof over gems survived the change of masters too, and became a file for clerks who cared for neither town.";
  const who = empire == "rathian" ? "the New Crystal Empire" : "your Crystal Empire";

  return slide(`Basalburg was rebuilt all the same, but not as a free town. It was entered in the ledgers of ${who} before its last roof was on, and its ponies, its gems and its mines became the empire's. ${bond}`, 12000);
}

// Only the player who met the refugees knows what became of them
function knowsRefugees() {
  return game.quests.hasQuest("thornhoof/refugeesFight") || game.quests.hasQuest("thornhoof/refugeesCrystals");
}

function getRefugeeSlides() {
  if (!knowsRefugees())
    return [];
  if (hasGoodReputation("thornhoof-refugees")) {
    return [
      slide("With the Golden Herd gone, the refugees went home to Basalburg and rebuilt it, stone by stone. Not all of them left. Many stayed in Thornhoof, a family at a time, and the town where they had been strangers became theirs too.", 12000),
      slide("Bonds tied between the two towns, and they never loosened. Basalburg's gems fed the forges and crystal engines of Thornhoof, and Thornhoof's technology and magic kept Basalburg's mines running. Each stood behind the other.", 12000)
    ];
  }
  return [
    slide("With the Golden Herd gone, the refugees went home to Basalburg, and not a single one stayed behind. Thornhoof had opened its walls in the hour of need, and had never let them forget the price.", 11000),
    slide("Basalburg remembered. Its gems, on which Thornhoof's machines and spells depended, were sold elsewhere, or at a price Thornhoof could barely pay. The forges slowed, the crystal engines went cold, and the prosperity of the town suffered for it.", 12000)
  ];
}

export default function getThornhoofSlides() {
  if (!tellsThornhoofStory())
    return [];
  if (Herd.isHerdUndefeated())
    return getSackSlides();
  const empire = getEmpire();
  const refugees = getRefugeeSlides();

  return [
    ...(empire ? getEmpireSlides(empire) : batteryGivenToRangers() ? getStrugglingSlides() : getThrivingSlides()),
    ...refugees,
    ...(empire && refugees.length > 0 ? [getRefugeeEmpireSlide(empire)] : [])
  ];
}
