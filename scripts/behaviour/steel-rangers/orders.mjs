// Equipment orders placed on the quartermaster's terminal. The quartermaster hands out what is ordered for
// somepony else; an order in the player's own name, or an order he cannot believe, gets them thrown out.
// Game variables: rangerOrders (JSON list), rangerScribeMet, rangerElderMet
import * as Armor from "./powerArmor.mjs";

const ordersVar = "rangerOrders";

export const recipients = {
  self:   "self",
  scribe: "scribe",
  elder:  "elder"
};

// What the terminal offers. `recipients` lists who the order can be made out to, besides the player themself.
export const catalog = {
  "electromagic-spinel": {
    recipients: [recipients.scribe],
    isAvailable: () => {
      const quest = game.quests.getQuest("capital/find-spinel");

      return !!quest && quest.inProgress && !quest.isObjectiveCompleted("find-spinel");
    }
  },
  "power-armor": {
    recipients: [recipients.elder],
    isAvailable: () => !Armor.isGiven()
  }
};

export function isMet(recipient) {
  switch (recipient) {
    case recipients.scribe: return game.getVariable("rangerScribeMet", 0) == 1;
    case recipients.elder:  return game.getVariable("rangerElderMet", 0) == 1;
  }
  return true;
}

export function isOrderable(item) {
  return !!catalog[item] && catalog[item].isAvailable();
}

export function canOrderFor(item, recipient) {
  return recipient === recipients.self
      || (isOrderable(item) && catalog[item].recipients.indexOf(recipient) >= 0 && isMet(recipient));
}

export function pending() {
  try {
    return JSON.parse(game.getVariable(ordersVar, "[]"));
  } catch (err) {
    return [];
  }
}

function save(orders) {
  game.setVariable(ordersVar, JSON.stringify(orders));
}

export function find(item, recipient) {
  return pending().find(order => order.item === item && order.recipient === recipient) || null;
}

export function hasOrderFor(recipient) {
  return pending().some(order => order.recipient === recipient);
}

export function place(item, recipient) {
  if (!find(item, recipient))
    save(pending().concat([{ item, recipient }]));
}

export function remove(item, recipient) {
  save(pending().filter(order => order.item !== item || order.recipient !== recipient));
}
