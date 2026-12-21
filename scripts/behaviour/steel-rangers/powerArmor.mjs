// The Power Armor promised by the Elder. Game variables: rangerPowerArmorSecured, rangerPowerArmorGiven
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";
import * as Council from "./council.mjs";

export function isSecured() {
  return game.getVariable("rangerPowerArmorSecured", 0) == 1;
}

export function isGiven() {
  return game.getVariable("rangerPowerArmorGiven", 0) == 1;
}

export function secure() {
  game.setVariable("rangerPowerArmorSecured", 1);
  if (!Council.isRangerMember() && !game.quests.hasQuest("steel-rangers/join"))
    game.quests.addQuest("steel-rangers/join");
  requireQuest("steel-rangers/powerArmor", QuestFlags.NormalQuest);
}

export function give() {
  game.setVariable("rangerPowerArmorGiven", 1);
  game.player.inventory.addItemOfType("power-armor");
  requireQuest("steel-rangers/powerArmor", QuestFlags.NormalQuest).script.collect();
}

export function giveByForgedOrder() {
  const quest = game.quests.getQuest("steel-rangers/powerArmor");

  game.setVariable("rangerPowerArmorGiven", 1);
  game.player.inventory.addItemOfType("power-armor");
  if (quest && quest.inProgress)
    quest.script.collect();
}
