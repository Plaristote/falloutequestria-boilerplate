// Who hears what. Noise does not make anybody hostile: it makes those who care go and see (awareness.mjs), and
// whoever sees the culprit then is a witness like any other (witness.mjs).
import {SneakNoiseReduction, MuffledDistanceFactor, OtherFloorDistanceFactor} from "./config.mjs";
import {isInPlayerParty, caresAbout, canSee} from "./witness.mjs";
import {canInvestigate} from "./awareness.mjs";

// The radius of a noise once the culprit's sneak skill is taken into account. Critical failures ignore the skill.
export function effectiveRadius(actor, radius, ignoreSkill = false) {
  if (ignoreSkill)
    return radius;
  const sneak = Math.max(0, Math.min(100, actor.statistics?.sneak || 0));

  return radius * (1 - SneakNoiseReduction * sneak / 100);
}

// How far a listener is from a noise, as far as hearing goes
export function hearingDistance(listener, actor, position) {
  const dx = listener.position.x - position.x;
  const dy = listener.position.y - position.y;
  let distance = Math.sqrt(dx * dx + dy * dy);

  if ((listener.floor || 0) !== (position.z || 0))
    distance *= OtherFloorDistanceFactor;
  else if (!listener.hasLineOfSight(actor))
    distance *= MuffledDistanceFactor;
  return distance;
}

// Characters who hear the noise and would go and see: they care about the crime, are not busy fighting, and
// are not already looking at the culprit.
// `source` is what the noise comes from when it is not the culprit (a preview of a lock the culprit has not reached yet)
export function findHearers(actor, position, radius, type, excluded = [], source = actor) {
  return level.find(object => object.getObjectType() === "Character").filter(character => {
    return character !== actor
        && excluded.indexOf(character) < 0
        && !isInPlayerParty(character)
        && character.isAlive()
        && !character.unconscious
        && !character.isAlly(actor)
        && !character.isEnemy(actor)
        && canInvestigate(character)
        && !level.isInCombat(character)
        && (source !== actor || !canSee(character, actor))
        && hearingDistance(character, source, position) <= radius
        && caresAbout(character, type);
  });
}
