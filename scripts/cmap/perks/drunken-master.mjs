export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 3
    && characterSheet.unarmed >= 60;
}

export function modifyWeaponSkill(character, skill, weapon) {
  return weapon.skill === "unarmed" && character.getBuff("drunk") ? skill + 20 : skill;
}
