import {skillCheck, skillCheckSuccessRate} from "../cmap/helpers/checks.mjs";
import {getValueFromRange} from "../behaviour/random.mjs";
import {dealDamage} from "../behaviour/damage.mjs";

const exhaustionRecoveryMin = 2 * 60 * 60 * 1000;
const exhaustionRecoveryMax = 30 * 60 * 1000;

function getExhaustionRecoveryInterval(character) {
  const stat = Math.max(character.statistics.endurance, character.statistics.intelligence);
  const clamped = Math.min(Math.max(stat, 1), 10);
  const ratio = (clamped - 1) / 9;

  return exhaustionRecoveryMin
       - ratio * (exhaustionRecoveryMin - exhaustionRecoveryMax);
}

const exhaustionSave = { dice: 10, target: 12 };

function rollsMagicExhaustionSave(character) {
  const enduranceSuccess = skillCheck(character, "endurance", exhaustionSave);
  const luckSuccess = skillCheck(character, "luck", exhaustionSave);
  return enduranceSuccess || luckSuccess;
}

function getExhaustionLevel(castCount, endurance, spellcasting) {
  return Math.max(0, castCount - endurance - Math.floor(spellcasting / 33));
}

function exhaustionLevel(character) {
  const stats = character.statistics;

  return getExhaustionLevel(character.script.castCount, stats.endurance, stats.spellcasting);
}

function exhaustion(character) {
  const level = exhaustionLevel(character);

  character.script.castCount++;
  if (level > 0 && !rollsMagicExhaustionSave(character))
    character.addBuff("magic-exhaustion");
  character.tasks.addTask("reduceSpellExhaustion", getExhaustionRecoveryInterval(character));

  const newLevel = exhaustionLevel(character);

  if (newLevel && character === game.player)
    game.appendToConsole(i18n.t("messages.spellcast-exhausted"));
  return newLevel;
}

function defaultFailure(character) {
  failWithBacklash(character);
}

function defaultCriticalFailure(character) {
  failWithBacklash(character, "critical-failure");
}

function failWithBacklash(character, outcome) {
  const damage = getValueFromRange(3, 8);

  dealDamage(character, damage, null, {
    outcome: outcome,
    actor:   character,
    key:     "log.spell-fail",
    params:  { character: character.displayName }
  });
}

function spellCheckTarget(difficulty, exhaustionLevel) {
  return (difficulty + exhaustionLevel) * 25;
}

// Odds of successfully casting the next spell, in percent
export function spellSuccessRate(difficulty, character) {
  const stats = character.statistics;
  // The cast being attempted counts towards exhaustion
  const castCount = character.script.castCount + 1;
  const rateWith = (endurance, spellcasting) => skillCheckSuccessRate(character, "spellcasting", {
    target: spellCheckTarget(difficulty, getExhaustionLevel(castCount, endurance, spellcasting)),
    bonus:  spellcasting - stats.spellcasting
  });
  let rate = rateWith(stats.endurance, stats.spellcasting);

  if (exhaustionLevel(character) > 0) {
    // An exhausted caster may fail to save, and get weaker before the roll:
    // magic-exhaustion removes 1 endurance, and 1 intelligence (2 spellcasting).
    const failedSave = (1 - skillCheckSuccessRate(character, "endurance", exhaustionSave) / 100)
                     * (1 - skillCheckSuccessRate(character, "luck", exhaustionSave) / 100);
    const weakenedRate = rateWith(
      stats.endurance    - (stats.endurance > 1 ? 1 : 0),
      stats.spellcasting - (stats.intelligence > 1 ? 2 : 0)
    );

    rate += failedSave * (weakenedRate - rate);
  }
  return Math.round(rate);
}

export function isLivingCharacter(object) {
  return object.getObjectType() === "Character" && object.isAlive();
}

export function refuseTarget(character) {
  if (character === game.player)
    game.appendToConsole(i18n.t("messages.invalid-target"));
  return false;
}

export function soundStep(character, name) {
  return { type: "Sound", sound: `spells/${name}`, object: character };
}

export function spellCast(difficulty, character, callbacks, sound) {
  const malus = exhaustion(character);
  let callback;
  let success = false;

  console.log("spellCast attempt by", character.displayName, "difficulty", difficulty, "malus", malus);
  if (typeof callbacks == "function")
    callbacks = { success: callbacks };
  if (!callbacks.failure)
    callbacks.failure = defaultFailure;
  if (!callbacks.criticalFailure) {
    callbacks.criticalFailure = callbacks.failure === defaultFailure
      ? defaultCriticalFailure : callbacks.failure;
  }
  success = skillCheck(character, "spellcasting", {
    target:  spellCheckTarget(difficulty, exhaustionLevel(character)),
    success: function() { callback = callbacks.success; },
    failure: function() { callback = callbacks.failure; },
    criticalSuccess: function() { callback = callbacks.criticalSuccess || callbacks.success; },
    criticalFailure: function() { callback = callbacks.criticalFailure; }
  });
  const steps = [{ type: "Animation", animation: "use", object: character }];

  if (!success)
    steps.push(soundStep(character, "failure"));
  else if (sound)
    steps.push(soundStep(character, sound));
  return { steps, callback, success };
}
