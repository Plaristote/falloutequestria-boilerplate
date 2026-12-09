import {standingFaction} from "./standing.mjs";
import {IncidentTypes, DefaultLawfulness, ReputationPerLawfulnessPoint, MaxLeniency} from "./config.mjs";

// An incident type is either a key of IncidentTypes or a spec object (a forbidden object brings its own)
const specOf = type => typeof type === "string" ? IncidentTypes[type] : type;

export function isInPlayerParty(character) {
  return !!character && (character === game.player || game.playerParty.containsCharacter(character));
}

function isConscious(character) {
  return character.isAlive() && !character.unconscious;
}

// Nobody is shocked to see their own enemy attacked
export function isEnemyOfAny(character, victims) {
  return victims.some(victim => victim && victim !== character && typeof victim.getObjectType === "function"
                             && victim.getObjectType() === "Character" && character.isEnemy(victim));
}

export function lawfulnessOf(character) {
  const value = character.script?.lawfulness;

  return typeof value === "number" ? value : DefaultLawfulness;
}

// How strict a witness is about this culprit: lawfulness, softened by the culprit's standing with the witness'
// faction (a friend of the town gets away with more) and sharpened by a bad one. Serious crimes (`forgivable: false`
// in config.mjs) are never softened: being popular does not make anybody shrug at a murder or an explosion.
export function effectiveLawfulness(witness, incidentType) {
  const faction = witness.getFactionName();
  const reputation = faction ? game.dataEngine.getReputation(standingFaction(faction)) : 0;
  let leniency = Math.max(-MaxLeniency, Math.min(MaxLeniency, Math.trunc(reputation / ReputationPerLawfulnessPoint)));

  if (incidentType && specOf(incidentType).forgivable === false)
    leniency = Math.min(0, leniency);
  return lawfulnessOf(witness) - leniency;
}

export function caresAbout(witness, incidentType) {
  const threshold = specOf(incidentType).threshold;

  if (witness.script?.reportsCrimes === false)
    return false;
  return effectiveLawfulness(witness, incidentType) > threshold;
}

// Does this character see the actor right now? Reuses what the NPC already knows (its field of view, which has
// already rolled the actor's sneak ability) and requires a clear line of sight.
export function canSee(witness, actor) {
  return witness.fieldOfView.isDetected(actor) && witness.hasLineOfSight(actor);
}

// Why a character does not count as a witness (undefined if it does). Also used to explain voided incidents.
export function rejectionReason(character, actor, incidentType, excluded = []) {
  if (character === actor)                    return "is the culprit";
  if (excluded.indexOf(character) >= 0)       return "is a victim";
  if (isInPlayerParty(character))             return "is in the player party";
  if (!character.isAlive())                   return "is dead";
  if (character.unconscious)                  return "is unconscious";
  if (character.isAlly(actor))                return "is an ally of the culprit";
  if (character.isEnemy(actor))               return "is an enemy of the culprit";
  if (isEnemyOfAny(character, excluded))      return "is an enemy of the victim";
  if (!character.fieldOfView.isDetected(actor)) return "does not detect the culprit";
  if (!character.hasLineOfSight(actor))       return "has no line of sight";
  if (character.script?.reportsCrimes === false) return "does not report crimes";
  if (!caresAbout(character, incidentType))
    return `does not care (effective lawfulness ${effectiveLawfulness(character, incidentType)} <= ${specOf(incidentType).threshold})`;
  return undefined;
}

// The characters who saw `actor` and would object to an incident of this type.
// Excluded: the actor's party, the actor's allies and enemies (an enemy has no business reporting anything),
// the victims (they are handled by their own rule), the victims' enemies (they do not mind) and anybody who is dead
// or knocked out.
export function findCaringWitnesses(actor, incidentType, excluded = []) {
  const candidates = level.find(object => object.getObjectType() === "Character");

  return candidates.filter(character => rejectionReason(character, actor, incidentType, excluded) === undefined);
}

// One line per character, for the engine log when an incident goes unnoticed
export function explainWitnesses(actor, incidentType, excluded = []) {
  return level.find(object => object.getObjectType() === "Character")
              .filter(character => character !== actor)
              .map(character => `${character.displayName} ${rejectionReason(character, actor, incidentType, excluded) || "WOULD COUNT"}`);
}

// Who could see something happen at `object` (a lock about to be picked, somebody about to be robbed), before the
// culprit is even there: caring characters on the culprit's floor, close enough for their sight (their sight radius,
// like body discovery) and with a clear line of sight to it. Only for previews: real witnesses are those who detect
// the culprit (see findCaringWitnesses). A character who is the object itself (somebody about to be robbed) counts.
export function findWitnessesAt(actor, incidentType, object, excluded = []) {
  const floor = object.floor ?? actor.floor ?? 0;

  return level.find(candidate => candidate.getObjectType() === "Character").filter(character => {
    return character !== actor
        && excluded.indexOf(character) < 0
        && !isInPlayerParty(character)
        && isConscious(character)
        && !character.isAlly(actor)
        && !character.isEnemy(actor)
        && !isEnemyOfAny(character, excluded)
        && (character.floor || 0) === floor
        && character.getDistance(object.position.x, object.position.y) <= 2 + (character.statistics?.perception ?? 5) * 3
        && character.hasLineOfSight(object)
        && caresAbout(character, incidentType);
  });
}
