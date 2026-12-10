// Incidents: what the player did, who noticed, and what the world does about it.
//
// An act that could be a crime (a hit, a kill, a blast) opens a pending incident. Nothing changes in the diplomacy
// until the incident is committed, which happens as soon as one of these is true:
//   - a conscious character who cares (see witness.mjs) sees the actor;
//   - the victim of an assault is still up at the start of its own turn: it knows who hit it;
//   - the victim of a murder is "obvious" (a guard, a leader): the world always knows.
// An incident nobody noticed by the time the fight is over (or, without a fight, a few checks later) is voided (assassination).
// Committing adds heat to the victim's faction, costs reputation with it, and tells the player about it in the log.

import {
  IncidentTypes, ObviousKillReputation, CommitWindowTicks, TickDelay, EscalationWindowSeconds, HeatCapPerIncident,
  AttackFlags, hasAttackFlag, NoiseMemoryMs, MaxPendingTicks, NoiseRanges, DefaultCourage, CowardiceThreshold, SuspectedMissedAfterSeconds,
  TheftAttemptMemorySeconds, theftAttemptsAllowed
} from "./config.mjs";
import {addHeat, respondToHeat, pardon, getHeat, getTier} from "./heat.mjs";
import {expectStolenItem, forgetExpectedStolenItem, stolenHereIn} from "./stolen.mjs";
import {isInPlayerParty, findCaringWitnesses, explainWitnesses, caresAbout, isEnemyOfAny} from "./witness.mjs";
import {guardsCanBeCalled, getGuards} from "./guards.mjs";
import {effectiveRadius, findHearers} from "./noise.mjs";
import {standingFaction} from "./standing.mjs";
import {investigate, isInvestigating, investigators, flee} from "./awareness.mjs";

const maxRecent = 50;
const maxNamedWitnesses = 3;

const makeBubbles = (key, count) => [...Array(count).keys()].map(n => ({ content: i18n.t(`incidents.bubbles.${key}-${n + 1}`), duration: 2800, color: "orange" }));
const witnessBubbles = makeBubbles("witness", 3);
const callForGuardsBubbles = makeBubbles("guards", 3);
const guardWarningBubbles = makeBubbles("guard-warning", 3);
const foundBodyBubbles = makeBubbles("found", 3);
const thiefBubbles = makeBubbles("thief", 3);
const fenceBubbles = makeBubbles("fence", 3);

let nextId = 1;
let pending = [];
let recent = [];
let suppressed = 0;
let noises = [];
// Murders of "suspected" characters that nobody saw: charged once the body is found (or the victim is missed)
let hidden = [];
// The last incidents nobody noticed, with the reason (for the debug panel: "why did nothing happen?")
let voided = [];
const maxVoided = 6;

function now() {
  return game.timeManager.getTimestamp();
}

function factionLabel(faction) {
  const key = `factions.${faction}.name`;
  const label = i18n.t(key);

  return label === key ? faction : label;
}

// Runs `callback` without raising incidents: for scripted violence that a quest handles by itself
export function suppress(callback) {
  suppressed++;
  try { return callback(); }
  finally { suppressed--; }
}

export function pendingIncidents() { return pending.slice(); }
export function recentIncidents()  { return recent.slice(); }

function schedule() {
  if (pending.length > 0 || hidden.length > 0)
    game.player.tasks.addUniqueTask("incidentTick", TickDelay);
}

// `spec` is what the incident is worth and who cares about it: the default of its type, unless an object says otherwise
function createIncident(type, actor, victims, faction, spec = IncidentTypes[type]) {
  const incident = {
    id: nextId++, type, spec, actor, victims, faction,
    raisedAt: now(), ticks: 0, charged: 0, committed: false,
    investigators: [], heard: []
  };

  pending.push(incident);
  // What was heard just before the incident was raised (the shot before the hit) belongs to it
  noises.filter(noise => noise.actor === actor).forEach(noise => hear(incident, noise));
  return incident;
}

function setType(incident, type) {
  incident.type = type;
  incident.spec = IncidentTypes[type];
}

function victimOf(incident) {
  return incident.victims[0];
}

// --- Entry points, called by the game scripts ---

// A character was hit (or shot at): Character.onAttacked
// `flags` is a combination of AttackFlags (see config.mjs)
export function onAttacked(victim, dealer, damage, flags) {
  const lethal = hasAttackFlag(flags, AttackFlags.Lethal);

  if (suppressed > 0 || hasAttackFlag(flags, AttackFlags.Sanctioned) || !victim || !dealer)
    return ;
  // Fighting somebody who was already hostile is no crime... unless they turned on the player because of what the
  // player did to them (a theft, a crime they witnessed): defending oneself is allowed, killing them is still a murder
  if (hasAttackFlag(flags, AttackFlags.WasHostile) && (!isProvoked(victim) || !lethal))
    return ;
  // Only what the player and their party do is judged (for now)
  if (!isInPlayerParty(dealer))
    return ;
  const actor = game.player;

  if (isInPlayerParty(victim) || victim.isAlly(actor))
    return ;
  const incident = recordAttack(actor, victim, lethal);

  if (incident.committed)
    return ;
  evaluate(incident);
  schedule();
}

// Hostility the player brought upon themselves is remembered on the character (see turnOnCulprit)
const provokedVariable = "provokedByPlayer";

function isProvoked(character) {
  return !!character.hasVariable?.(provokedVariable);
}

// A witness or a victim turns on the culprit because of the incident: a grudge, remembered as provoked
function turnOnCulprit(character, culprit) {
  character.setVariable?.(provokedVariable, true);
  character.addGrudge(culprit);
}

function sameAttack(incident, actor, victim) {
  return incident.actor === actor && victimOf(incident) === victim
      && (incident.type === "assault" || incident.type === "murder");
}

function recordAttack(actor, victim, lethal) {
  let incident = pending.find(candidate => sameAttack(candidate, actor, victim));

  // The same fight goes on: an assault that kills becomes the murder, it is never charged as both
  if (incident) {
    if (lethal) setType(incident, "murder");
    return incident;
  }
  incident = recent.find(candidate => {
    return sameAttack(candidate, actor, victim) && now() - candidate.committedAt <= EscalationWindowSeconds;
  });
  if (incident) {
    if (lethal && incident.type === "assault") {
      setType(incident, "murder");
      commit(incident, "escalated", []);
    }
    return incident;
  }
  return createIncident(lethal ? "murder" : "assault", actor, [victim], victim.getFactionName());
}

// A blast went off: Explosion.trigger. `victims` are the non-hostile characters it hurt, `propertyDamaged` tells whether it destroyed anything.
// In cities, even when there are no victims or property damage, explosions are not tolerated, unless `allowsExplosives` is set to true in the level script.
export function onExplosion(dealer, victims, propertyDamaged = false, position = null) {
  if (suppressed <= 0 && dealer && isInPlayerParty(dealer)) {
    const actor = game.player;
    const bystanders = victims.filter(victim => !isInPlayerParty(victim) && !victim.isAlly(actor));
    const tolerated = level.script?.allowsExplosives ?? !game.worldmap.getCurrentCity();

    if (!tolerated || bystanders.length > 0 || propertyDamaged) {
      const faction = (bystanders.find(victim => victim.getFactionName()) || { getFactionName: () => "" }).getFactionName();
      const incident = createIncident("explosion", actor, bystanders, faction);

      incident.hurtPeople = bystanders.length > 0;
      incident.propertyDamaged = propertyDamaged;
      evaluate(incident);
      schedule();
      reportNoise(dealer, position || dealer.position, NoiseRanges.explosion);
    }
  }
}

// What an incident is worth right now: severity (heat) and reputation
function costOf(incident) {
  const spec = incident.spec;
  let severity = spec.severity, reputation = spec.reputation;

  if (incident.type === "explosion") {
    if (incident.hurtPeople)      { severity += spec.victimSeverity;   reputation += spec.victimReputation; }
    if (incident.propertyDamaged) { severity += spec.propertySeverity; reputation += spec.propertyReputation; }
  }
  return { severity, reputation };
}

function hasInvestigators(incident) {
  return incident.investigators.some(isInvestigating);
}

// --- Acts that are not attacks: lockpicking, stealing, touching what is forbidden ---

// The script of an object, or the object itself when it is a script (a shop passes itself)
const scriptOf = object => object?.script ?? object;

// Owner of what is being tampered with, if its script says so (`ownerFaction`); otherwise whoever sees it decides
function ownerFactionOf(object) {
  const faction = scriptOf(object)?.ownerFaction;

  return typeof faction === "string" ? faction : "";
}

// Raises the incident for an act of `type` by the player's side on `object`. Every act is its own incident: a
// second failed attempt on the same lock, a second item taken, all have their consequences.
// `options.victims` are who the act is aimed at (they do not count as witnesses: they have their own rules),
// `options.faction` who is wronged when the object does not say.
function raiseAct(type, user, object, spec, options = {}) {
  if (suppressed > 0 || !user || !isInPlayerParty(user))
    return null;
  const faction = ownerFactionOf(object) || options.faction || "";
  const incident = createIncident(type, game.player, options.victims || [], faction, spec || IncidentTypes[type]);

  incident.object = object;
  evaluate(incident);
  schedule();
  return incident;
}

// A lock was picked (outcome: "success", "failure" or "criticalFailure"): LockedComponent
// Objects whose script has `lockpickingIsCrime === false` (a lock that is yours to pick) are left alone.
export function onLockpick(user, object, outcome) {
  if (scriptOf(object)?.lockpickingIsCrime === false)
    return ;
  // A lock that is also forbidden to touch is judged as the heavier crime
  if (!onForbidden(user, object))
    raiseAct("lockpick", user, object);
  reportNoise(user, user.position, NoiseRanges.lockpick[outcome] ?? NoiseRanges.lockpick.failure, { ignoreSkill: outcome === "criticalFailure" });
}

// Something was taken from a container or a character that is not the player's, or from a shop: ownedStorage, shop,
// skillTarget. One call per item, successful or not (outcome: "success", "failure" or "criticalFailure"):
// a failed steal check ends the theft, and the victim knows who tried.
// `victim` is who was robbed or was watching the container (the owner, the shopkeeper, the pony whose pockets
// were picked). A victim does not count as a witness of a theft that went unnoticed, but when the check fails
// they know at once: the incident is charged without waiting for anyone else to see it, and they react (see
// reactToCaughtThief).
export function onTheft(user, container, outcome = "success", victim = null) {
  if (scriptOf(container)?.theftIsCrime === false)
    return ;
  // Taking from an enemy, an ally or the party is not stealing
  if (victim && (isInPlayerParty(victim) || victim.isAlly(game.player) || victim.isEnemy(game.player)))
    return ;
  // What changes hands next is stolen: the engine is about to announce the item (see stolen.mjs)
  if (outcome === "success")
    expectStolenItem();
  else
    forgetExpectedStolenItem();
  const caught = outcome !== "success" && !!victim && victim.isAlive() && !victim.unconscious;
  // What the victim puts up with depends on the standing the player has *now*, before this act is charged
  const attempts = caught ? countTheftAttempt(victim) : null;

  if (caught)
    victim.fieldOfView?.setCharacterDetected?.(game.player);
  const incident = raiseAct("theft", user, container, undefined, {
    victims: victim ? [victim] : [],
    faction: victim?.getFactionName?.() || ""
  });

  if (incident && caught) {
    if (!incident.committed)
      commit(incident, "caught", []);
    reactToCaughtThief(victim, attempts, scriptOf(container)?.warnsThieves !== true);
  }
  reportNoise(user, user.position, outcome === "criticalFailure" ? NoiseRanges.lockpick.criticalFailure : NoiseRanges.theft,
              { ignoreSkill: outcome === "criticalFailure" });
}

// The player offers stolen goods to `npc` in a barter (`inventory` is what the player puts on the table), see
// BarterController. If any of it was stolen in this level, the npc will have none of it: the trade is off and so is
// the conversation (returns true), and the player is reported for it like for any other crime, guards included
// when there are any to call. Goods stolen elsewhere are nobody's business here.
export function onStolenGoodsOffered(npc, inventory) {
  if (stolenHereIn(inventory).length === 0)
    return false;
  const faction = npc.getFactionName?.() || "";
  const incident = raiseAct("fence", game.player, npc, undefined, { victims: [npc], faction });

  npc.script?.displayRandomTextBubble?.(fenceBubbles);
  if (incident && !incident.committed)
    commit(incident, "refused", []);
  return true;
}

// Counts a failed attempt on `victim`: how many they have caught lately and how many they are willing to put up with
function countTheftAttempt(victim) {
  const at = now();
  let count = victim.hasVariable("theftAttempts") ? victim.getVariable("theftAttempts") : 0;
  const faction = victim.getFactionName();
  const reputation = faction ? game.dataEngine.getReputation(standingFaction(faction)) : 0;

  if (count > 0 && at - victim.getVariable("theftAttemptAt") > TheftAttemptMemorySeconds)
    count = 0;
  victim.setVariable("theftAttempts", ++count);
  victim.setVariable("theftAttemptAt", at);
  return { count, allowed: theftAttemptsAllowed(reputation) };
}

// The victim of a theft attempt warns the thief, and turns on them once they have caught them often enough.
// A container that has its own warnings (a shop: `get warnsThieves() { return true; }`) keeps them.
function reactToCaughtThief(victim, attempts, warn = true) {
  if (attempts.count < attempts.allowed) {
    if (warn)
      victim.script?.displayRandomTextBubble?.(thiefBubbles);
    return ;
  }
  turnOnCulprit(victim, game.player);
  if (courageOf(victim) >= CowardiceThreshold)
    victim.requireJoinCombat();
  else
    flee(victim, game.player);
}

// Any action on an object whose script says interacting with it is a crime: `get interactionIsCrime() { return true; }`,
// or an object overriding the defaults of IncidentTypes.forbidden (severity, threshold, reputation).
// Returns true if it applies.
export function onForbidden(user, object) {
  const spec = forbiddenSpec(object);

  if (!spec)
    return false;
  raiseAct("forbidden", user, object, spec);
  return true;
}

// The player is where they have no business being: the private rooms of a shop, a shop long after closing time
// (`place` is the shop, which decides when: see Shop.isTrespassing). Whoever sees them and objects, the owner included,
// reports it. A place whose script says `trespassIsCrime === false` is left alone.
export function onTrespass(user, place) {
  if (scriptOf(place)?.trespassIsCrime === false)
    return null;
  return raiseAct("trespass", user, place);
}

// What an object with `interactionIsCrime` is worth as a crime, or null if interacting with it is no crime
export function forbiddenSpec(object) {
  const flag = scriptOf(object)?.interactionIsCrime;

  return flag ? Object.assign({}, IncidentTypes.forbidden, typeof flag === "object" ? flag : {}) : null;
}

// --- Noise ---

// Somebody made some noise at `position` (a shot, a blast, a lock giving way). The culprit's sneak skill makes it
// shorter unless `ignoreSkill`. Whoever hears it and would care about the incident it belongs to goes to see.
// Noise alone changes nothing: no incident, nobody walks around for nothing.
export function reportNoise(actor, position, radius, options = {}) {
  if (suppressed > 0 || !actor || !isInPlayerParty(actor))
    return ;
  const culprit = game.player;
  const at = Date.now();
  const noise = {
    actor: culprit, at,
    // A character's position is 2D (its floor is separate); an explosion's position carries its floor
    position: { x: position.x, y: position.y, z: position.z ?? actor.floor ?? 0 },
    radius: effectiveRadius(actor, radius, options.ignoreSkill === true)
  };

  noises = noises.filter(other => at - other.at <= NoiseMemoryMs);
  noises.push(noise);
  pending.filter(incident => incident.actor === culprit && !incident.committed).forEach(incident => hear(incident, noise));
}

// What is going on, for the debug overlay (see IncidentDebug.qml): plain data, no objects
export function debugSnapshot() {
  const describeIncident = incident => ({
    id: incident.id, type: incident.type, faction: incident.faction, ticks: incident.ticks,
    victim: incident.victimName || victimOf(incident)?.displayName || "",
    investigators: incident.investigators.filter(isInvestigating).length
  });
  const heat = {};

  try {
    game.dataEngine.getFactionList().forEach(faction => {
      const value = getHeat(faction);

      if (value > 0)
        heat[faction] = { value: Math.round(value), tier: getTier(value) };
    });
  } catch (err) { /* no faction list: no heat to show */ }
  return {
    pending: pending.map(describeIncident),
    hidden: hidden.map(describeIncident),
    recent: recent.slice(-5).map(describeIncident),
    investigating: investigators().map(character => character.displayName),
    voided: voided.slice(),
    heat
  };
}

// Forgets the noises heard lately (when the level changes, and for tests)
export function forgetNoises() { noises = []; }
export function voidedIncidents() { return voided.slice(); }

// Forgets what is waiting for a body to be found (the level changed, and for tests)
export function forgetHiddenMurders() { hidden = []; }
export function hiddenMurders() { return hidden.slice(); }

function hear(incident, noise) {
  if (incident.committed || incident.heard.indexOf(noise) >= 0)
    return ;
  incident.heard.push(noise);
  findHearers(incident.actor, noise.position, noise.radius, incident.spec, incident.victims.concat(incident.investigators))
    .forEach(hearer => {
      if (investigate(hearer, noise.position))
        incident.investigators.push(hearer);
    });
}

// The victim of an assault gets to play its turn: CombatComponent.onTurnStart
export function onVictimTurnStart(character) {
  if (!character.isAlive() || character.unconscious)
    return ;
  pending.filter(incident => incident.type !== "murder" && incident.victims.indexOf(character) >= 0)
         .forEach(incident => commit(incident, "victim", [character]));
}

// The fight is over: whatever nobody noticed did not happen
export function onCombatEnded() {
  pending.slice().forEach(evaluate);
  pending.slice().filter(incident => !hasInvestigators(incident)).forEach(voidIncident);
}

// Periodic check, driven by the player's "incidentTick" task
export function tick() {
  try {
    pending.slice().forEach(incident => {
      evaluate(incident);
      // Somebody on the way to look gets more time to arrive (and see the culprit)
      const window = hasInvestigators(incident) ? MaxPendingTicks : CommitWindowTicks;

      if (!incident.committed && !level.combat && ++incident.ticks >= window)
        voidIncident(incident);
    });
  } catch (err) {
    // No level to look at anymore (the player left for the world map): nobody can have seen anything
    console.log("Incidents: dropping pending incidents,", err);
    pending = [];
  }
  try {
    checkHiddenMurders();
  } catch (err) {
    console.log("Incidents: could not look for bodies,", err);
  }
  schedule();
}

// --- Rules ---

function evaluate(incident) {
  if (incident.committed)
    return ;
  const victim = victimOf(incident);

  if (incident.type === "murder" && victim?.script?.deathAttribution === "obvious") {
    commit(incident, "obvious", []);
    return ;
  }
  const witnesses = findCaringWitnesses(incident.actor, incident.spec, incident.victims);

  if (witnesses.length > 0) {
    // They saw the culprit, so they saw everything the culprit did lately
    pending.filter(other => other.actor === incident.actor)
           .forEach(other => commit(other, "witnessed", witnesses));
  }
}

function voidIncident(incident) {
  if (incident.committed)
    return ;
  pending = pending.filter(candidate => candidate !== incident);
  if (hideMurder(incident))
    return ;
  let why = "";

  try { why = ": " + explainWitnesses(incident.actor, incident.spec, incident.victims).join("; "); }
  catch (err) { why = " (" + err + ")"; }
  console.log("Incident", incident.id, incident.type, "went unnoticed and is voided" + why);
  voided.push({ id: incident.id, type: incident.type, why: why.replace(/^: /, "").split("; ").slice(0, 5).join("; ") });
  if (voided.length > maxVoided)
    voided.shift();
}

function commit(incident, reason, witnesses) {
  const cost     = costOf(incident);
  const obvious  = reason === "obvious";
  const previouslyCharged = incident.charged;
  const delta    = cost.severity - previouslyCharged;
  const faction  = incident.faction || (witnesses.find(w => w.getFactionName()) || { getFactionName: () => "" }).getFactionName();

  if (delta <= 0)
    return ;
  pending = pending.filter(candidate => candidate !== incident);
  if (!incident.committed) {
    recent.push(incident);
    if (recent.length > maxRecent)
      recent.shift();
  }
  incident.committed   = true;
  incident.committedAt = now();
  incident.charged     = cost.severity;

  // What an incident costs in total, minus what it already cost when it was still an assault
  const reputation = (obvious ? ObviousKillReputation : cost.reputation) - (incident.reputationCharged || 0);

  incident.reputationCharged = (incident.reputationCharged || 0) + reputation;
  // One ordinary incident never adds more heat than it takes to start a war on its own (see HeatCapPerIncident)
  const capped     = severity => obvious ? severity : Math.min(severity, HeatCapPerIncident);
  const heatDelta  = capped(cost.severity) - capped(previouslyCharged);
  const heat       = faction ? addHeat(faction, heatDelta) : { after: 0, tier: "none" };
  const effects    = faction ? respondToHeat(faction, incident.actor, heat.tier) : [];
  const unanswered = faction && isReported(heat.tier) && !effects.some(effect => effect.startsWith("guards-"));

  if (faction && reputation !== 0)
    game.dataEngine.addReputation(standingFaction(faction), reputation);
  // The victim of an assault is not a bystander: it is already fighting back, it has nothing to "witness"
  if (reason === "discovered")
    witnesses.forEach(finder => finder.script?.displayRandomTextBubble?.(foundBodyBubbles));
  else if (reason !== "victim" && reason !== "missed" && reason !== "caught" && reason !== "refused")
    reactWitnesses(witnesses, incident, heat.tier, unanswered);
  if (unanswered && holdGrudges(incident, witnesses))
    effects.push("grudges");
  announce(incident, reason, witnesses, faction, reputation, heat, effects);
}

// How witnesses react. Whether they warn you or fight you depends on the crime and on how hot the faction already is:
// - a witnessed murder always makes the witnesses personally hostile (a grudge), whatever the heat;
// - other crimes only do so once the heat reaches the "hunt" level; before that, they warn you and, if the level has guards that can be called, call them;
// - a crime that was reported while there are no guards to answer it (`unanswered`) is treated like a hunt.
function reactWitnesses(witnesses, incident, tier, unanswered = false) {
  const hostile = incident.type === "murder" || tier === "hunt" || tier === "war" || unanswered;
  const bubbles = guardsCanBeCalled() ? callForGuardsBubbles : witnessBubbles;

  witnesses.forEach(witness => {
    if (!witness.isAlive())
      return ;
    if (hostile) {
      turnOnCulprit(witness, incident.actor);
      if (courageOf(witness) >= CowardiceThreshold)
        witness.requireJoinCombat();
      else
        flee(witness, incident.actor);
    } else if (typeof witness.script?.displayRandomTextBubble === "function") {
      witness.script.displayRandomTextBubble(typeof witness.script.receiveAlarmSignal === "function" ? guardWarningBubbles : bubbles);
    }
  });
}

function isReported(tier) { return tier === "report" || tier === "hunt" || tier === "war" }

// Develop grudges in the witnesses and investigators of an incident, IF the faction is angry enough to have it reported.
function holdGrudges(incident, witnesses) {
  const actor = incident.actor;
  const concerned = new Set(incident.investigators.concat(investigators()));
  let any = false;

  witnesses.forEach(witness => concerned.delete(witness)); // already dealt with by reactWitnesses
  concerned.forEach(character => {
    const canTurnOnCulprit =    character.isAlive() && !character.unconscious
                             && !isInPlayerParty(character) && !character.isAlly(actor)
                             && character !== victimOf(incident)
                             && !character.hasGrudgeAgainst(actor);

    if (canTurnOnCulprit && isReported(getTier(getHeat(character.getFactionName())))) {
      turnOnCulprit(character, actor);
      any = true;
    }
  });
  return any || witnesses.some(witness => witness.isAlive());
}

function courageOf(character) {
  const value = character.script?.courage;

  return typeof value === "number" ? value : DefaultCourage;
}

// --- Body discovery ---

// Killing a "suspected" character (a merchant, an innkeeper) unseen is not free: somebody will find the body
// or miss the victim. Until then the murder is kept aside, neither charged nor forgotten.
function hideMurder(incident) {
  const victim = victimOf(incident);

  if (incident.type !== "murder" || !victim || victim.script?.deathAttribution !== "suspected" || victim.isAlive())
    return false;
  incident.victimName = victim.displayName;
  incident.victimPosition = { x: victim.position.x, y: victim.position.y, z: victim.floor || 0 };
  incident.levelName = level.name;
  hidden.push(incident);
  console.log("Incident", incident.id, "murder of", incident.victimName, "went unseen: waiting for the body to be found");
  return true;
}

// Somebody who could notice the corpse: not on the culprit's side, awake, caring about murders, close enough
// (their sight radius, like the field of view) and with a clear line of sight
function findBodyFinder(incident) {
  const victim = victimOf(incident);
  const at = incident.victimPosition;

  return level.find(object => object.getObjectType() === "Character").find(character => {
    return character !== victim && character !== incident.actor
        && !isInPlayerParty(character)
        && character.isAlive() && !character.unconscious
        && !character.isAlly(incident.actor) && !character.isEnemy(incident.actor)
        && !isEnemyOfAny(character, [victim])
        && caresAbout(character, "murder")
        && (character.floor || 0) === at.z
        && character.getDistance(at.x, at.y) <= 2 + (character.statistics?.perception || 5) * 3
        && character.hasLineOfSight(victim);
  });
}

function checkHiddenMurders() {
  hidden.slice().forEach(incident => {
    let finder = null;

    if (now() - incident.raisedAt >= SuspectedMissedAfterSeconds)
      return revealMurder(incident, "missed", []);
    if (incident.levelName !== level.name)
      return ;
    try { finder = findBodyFinder(incident); }
    catch (err) { return ; } // the body is gone (removed from the level): the victim will be missed instead
    if (finder)
      revealMurder(incident, "discovered", [finder]);
  });
}

function revealMurder(incident, reason, finders) {
  hidden = hidden.filter(candidate => candidate !== incident);
  commit(incident, reason, finders);
}

// The player served a sentence (behaviour/jail.mjs): the guards' factions forget the heat, short of a war
export function serveSentence(jail) {
  const factions = new Set(getGuards().map(guard => guard.getFactionName()).filter(faction => faction));

  (jail?.pardonedFactions || []).forEach(faction => factions.add(faction));
  factions.forEach(faction => {
    if (pardon(faction))
      game.log({ category: "alert", text: i18n.t("incidents.effects.pardoned", { faction: factionLabel(faction) }) });
  });
}

// The player is always told who noticed, what it cost, and what comes next
function announce(incident, reason, witnesses, faction, reputation, heat, effects) {
  const crime = i18n.t(`incidents.types.${incident.type}`);
  const params = {
    crime,
    faction: faction ? factionLabel(faction) : "",
    reputation: reputation > 0 ? `+${reputation}` : `${reputation}`,
    heat: Math.round(heat.after),
    victim: incident.victimName || victimOf(incident)?.displayName || ""
  };
  const names = witnesses.slice(0, maxNamedWitnesses).map(w => w.displayName);
  const others = witnesses.length - names.length;
  let key = `incidents.log.${reason}`;

  if (reason === "witnessed" || reason === "discovered") {
    params.witnesses = names.join(", ") + (others > 0 ? ` +${others}` : "");
    key = `incidents.log.${reason}` + (faction ? "" : "-no-faction");
  } else if (!faction) {
    key += "-no-faction";
  }
  game.log({ category: "alert", text: i18n.t(key, params) });
  effects.forEach(effect => game.log({ category: "alert", text: i18n.t(`incidents.effects.${effect}`, params) }));
}
