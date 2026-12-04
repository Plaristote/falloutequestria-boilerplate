// Stolen goods. Whatever the player takes in a theft (see onTheft in index.mjs) carries a mark: the path of the object
// whose inventory it came from, the level, and when the mark wears off. The mark is kept by the engine (InventoryItem
// `stolenMark`, shown as "Stolen" in the inventory and barter views); a marked item only stacks with items bearing
// the same mark.
//
// When the guards catch the player, whatever was stolen in the level and is still in the inventory of the player or
// of a party member goes back where it came from (recoverStolenGoods). There is no confrontation: it just happens.
// Whoever is offered stolen goods in the level they come from does not want any part of it (see onStolenGoodsOffered
// in index.mjs).
import {StolenMarkSeconds} from "./config.mjs";

// onTheft says "the next item taken is stolen"; the engine then announces the item (onItemLooted, same call stack)
const PendingWindowMs = 500;
let pending = null;

const now = () => game.timeManager.getTimestamp();

export function expectStolenItem() {
  pending = { at: Date.now() };
}

export function forgetExpectedStolenItem() {
  pending = null;
}

// The engine is about to move `item` out of `container` (a storage or a character) into the inventory of `user`
export function onItemLooted(container, user, item) {
  const expected = pending && Date.now() - pending.at <= PendingWindowMs;

  pending = null;
  if (!expected || !container || !item || !user)
    return ;
  item.setStolenMark({ origin: container.path, level: level.name, expires: now() + StolenMarkSeconds });
}

// What the player's side carries, one inventory per character
function carriers() {
  const members = game.playerParty.findAll(() => true) || [];
  const all = [game.player];

  for (let i = 0 ; i < members.length ; ++i) {
    if (members[i] !== game.player)
      all.push(members[i]);
  }
  return all;
}

export function isStolenHere(item) {
  return !!item && item.stolen === true && item.stolenMark?.level === level.name;
}

// Items of `inventory` that were stolen in the current level
export function stolenHereIn(inventory) {
  const found = [];

  for (let i = 0 ; i < inventory.items.length ; ++i) {
    if (isStolenHere(inventory.items[i]))
      found.push(inventory.items[i]);
  }
  return found;
}

// Gives back everything stolen in the current level. Returns how many items went back to their owners.
// What cannot go back (the owner is gone from the level) is just not stolen anymore, as far as the world cares.
export function recoverStolenGoods() {
  let recovered = 0;

  carriers().forEach(carrier => {
    stolenHereIn(carrier.inventory).forEach(item => {
      const origin = level.findObject(item.stolenMark.origin);
      const destination = origin?.inventory;

      if (destination && destination !== carrier.inventory) {
        carrier.inventory.removeItem(item);
        item.clearStolenMark();
        destination.addItem(item);
        ++recovered;
      } else {
        item.clearStolenMark();
      }
    });
  });
  if (recovered > 0)
    game.log({ category: "alert", text: i18n.t("incidents.effects.stolen-recovered") });
  return recovered;
}
