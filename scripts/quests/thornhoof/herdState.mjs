// Single source of truth for the Golden Herd plot. Other scripts read and write it through these functions.
// Game variables:
//   herdCampLocated, thornhoofManpowerReady : the two blocks on the assault
//   thornhoofRangerSupportLost              : no Rangers are coming, the assault goes ahead without them
//   thornhoofBattleStarted, stormhideDead
//   goldenHerdDestroyedAtThornhoof          : the Herd is no longer a threat (also set when it retreats)
//   goldenHerdRetreated                     : it left after a parley instead of being destroyed
//   highcrestDead, cinderjawDead            : the other two chiefs
//   highcrestYielded                        : Highcrest lost the honor duel and the Tall Manes withdrew
//   varkaWronged                            : the player attacked or killed Varka, which ends any honor between the tribes
//   basalburgCaptivesFreed, basalburgCaptivesLost
//   herdParleyFailed

const questName = "thornhoof/besiegedWalls";
const campLevels = ["golden-herd-highcrest", "golden-herd-cinderjaw", "golden-herd-storm"];

function flag(name) {
  return game.hasVariable(name);
}

function raise(name, raise = 1) {
  game.setVariable(name, raise);
}

export function getSiegeQuest() {
  return game.quests.getQuest(questName);
}

export function isSiegeActive() {
  const quest = getSiegeQuest();
  return !!(quest && quest.inProgress);
}

export function isCampLocated()      { return flag("herdCampLocated"); }
export function campLocationState()  { return game.getVariable("herdCampLocated", 0); }
export function isManpowerReady()    { return flag("thornhoofManpowerReady"); }
export function isRangerSupportLost() { return flag("thornhoofRangerSupportLost"); }
export function isBattleStarted()    { return flag("thornhoofBattleStarted"); }
export function isHerdBeaten()       { return flag("goldenHerdDestroyedAtThornhoof"); }
export function hasHerdRetreated()   { return flag("goldenHerdRetreated"); }
export function isStormhideAlive()   { return !flag("stormhideDead"); }

// The Herd was neither defeated nor talked into leaving: it still marches on the Crystal Wasteland
export function isHerdUndefeated()   { return !isHerdBeaten() && !hasHerdRetreated(); }

// The player found the camp on their own, by going there or by tracking Rathian's signal
export function playerKnowsHerdCamp() {
  const rathianQuest = game.quests.getQuest("stable-103/rathian");

  return campLevels.some(name => game.dataEngine.hasLevelBeenVisited(name))
      || !!(rathianQuest && rathianQuest.hasVariable("foundSignal"));
}

export function isChiefDead(name)    { return flag(`${name}Dead`); }
export function hasHighcrestYielded() { return flag("highcrestYielded"); }
export function isVarkaWronged()     { return flag("varkaWronged"); }
export function hasParleyFailed()    { return flag("herdParleyFailed"); }

// The Bibin questline ended with the Herd as friends, and nobody has drawn a weapon since
export function isHerdFriendly() {
  const last = game.quests.getQuest("cristal-den/bibins-rescue-herd");

  return !!(last && last.completed && !last.failed) && !game.diplomacy.areEnemies("golden-herd", "player");
}

// The parley is open once Thornhoof can hurt the Herd, and while nobody has started the battle
export function canParley() {
  return isSiegeActive() && isHerdFriendly() && isManpowerReady() && !isBattleStarted()
      && !isHerdBeaten() && !hasParleyFailed();
}

export function canStartBattle() {
  return isSiegeActive() && !isBattleStarted() && !isHerdBeaten()
      && isCampLocated() && (isManpowerReady() || isRangerSupportLost());
}

function ensureObjective(quest, name) {
  if (!quest.hasObjective(name))
    quest.addObjective(name, quest.script.tr(name));
}

function crossOff(quest, name, success) {
  if (quest.isObjectiveCompleted(name) || quest.isObjectiveFailed(name))
    return ;
  if (success)
    quest.completeObjective(name);
  else
    quest.failObjective(name);
}

// Brings the quest log in line with the variables. Safe to call at any time.
export function syncSiegeObjectives() {
  const quest = getSiegeQuest();

  if (!quest || !quest.inProgress)
    return ;
  ensureObjective(quest, "locate-herd");
  ensureObjective(quest, "gather-forces");
  if (isCampLocated())
    crossOff(quest, "locate-herd", true);
  if (isManpowerReady())
    crossOff(quest, "gather-forces", true);
  else if (isRangerSupportLost())
    crossOff(quest, "gather-forces", false);
  if (isBattleStarted())
    ensureObjective(quest, "battle");
}

export function locateCamp(reason) {
  if (!flag("herdCampLocated"))
    raise("herdCampLocated", reason);
  syncSiegeObjectives();
  const resonator = game.quests.getQuest("thornhoof/resonator");
  if (resonator && resonator.inProgress)
    resonator.script.skip();
}

export function setManpowerReady() {
  raise("thornhoofManpowerReady");
  syncSiegeObjectives();
}

export function loseRangerSupport() {
  raise("thornhoofRangerSupportLost");
  syncSiegeObjectives();
}

export function startBattle() {
  raise("thornhoofBattleStarted");
  syncSiegeObjectives();
}

export function killStormhide() {
  raise("stormhideDead");
}

export function killChief(name) {
  raise(`${name}Dead`);
}

export function yieldHighcrest() {
  raise("highcrestYielded");
}

export function wrongVarka() {
  raise("varkaWronged");
}

export function addCaptivesFreed(count) {
  game.setVariable("basalburgCaptivesFreed", game.getVariable("basalburgCaptivesFreed", 0) + count);
}

export function addCaptivesLost(count) {
  game.setVariable("basalburgCaptivesLost", game.getVariable("basalburgCaptivesLost", 0) + count);
}

export function failParley() {
  raise("herdParleyFailed");
}

export function endHerdThreat({retreated = false} = {}) {
  const quest = getSiegeQuest();

  syncSiegeObjectives();
  raise("goldenHerdDestroyedAtThornhoof");
  if (retreated)
    raise("goldenHerdRetreated");
  if (quest && quest.inProgress) {
    if (quest.hasObjective("battle"))
      crossOff(quest, "battle", true);
    quest.completed = true;
  }
}
