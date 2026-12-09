export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 12
    && characterSheet.medicine >= 60;
}

export function onToggled(characterSheet, toggled) {
  if (toggled)
    characterSheet.medicine += 10;
  else
    characterSheet.medicine -= 10;
}

const NonLivingRaces = ["turret", "mr-hoofy"];

function isLiving(target) {
  const scripted = target.script?.isLiving;

  return typeof scripted === "boolean" ? scripted : NonLivingRaces.indexOf(target.statistics?.race) < 0;
}

// +5 damage to living creatures
export function modifyDamage(character, damage, weapon, target) {
  return target && isLiving(target) ? damage + 5 : damage;
}
