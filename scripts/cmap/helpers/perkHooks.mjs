// Perks may define what they react to by exporting a function with the name of the hook.
// The scripts that own the circumstances call the hook for the character concerned:
//
//   applyHook(character, "modifyDamage", damage, weapon, target)  // each perk (once per rank) gets (character, value, ...args)
//                                                                 // and returns the new value
//   anyHook(character, "shouldHitBeCritical", weapon, target)     // true as soon as one perk answers true
//   runHook(character, "onLevelChanged")                          // just tells the perks
//
// Hooks list:
//   modifyActionPointCost(character, cost, weapon)            items/weapon.mjs
//   modifyDamage(character, damage, weapon, target)           items/weapon.mjs, before the target's resistance
//   modifyCriticalDamage(character, damage, weapon, target)   items/weapon.mjs
//   modifyWeaponSkill(character, skill, weapon)               items/weapon.mjs
//   modifyRangePerception(character, perception)              items/weapon.mjs, the perception that counts for ranged attacks accuracy
//   modifyDarknessPenalty(character, penalty, target)         items/weapon.mjs, modifies darkness penalty for ranged attacks
//   shouldHitBeCritical(character, weapon, target)            items/weapon.mjs
//   modifyArmorClassBonus(character, bonus, actionPoints)     characters/character.mjs, modifies the AC bonus at the end of a turn
//   modifySneakAbility(character, ability)                    characters/character.mjs
//   modifyExplosionDamage(character, damage)                  behaviour/explosion.mjs
//   modifyTrapChance(character, chance)                       behaviour/trap.mjs, percent of chance to set off trap
//   modifyAddictionChance(character, chance)                  buffs/helpers/drug.mjs
//   modifyWithdrawalDuration(character, duration)             buffs/helpers/drug.mjs
//   modifySpellExhaustion(character, castCount, exhaustion)   spells/base.mjs
//   onLevelChanged(character)                                 main.mjs, a level was loaded
//
// To add a Perk responding to these hooks, add the Perk to the `registry` below

import * as AnimalFriend from "../perks/animal-friend.mjs";
import * as BetterCriticals from "../perks/better-criticals.mjs";
import * as BonusHthAttacks from "../perks/bonus-hth-attacks.mjs";
import * as BonusRangedDamage from "../perks/bonus-ranged-damage.mjs";
import * as BonusRateOfFire from "../perks/bonus-rate-of-fire.mjs";
import * as DrunkenMaster from "../perks/drunken-master.mjs";
import * as FlowerChild from "../perks/flower-child.mjs";
import * as Ghost from "../perks/ghost.mjs";
import * as HitTheDeck from "../perks/hit-the-deck.mjs";
import * as HthEvade from "../perks/hth-evade.mjs";
import * as LightStep from "../perks/light-step.mjs";
import * as LivingAnatomy from "../perks/living-anatomy.mjs";
import * as NightVision from "../perks/night-vision.mjs";
import * as Sharpshooter from "../perks/sharpshooter.mjs";
import * as Slayer from "../perks/slayer.mjs";
import * as Sniper from "../perks/sniper.mjs";
import * as Wizard from "../perks/wizard.mjs";

const registry = {
  "animal-friend":       AnimalFriend,
  "better-criticals":    BetterCriticals,
  "bonus-hth-attacks":   BonusHthAttacks,
  "bonus-ranged-damage": BonusRangedDamage,
  "bonus-rate-of-fire":  BonusRateOfFire,
  "drunken-master":      DrunkenMaster,
  "flower-child":        FlowerChild,
  "ghost":               Ghost,
  "hit-the-deck":        HitTheDeck,
  "hth-evade":           HthEvade,
  "light-step":          LightStep,
  "living-anatomy":      LivingAnatomy,
  "night-vision":        NightVision,
  "sharpshooter":        Sharpshooter,
  "slayer":              Slayer,
  "sniper":              Sniper,
  "wizard":              Wizard
};

function perksOf(character) {
  const perks = character?.statistics?.perks;

  return perks || [];
}

export function hasPerk(character, id) {
  const perks = perksOf(character);

  for (let i = 0 ; i < perks.length ; ++i) {
    if (perks[i] === id)
      return true;
  }
  return false;
}

export function applyHook(character, hook, value, ...args) {
  const perks = perksOf(character);

  for (let i = 0 ; i < perks.length ; ++i) {
    const callback = registry[perks[i]]?.[hook];

    if (typeof callback === "function")
      value = callback(character, value, ...args);
  }
  return value;
}

export function anyHook(character, hook, ...args) {
  const perks = perksOf(character);

  for (let i = 0 ; i < perks.length ; ++i) {
    const callback = registry[perks[i]]?.[hook];

    if (typeof callback === "function" && callback(character, ...args) === true)
      return true;
  }
  return false;
}

export function runHook(character, hook, ...args) {
  const perks = perksOf(character);

  for (let i = 0 ; i < perks.length ; ++i) {
    const callback = registry[perks[i]]?.[hook];

    if (typeof callback === "function")
      callback(character, ...args);
  }
}
