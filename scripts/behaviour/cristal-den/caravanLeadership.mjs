const laurieSheet = "cristal-den/caravan-leader";
const fargoSheet = "cristal-den/brian-fargo";
const replacementSheet = "cristal-den/caravan-leader-alt";
const replacementDelay = 2 * 24 * 60 * 60; // seconds of game time

export const caravanMasterName = "caravan-master";

export function isLaurieDead() {
  if (game.hasVariable("laurieDead"))
    return true;
  const laurie = game.getCharacter(laurieSheet);
  return !laurie || !laurie.isAlive();
}

export function isFargoDead() {
  return game.hasVariable("brianFargoDead");
}

export function onCaravanLeaderDied() {
  game.setVariable("caravanLeaderDiedAt", game.timeManager.getTimestamp());
}

export function onLaurieDied() {
  const thornhoofCaravan = game.quests.getQuest("thornhoof/caravan")?.script;

  game.setVariable("laurieDead", 1);
  onCaravanLeaderDied();
  if (thornhoofCaravan?.caravanInProgress)
    setFargoGrudge("pending");
  thornhoofCaravan?.refreshCaravanLeaderObjective();
}

export function getFargoGrudge() {
  return game.getVariable("fargoLaurieGrudge", null);
}

export function setFargoGrudge(value) {
  game.setVariable("fargoLaurieGrudge", value);
}

function isLivingCaravanMaster(object) {
  return object.objectName.indexOf(caravanMasterName) == 0 && object.isAlive();
}

function createCaravanLeader(count) {
  const character = level.factory().generateCharacter(`${caravanMasterName}#${count}`, replacementSheet);

  character.setScript(replacementSheet);
  return character;
}

export function replaceDeadCaravanLeader() {
  if (isLaurieDead() && !isFargoDead() && level.find(isLivingCaravanMaster).length == 0) {
    const diedAt = game.getVariable("caravanLeaderDiedAt", null);

    if (diedAt === null) // maybe not necessary, might happen if onCaravanLeaderDied failed somehow
      return onCaravanLeaderDied();
    if (game.timeManager.getTimestamp() - diedAt >= replacementDelay) {
      const count = game.getVariable("caravanMasterCount", 0) + 1;
      const character = createCaravanLeader(count);

      level.setCharacterPosition(character, 17, 26, 0);
      game.setVariable("caravanMasterCount", count);
      game.unsetVariable("caravanLeaderDiedAt");
    }
  }
}
