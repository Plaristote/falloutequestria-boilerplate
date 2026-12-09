import {spellCast, spellSuccessRate, soundStep, refuseTarget} from "./base.mjs";

const difficulty = 2;

export const targetMode = 1;

export const actionPointCost = 2;

// Changelings don't need to cast anything
function isNatural(character) {
  return character.statistics.race == "changeling";
}

export function getUseSuccessRate(user, target) {
  if (target.getObjectType() !== "Character")
    return 0;
  return isNatural(user) ? 100 : spellSuccessRate(difficulty, user);
}

export function use(character, target) {
  if (target.getObjectType() !== "Character")
    return refuseTarget(character);
  if (isNatural(character)) {
    return {
      steps: [
        { type: "Animation", animation: "use", object: character },
        soundStep(character, "polymorph")
      ]
    };
  }
  return spellCast(difficulty, character, {
    success: triggerUse.bind(null, character, target)
  }, "polymorph");
}

export function triggerUse(character, target) {
  character.script.polymorphParams = {
    race:      target.statistics.race,
    faceTheme: target.statistics.faceTheme,
    hairTheme: target.statistics.hairTheme,
    faceColor: target.statistics.faceColor,
    eyeColor:  target.statistics.eyeColor,
    hairColor: target.statistics.hairColor
  };
  character.addBuff("polymorphed");
}
