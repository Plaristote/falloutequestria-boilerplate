// The Beryl route: what the shaman will do, who volunteers, and which spell goes into the battery.
// Game variables: thornhoofBatterySpell, thornhoofVolunteers, berylDead, resonatorBearings,
//                 shamanTaughtLullaby, shamanGaveLattice, scrollRetriesMend
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";
import {Flags as CrystalFlags} from "../../quests/thornhoof/refugeesCrystals.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";

export const volunteersNeeded = 3;

const quest = name => game.quests.getQuest(`thornhoof/${name}`);

export function isBerylAlive() {
  return game.getVariable("berylDead", 0) != 1;
}

export function scrollHasBattery() {
  const lab = quest("scrollQuest");
  const rangers = game.quests.getQuest("steel-rangers/hoarfrostQuest");

  if (!lab)
    return false;
  return lab.hasVariable("reportedDevice") || (lab.completed && !(rangers && rangers.completed));
}

export function canStartResearch() {
  return isBerylAlive() && scrollHasBattery() && !Herd.isHerdBeaten() && !Herd.isBattleStarted();
}

export function startResearch() {
  return requireQuest("thornhoof/berylResearch", QuestFlags.NormalQuest);
}

export function onBatteryGivenToScroll() {
  if (!isBerylAlive() && Herd.isSiegeActive())
    Herd.loseRangerSupport();
  else if (canStartResearch())
    startResearch();
}

export function onBerylDied() {
  game.setVariable("berylDead", 1);
  game.unsetVariable("resonatorBearings");
  ["berylResearch", "resonator", "batteryCharge"].forEach(name => {
    const entry = quest(name);
    if (entry && entry.inProgress)
      entry.failed = true;
  });
  if (scrollHasBattery() && Herd.isSiegeActive() && !Herd.isManpowerReady())
    Herd.loseRangerSupport();
}

export function batterySpell() {
  return game.getVariable("thornhoofBatterySpell", null);
}

export function volunteerCount() {
  return game.getVariable("thornhoofVolunteers", 0);
}

export function checkManpower() {
  if (batterySpell() && volunteerCount() >= volunteersNeeded)
    Herd.setManpowerReady();
}

// "friendly" if the player sided with her, "hostile" if she was robbed or bullied, "grudging" otherwise
export function shamanAttitude() {
  const crystals = quest("refugeesCrystals");

  if (!crystals)
    return "grudging";
  const flags = crystals.script.flags;
  if (flags.has(CrystalFlags.CrystalsStolen) || flags.has(CrystalFlags.ShamanIntimidated) || flags.has(CrystalFlags.ShamanRefusal))
    return "hostile";
  return flags.has(CrystalFlags.PlayerConvinced) ? "friendly" : "grudging";
}

export function isResearchWiped() {
  const lab = quest("scrollQuest");

  return !!lab && lab.isObjectiveCompleted("holodisk");
}
