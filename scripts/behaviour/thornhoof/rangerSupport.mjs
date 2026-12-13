// Shared by the citizens' dialogs reacting to the Steel Rangers' presence in Thornhoof.

// The Iron Column has reached Thornhoof (even if the player let it march alone)
export function rangersArrived() {
  const column = game.quests.getQuest("thornhoof/rangerColumn");

  return !!column && column.completed && !column.failed;
}

// The battery went to the Rangers rather than to the town
export function batteryGivenToRangers() {
  const quest = game.quests.getQuest("steel-rangers/hoarfrostQuest");

  return !!quest && quest.completed && !quest.failed;
}
