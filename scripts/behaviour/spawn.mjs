// Characters placed by script, so that the level data does not have to be edited
export function equip(character, equipment = {}, items = {}) {
  for (const slot in equipment)
    character.inventory.equipItem(character.inventory.addItemOfType(equipment[slot]), slot);
  for (const itemType in items)
    character.inventory.addItemOfType(itemType, items[itemType]);
}

export function spawnCharacter({name, sheet, script, position, equipment, items}) {
  const character = level.factory().generateCharacter(name, sheet);

  equip(character, equipment, items);
  character.setScript(script);
  level.setCharacterPosition(character, position[0], position[1], position[2] || 0);
  return character;
}

// Runs a callback shortly after the current dialog closes. Needed before changing level.
export function afterDialog(npc, name, callback) {
  npc.script[name] = callback;
  npc.tasks.addTask(name, 350, 1);
}
