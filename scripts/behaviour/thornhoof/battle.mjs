// The Battle of Thornhoof is three maps in a row, one per tribe. Game variables:
//   thornhoofBattleStage      : how many maps are cleared (0 to 3)
//   thornhoofBattleRoster     : JSON, who marches out of Thornhoof, as {"militia": n, "refugee": n, "paladin": n, "fugitives": [names]}
//   thornhoofBattleFugitives  : JSON, the hidden refugees who march with the army when it is between two maps
//
// The army is made of the same characters on every map. Its anonymous members are an NPC group kept in
// game.script.thornhoofArmy, and the hidden refugees are the real characters (Stitch, Root, Cleft).
// Whoever is alive when the player leaves a cleared map follows to the next one. Whoever dies stays where they fell,
// and nobody follows when the player walks back: the army stays on the map it was left on.
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";
import {fugitivesWhoServe} from "../../quests/thornhoof/levy.mjs";
import {equip} from "../spawn.mjs";
import {paladinInventory} from "../../equipments/steel-paladins.mjs";
import militiaInventory from "../../equipments/thornhoof-militia.mjs";

const militiaSize = 3;
const stageVar = "thornhoofBattleStage";
const rosterVar = "thornhoofBattleRoster";
const fugitivesVar = "thornhoofBattleFugitives";
const armyZone = "thornhoof-army";
const fugitiveSheet = name => `thornhoof/refugees/${name}`;
const fugitiveGear = { armor: "metal-armor", "use-1": "assault-rifle", "use-2": "combat-knife" };
const fugitiveItems = { "5.56-ammo": 40, "health-potion": 1 };

export const alliesName = "battle-allies";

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
  game.script.thornhoofArmy = null;
  game.switchToLevel(stages[0].level, stages[0].entry, () => level.script.startAssault());
}

function initRoster() {
  const levy = game.quests.getQuest("thornhoof/levy");
  const volunteers = game.getVariable("thornhoofVolunteers", 0);
  const fugitives = fugitivesWhoServe();
  const shaman = levy ? (levy.getVariable("refugees", 0) || 0) : 0;
  const counted = levy ? (levy.getVariable("fugitives", 0) || 0) : 0;

  if (levy)
    levy.script.countFugitives(); // in case the trial came after the levy started
  game.setVariable(stageVar, 0);
  game.setVariable(fugitivesVar, JSON.stringify(fugitives));
  game.setVariable(rosterVar, JSON.stringify({
    militia: militiaSize + Math.max(0, volunteers - counted - shaman),
    refugee: shaman,
    paladin: game.getVariable("thornhoofPaladins", 0),
    fugitives: fugitives
  }));
}

export function roster() {
  return JSON.parse(game.getVariable(rosterVar, JSON.stringify({ militia: militiaSize, refugee: 0, paladin: 0, fugitives: [] })));
}

// --- the army
export function army() {
  return game.script.thornhoofArmy || null;
}

function isFugitive(character) {
  return ["stitch", "root", "cleft"].some(name => fugitiveSheet(name) == character.characterSheet);
}

export function isAlly(object) {
  return object.type == "Character" && (object.objectName.indexOf(alliesName) == 0 || isFugitive(object));
}

export function findAllies() {
  return level.find(isAlly);
}

function createArmy() {
  const members = [];
  const add = (count, sheet, inventory) => {
    for (let i = 0 ; i < count ; ++i)
      members.push({ "sheet": sheet, "script": "thornhoof/battle-ally.mjs", "inventory": inventory() });
  };
  const wanted = roster();

  add(wanted.militia, "thornhoof/milita", militiaInventory);
  // The refugees of Basalburg who answered the shaman fight in their own clothes
  for (let i = 0 ; i < (wanted.refugee || 0) ; ++i)
    members.push({ "sheet": `thornhoof/refugees/refugee#${(i % 3) + 1}`, "script": "thornhoof/battle-ally.mjs", "inventory": militiaInventory() });
  add(wanted.paladin, "steel-rangers/paladin", paladinInventory);
  return members.length > 0 ? game.createNpcGroup({ name: alliesName, members: members, faction: "player" }) : null;
}

// The hidden refugees fight as themselves, with the militia's gear. Whoever fell on a previous map is not loaded again.
function loadFugitives(equipThem) {
  const names = JSON.parse(game.getVariable(fugitivesVar, "[]"));

  game.setVariable(fugitivesVar, "[]");
  names.forEach(name => {
    const character = game.getCharacter(fugitiveSheet(name));

    if (!character || !character.isAlive())
      return ;
    game.uniqueCharacterStorage.loadCharacterToZone(fugitiveSheet(name), level.getTileZone(armyZone));
    character.setScript("thornhoof/battle-ally.mjs");
    character.script.initialize();
    character.statistics.faction = "player";
    if (equipThem)
      equip(character, fugitiveGear, fugitiveItems);
  });
}

// Called when the assault starts on a map: the army that cleared the previous map arrives, or the militia sets out on the first one
export function deployArmy(isFirstMap) {
  let group = army();

  if (!group && isFirstMap)
    game.script.thornhoofArmy = group = createArmy();
  if (group && group.list.length > 0)
    level.insertPartyIntoZone(group, armyZone);
  loadFugitives(isFirstMap);
  console.log(`[battle] army deployed on ${level.name}: ${findAllies().length} allies`);
}

// Called when the player leaves a map
export function onLevelExit(stageIndex) {
  if (isBattleRunning() && isStageCleared(stageIndex) && stageIndex < stages.length - 1)
    exportArmy();
  else if (!isBattleRunning() && stageIndex == stages.length - 1 && game.quests.getQuest("thornhoof/battle")?.completed)
    releaseFugitives();
}

// The survivors follow the player to the next map. The dead stay here.
function exportArmy() {
  const group = army();
  const fugitives = findAllies().filter(ally => isFugitive(ally) && ally.isAlive());

  if (group) {
    group.list.filter(member => !member.isAlive()).forEach(member => group.removeCharacter(member));
    group.extractFromLevel(level);
  }
  fugitives.forEach(fugitive => game.uniqueCharacterStorage.detachCharacter(fugitive));
  game.setVariable(fugitivesVar, JSON.stringify(fugitives.map(fugitive => fugitive.characterSheet.split("/").pop())));
  console.log(`[battle] army leaves ${level.name}: ${group ? group.list.length : 0} militia, ${fugitives.length} refugees`);
}

// Once the Herd is broken, the hidden refugees who survived go home to Thornhoof. Those who fell are gone for good.
function releaseFugitives() {
  findAllies().filter(ally => isFugitive(ally) && ally.isAlive()).forEach(fugitive => {
    fugitive.actionQueue.reset();
    fugitive.tasks.removeTask("onSeekAndDestroyIdle");
    fugitive.unsetVariable("seekAndDestroy");
    fugitive.setScript(`${fugitive.characterSheet}.mjs`);
    fugitive.statistics.faction = "thornhoof-hidden-refugees";
    game.uniqueCharacterStorage.detachCharacter(fugitive);
  });
}
