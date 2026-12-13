// The Battle of Thornhoof is three maps in a row, one per tribe. Game variables:
//   thornhoofBattleStage   : how many maps are cleared (0 to 3)
//   thornhoofBattleRoster  : JSON, the allies who march on, as {"militia": n, "paladin": n}
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";

const militiaSize = 3;
const stageVar = "thornhoofBattleStage";
const rosterVar = "thornhoofBattleRoster";

// zones: the exits to enable once the boss is down (next), and the ones which stay shut while the battle runs (back)
export const stages = [
  { level: "golden-herd-highcrest", boss: "highcrest", entry: "from-worldmap", next: ["to-next-base"], back: ["to-worldmap"] },
  { level: "golden-herd-cinderjaw", boss: "cinderjaw", entry: "from-previous-zone", next: ["to-next-zone"], back: ["to-previous-zone"] },
  { level: "golden-herd-storm",     boss: "stormhide", entry: "entry",              next: [],                 back: ["exit"] }
];

export function stageIndexOf(levelName) {
  return stages.findIndex(stage => stage.level == levelName);
}

export function isBattleRunning() {
  const quest = game.quests.getQuest("thornhoof/battle");

  return !!quest && quest.inProgress;
}

// The map the player has to clear next
export function currentStage() {
  return game.getVariable(stageVar, 0);
}

export function isStageCleared(index) {
  return index < currentStage();
}

export function clearStage(index) {
  if (index >= currentStage())
    game.setVariable(stageVar, index + 1);
}

export function marchToBattle() {
  requireQuest("thornhoof/battle", QuestFlags.NormalQuest);
  initRoster();
  game.switchToLevel(stages[0].level, stages[0].entry, () => level.script.startAssault());
}

function initRoster() {
  game.setVariable(stageVar, 0);
  game.setVariable(rosterVar, JSON.stringify({
    militia: militiaSize + game.getVariable("thornhoofVolunteers", 0),
    paladin: game.getVariable("thornhoofPaladins", 0)
  }));
}

export function roster() {
  return JSON.parse(game.getVariable(rosterVar, JSON.stringify({ militia: militiaSize, paladin: 0 })));
}

function isPaladin(member) {
  const armor = member.inventory.getEquippedItem("armor");

  return !!armor && armor.itemType == "power-armor";
}

// Called often: whoever is alive now is who marches on to the next map
export function saveRoster(allies) {
  const living = allies.filter(ally => ally.isAlive());

  game.setVariable(rosterVar, JSON.stringify({
    paladin: living.filter(isPaladin).length,
    militia: living.filter(ally => !isPaladin(ally)).length
  }));
}
