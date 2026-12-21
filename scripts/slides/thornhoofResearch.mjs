// What becomes of Vellum Scroll's Inverted Flux research when the player does not wipe it from the laboratory mainframe.
// The logs say it all: a mending spell stored in a device never stops, and mends the body until it cannot refuse.
//
//   Herd undefeated        : the Herd carries the data off with the plunder
//   Council has the battery: Thornhoof reopens the laboratory
//   Rangers have the battery: the Rangers come for the data
// Nothing is told if the research was wiped, or if the player never took Scroll's quest.
import * as Herd from "../quests/thornhoof/herdState.mjs";
import {batteryGivenToRangers} from "../behaviour/thornhoof/rangerSupport.mjs";
import {isResearchWiped, batterySpell} from "../behaviour/thornhoof/research.mjs";
import {slide, tellsThornhoofStory, getEmpire} from "./thornhoofState.mjs";

// Scroll was told the data was gone, and believed it
function wasScrollLiedTo(quest) {
  return quest.isObjectiveCompleted("report") && !quest.hasVariable("holodiskRejected");
}

function getWarning(quest) {
  if (wasScrollLiedTo(quest))
    return "Vellum Scroll believed the data was gone, and went on believing it. Nopony had the heart to tell him.";
  if (quest.hasVariable("holodiskRejected"))
    return "Vellum Scroll had begged for the data to be erased, and had been refused. He was the only one who remembered why.";
  return "The last log of Dr. Scroll gathered dust in the laboratory mainframe.";
}

function getCouncilSlides(quest) {
  const proof = batterySpell() == "mend"
    ? "The field mend that closed the wounds of Thornhoof's militia at the Herd's camp was the proof the Council needed."
    : "The battery that carried the town through the siege was only the first of its kind.";

  return [
    slide(proof + " The laboratory under the town was reopened, and Vellum Scroll's Inverted Flux project resumed: a healing spell in every saddlebag, a hospital in every pack.", 12000),
    slide(getWarning(quest) + " A spell that never stops mends what is already whole, until the body cannot refuse. Somewhere under Thornhoof, the laboratory's doors are open again, and the ghouls were only the first to find out.", 13000)
  ];
}

function getRangerSlides(quest) {
  return [
    slide("The Steel Rangers carried the battery to their bunkers, but the data that built it stayed in the laboratory of Thornhoof. A town in debt to the Brotherhood could refuse them nothing, and the Rangers came back for it.", 12000),
    slide(getWarning(quest) + " A spell that never stops, in the hooves of an army, is no cure. It is a weapon, and the Rangers know how to build one.", 11000)
  ];
}

// The empire's inspectors find the laboratory in the first month, whoever held the battery
function getEmpireSlides(quest, empire) {
  const who = empire == "rathian" ? "The New Crystal Empire's inspectors" : "Your governors";

  return [
    slide(`${who} found the laboratory under Thornhoof in the first month. They did not ask whether it should be reopened. The Inverted Flux project was filed, funded and resumed, with Sentinel's machines to carry the cells wherever the empire needed them.`, 12000),
    slide(getWarning(quest) + " A spell that never stops mends what is already whole, until the body cannot refuse. In an empire that does not ask its subjects, nopony is left to refuse it.", 12000)
  ];
}

export default function getResearchSlides() {
  const quest = game.quests.getQuest("thornhoof/scrollQuest");

  if (!tellsThornhoofStory() || !quest || isResearchWiped())
    return [];
  if (Herd.isHerdUndefeated())
    return [slide("The Golden Herd found the laboratory under the burning town. Vellum Scroll's research was never erased, and it left Thornhoof with the plunder. Somewhere in the wasteland, a slaver learned that a spell could be stored in a cell and never stop.", 12000)];
  const empire = getEmpire();

  if (empire)
    return getEmpireSlides(quest, empire);
  return batteryGivenToRangers() ? getRangerSlides(quest) : getCouncilSlides(quest);
}
