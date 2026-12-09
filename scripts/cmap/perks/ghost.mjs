import {isInLight} from "../../behaviour/lighting.mjs";

export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 6
    && characterSheet.sneak >= 60;
}

export function modifySneakAbility(character, ability) {
  return isInLight(character) ? ability : ability + 20;
}
