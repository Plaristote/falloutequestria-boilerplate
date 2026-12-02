// What the player is about to do, as far as the law is concerned: if it is a crime, how far it will be heard and
// who would notice. Asked by the interface (the noise ring, see LevelView.qml) through game.script.getIncidentPreview,
// before anything is ordered, so nothing here may change the game: it only reads.
//
// It answers with the same functions the incidents use (noise.mjs, witness.mjs, config.mjs), so what is shown is
// what would happen. For an act aimed at something, seeing is who could see that spot, for a shot or a blast who
// detects the player right now; hearing is approximate (see noise.mjs).
import {IncidentTypes, NoiseRanges, forbiddenSkills} from "./config.mjs";
import {effectiveRadius, findHearers} from "./noise.mjs";
import {findCaringWitnesses, findWitnessesAt, isInPlayerParty} from "./witness.mjs";
import {forbiddenSpec} from "./index.mjs";

const harmless = ["look", "talk"];

const placeOf = character => ({ x: character.position.x, y: character.position.y, z: character.floor || 0, name: character.displayName });

// `radius` is the noise of an ordinary try, `worstRadius` the one of a critical failure (which sneaking does not muffle).
// `at` is the object the act is aimed at, when there is one: the culprit will be standing next to it, so that is where
// the noise is made, and the witnesses are those who could see that spot. Without one (a shot, a blast) the noise is
// made where the player is, seen by whoever detects them right now.
function describe(type, spec, actor, center, noise, worstNoise, at = null) {
  const radius = effectiveRadius(actor, noise);
  const origin = at ? { x: at.position.x, y: at.position.y, z: at.floor ?? actor.floor ?? 0 } : center;
  const seeing = at ? findWitnessesAt(actor, spec, at) : findCaringWitnesses(actor, spec, []);

  return {
    crime: type,
    center: { x: origin.x, y: origin.y, z: origin.z ?? actor.floor ?? 0 },
    radius,
    worstRadius: Math.max(radius, worstNoise),
    seeing: seeing.map(placeOf),
    hearing: findHearers(actor, origin, radius, spec, seeing, at || actor).map(placeOf)
  };
}

function lockpickPreview(actor, target) {
  if (typeof target?.script?.onUseLockpick !== "function")
    return null;
  const forbidden = forbiddenSpec(target);

  if (!forbidden && target.script.lockpickingIsCrime === false)
    return null;
  return describe(forbidden ? "forbidden" : "lockpick", forbidden || IncidentTypes.lockpick, actor, actor.position,
                  NoiseRanges.lockpick.failure, NoiseRanges.lockpick.criticalFailure, target);
}

// Taking something from a character or an owned container
function theftPreview(actor, target) {
  const script = target?.script;
  const isCharacter = target?.getObjectType?.() === "Character";
  const isContainer = typeof script?.onTakeItem === "function";

  if (!isCharacter && !isContainer)
    return null;
  if (isCharacter && (target === actor || !target.isAlive() || isInPlayerParty(target) || target.isAlly(actor) || target.isEnemy(actor)))
    return null;
  const forbidden = forbiddenSpec(target);

  if (!forbidden && script?.theftIsCrime === false)
    return null;
  return describe(forbidden ? "forbidden" : "theft", forbidden || IncidentTypes.theft, actor, actor.position,
                  NoiseRanges.theft, NoiseRanges.lockpick.criticalFailure, target);
}

// A skill the law forbids (see forbiddenSkills in config.mjs), used on a target: the crime it would be on it, if any.
// Without a target there is nothing to show: the noise is made where the target is.
function skillPreview(actor, skill, target) {
  if (!target || forbiddenSkills().indexOf(skill) < 0)
    return null;
  switch (skill) {
  case "lockpick":
    return lockpickPreview(actor, target);
  case "steal":
    return theftPreview(actor, target);
  }
  return null;
}

function interactionPreview(actor, type, target) {
  const forbidden = harmless.indexOf(type) < 0 ? forbiddenSpec(target) : null;

  if (!forbidden)
    return null;
  return describe("forbidden", forbidden, actor, actor.position, 0, 0, target);
}

// Using the active item: throwing something that explodes, or attacking somebody who is not already hostile.
// Only while the player sneaks: those hints would be a constant distraction otherwise. A lockpicking kit used on a
// lock is the lockpick skill, and follows the list of forbidden skills like it.
function itemPreview(actor, item, target, tile) {
  const script = item?.script;

  if (target && typeof item?.itemType === "string" && item.itemType.startsWith("lockpicking-kit"))
    return forbiddenSkills().indexOf("lockpick") < 0 ? null : lockpickPreview(actor, target);
  if (!script || actor.sneaking !== true)
    return null;
  if (script.isExplosive === true && tile) {
    if (level.script?.allowsExplosives === true)
      return null;
    return describe("explosion", IncidentTypes.explosion, actor, { x: tile[0], y: tile[1], z: actor.floor || 0 },
                    NoiseRanges.explosion, NoiseRanges.explosion);
  }
  if (typeof script.noiseRange === "number") {
    // Nobody aimed at: only how far it would be heard
    if (!target)
      return describe("assault", IncidentTypes.assault, actor, actor.position, script.noiseRange, script.noiseRange);
    if (target.getObjectType?.() === "Character" && target !== actor && target.isAlive() && !target.isEnemy(actor))
      return describe("assault", IncidentTypes.assault, actor, actor.position, script.noiseRange, script.noiseRange);
  }
  return null;
}

// request: { mode: "item" | "interaction" | "skill", type, target: path of the object, tile: [x, y] }
export function preview(request) {
  const actor = game.player;
  const target = request.target ? level.findObject(request.target) : null;

  switch (request.mode) {
  case "item":
    return itemPreview(actor, level.activeItem, target, request.tile);
  case "interaction":
    return interactionPreview(actor, request.type, target);
  case "skill":
    return skillPreview(actor, request.type, target);
  }
  return null;
}
