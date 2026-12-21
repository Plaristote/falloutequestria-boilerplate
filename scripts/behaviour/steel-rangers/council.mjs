// The audience with Elder Ironquill: who may be in the bunker, weapons at the door, and what a fight costs.
// Game variables: rangerCouncilVisit, rangerConfiscatedWeapons, rangerElderDead
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";

const faction = "steel-rangers";
const visitVar = "rangerCouncilVisit";
const confiscatedVar = "rangerConfiscatedWeapons";
const banishedVar = "rangerBanished";
const banishmentReputation = -100;

export const elderPost = { x: 34, y: 37, z: 3 };

export function isRangerMember() {
  if (isBanished())
    return false;
  const join = game.quests.getQuest("steel-rangers/join");

  return game.player.statistics.perks.indexOf("steel-ranger") >= 0 || !!(join && join.completed && !join.failed);
}

export function isBanished() {
  return game.getVariable(banishedVar, 0) == 1;
}

export function areRangersHostile() {
  return game.diplomacy.areEnemies("player", faction);
}

export function isElderAlive() {
  return game.getVariable("rangerElderDead", 0) != 1;
}

export function isVisiting() {
  return game.getVariable(visitVar, 0) == 1;
}

export function partyMembers() {
  return Array.from(game.playerParty.list);
}

// Hoarfrost has had the battery and Thornhoof still needs its Paladins
export function canSeeElder() {
  const battery = game.quests.getQuest("steel-rangers/hoarfrostQuest");
  const audience = game.quests.getQuest("steel-rangers/reinforcements");

  if (!isElderAlive() || areRangersHostile() || isBanished())
    return false;
  if (audience)
    return audience.inProgress;
  return !!(battery && battery.completed && !battery.failed) && isReinforcementUseful();
}

export function isReinforcementUseful() {
  return !Herd.isHerdBeaten() && !Herd.isBattleStarted() && !Herd.isRangerSupportLost();
}

export function requireAudienceQuest() {
  return requireQuest("steel-rangers/reinforcements", QuestFlags.NormalQuest);
}

// Called from the entrance, where Cabbit takes the weapons before leading the way
export function summonToCouncil() {
  if (!isRangerMember())
    confiscateWeapons();
  game.setVariable(visitVar, 1);
  game.switchToLevel("steel-ranger-bunker", "elevator-exit", () => level.script.receiveGuest());
}

function weaponsChest() {
  return level.findObject("weapons-chest");
}

export function confiscateWeapons() {
  const chest = weaponsChest();
  const records = JSON.parse(game.getVariable(confiscatedVar, "[]"));

  if (!chest) {
    console.log("council.confiscateWeapons: no weapons-chest in", level.name);
    return ;
  }
  partyMembers().forEach(member => {
    ["use-1", "use-2"].forEach(slot => {
      if (member.inventory.getEquippedItem(slot)?.category == "weapon")
        member.inventory.unequipItem(slot);
    });
    member.inventory.find(item => item.category == "weapon").forEach(item => {
      records.push({ owner: member.objectName, type: item.itemType, quantity: item.quantity || 1 });
      member.inventory.removeItem(item);
      chest.inventory.addItem(item);
    });
  });
  game.setVariable(confiscatedVar, JSON.stringify(records));
}

export function returnWeapons() {
  const chest = weaponsChest();

  if (!chest)
    return ;
  JSON.parse(game.getVariable(confiscatedVar, "[]")).forEach(({owner, type, quantity}) => {
    const member = partyMembers().find(entry => entry.objectName == owner) || game.player;
    let left = quantity;

    while (left > 0) {
      const item = chest.inventory.getItemOfType(type);

      if (!item)
        break ;
      if (item.quantity > left) {
        chest.inventory.removeItemOfType(type, left);
        member.inventory.addItemOfType(type, left);
        left = 0;
      } else {
        left -= item.quantity || 1;
        chest.inventory.removeItem(item);
        member.inventory.addItem(item);
      }
    }
  });
  game.unsetVariable(confiscatedVar);
}

export function escortOut() {
  game.unsetVariable(visitVar);
  game.switchToLevel("steel-ranger-entrance", "elevator-exit", returnWeapons);
}

// Safe to call repeatedly. A column which already left Hoarfrost's gate is not called back.
export function cancelReinforcements() {
  const audience = game.quests.getQuest("steel-rangers/reinforcements");
  const column = game.quests.getQuest("thornhoof/rangerColumn");

  if (audience && audience.inProgress)
    audience.script.refuse("attacked");
  else if (column && column.inProgress && !column.script.departed)
    column.script.cancel();
}

// The player was caught lying to the Rangers (a forged order, a false pretense): they lose their membership and are
// sent back outside, and Cabbit does not let them in again. Not a war: the Rangers simply want nothing to do with them.
export function banish() {
  if (isBanished())
    return ;
  game.setVariable(banishedVar, 1);
  game.unsetVariable(visitVar);
  game.player.statistics.togglePerk("steel-ranger", false);
  game.dataEngine.addReputation(faction, banishmentReputation);
  cancelReinforcements();
  game.switchToLevel("steel-ranger-entrance", "elevator-exit", () => {
    level.script.lockBunkerDoor?.();
    level.script.announceBanishment?.();
  });
}

export function turnRangersHostile() {
  game.diplomacy.setAsEnemy(true, faction, "player");
  game.unsetVariable(visitVar);
  cancelReinforcements();

  const join = game.quests.getQuest("steel-rangers/join");

  if (join && join.inProgress)
    join.failed = true;
}

export function onElderDied() {
  game.setVariable("rangerElderDead", 1);
  cancelReinforcements();
}
