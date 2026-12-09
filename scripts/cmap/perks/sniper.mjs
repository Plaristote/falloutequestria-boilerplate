import {getValueFromRange} from "../../behaviour/random.mjs";

export function isAvailableFor(characterSheet) {
  return characterSheet.level >= 24
    && characterSheet.perception >= 8
    && characterSheet.agility >= 8
    && characterSheet.smallGuns >= 80;
}

// A ranged attack that lands is a critical hit as often as ten times the luck, in percent
export function shouldHitBeCritical(character, weapon) {
  return weapon.isRangedWeapon() && getValueFromRange(0, 100, character) <= character.statistics.luck * 10;
}
