// What the player knows about Sentinel, and what became of its imprint.
// The Rathian quest keeps this data in its own variables once it has started. Before that (or if it never starts,
// when the Golden Herd falls before the Celestial Device is delivered) the same data lives in game variables.
// Both are always written together, and the quest copies the game variables when it starts.
// Never create the quest from here: its mere existence puts Rathian in the Golden Herd camp.
import {SentinelOutcome} from "../../characters/rathian/flags.mjs";

const tracked = ["knowsAboutSentinel", "sentinelOutcome"];

export function getRathianQuest() {
  return game.quests.getQuest("stable-103/rathian");
}

// The quest the player has actually been given
export function isRathianQuestStarted() {
  const quest = getRathianQuest();

  return !!quest && !quest.hidden;
}

export function knowsAboutSentinel() {
  const quest = getRathianQuest();

  return game.hasVariable("knowsAboutSentinel") || !!(quest && quest.hasVariable("knowsAboutSentinel"));
}

export function learnAboutSentinel() {
  const quest = getRathianQuest();

  game.setVariable("knowsAboutSentinel", 1);
  if (quest)
    quest.setVariable("knowsAboutSentinel", 1);
}

export function sentinelOutcome() {
  const quest = getRathianQuest();

  if (quest && quest.hasVariable("sentinelOutcome"))
    return quest.getVariable("sentinelOutcome", 0);
  return game.getVariable("sentinelOutcome", 0);
}

export function isSentinelResolved() {
  return sentinelOutcome() != 0;
}

export function setSentinelOutcome(outcome) {
  const quest = getRathianQuest();

  game.setVariable("sentinelOutcome", outcome);
  if (quest)
    quest.setVariable("sentinelOutcome", outcome);
}

export function isRathianConvinced() {
  const quest = getRathianQuest();

  return !!quest && quest.hasVariable("rathianConvinced");
}

// Called by the Rathian quest as it starts
export function copyLoreToQuest(quest) {
  tracked.forEach(name => {
    if (game.hasVariable(name) && !quest.hasVariable(name))
      quest.setVariable(name, game.getVariable(name));
  });
}

export function isSentinelWithRathian() { return sentinelOutcome() === SentinelOutcome.AppliedToRathian; }
export function isSentinelWithPlayer()  { return sentinelOutcome() === SentinelOutcome.AppliedToPlayer; }
export function isSentinelDestroyed()   { return sentinelOutcome() === SentinelOutcome.Destroyed; }
