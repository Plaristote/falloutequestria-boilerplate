// Tunable numbers of the incident system. All of them are first guesses to adjust in playtests.

// What the engine says about an attack, as bit flags: the third argument of `onAttacked(dealer, damage, flags)`.
// Keep in sync with Character::AttackFlag in engine/src/game/character.h.
export const AttackFlags = {
  Lethal:     1, // the hit killed the victim
  Sanctioned: 2, // damage scripted by the game itself (takeSanctionedDamage): not an act of the dealer
  WasHostile: 4  // the victim already considered the dealer an enemy before the hit
};

export const hasAttackFlag = (flags, flag) => (flags & flag) !== 0;

// What an incident is worth.
//   severity:   what a committed incident adds to the heat of the victim's faction (0-100 scale, murder = 100)
//   threshold:  the lowest effective lawfulness a witness needs to care about it (see witness.mjs)
//   reputation: what a committed incident costs with the victim's faction
//   forgivable: false when a good reputation with the witness' faction must not make it shrug (see witness.mjs).
//               Only murder is like that: assaults and explosions are forgiven to those the witness likes.
export const IncidentTypes = {
  assault:   { severity: 25,  threshold: 10, reputation: -30 },
  murder:    { severity: 100, threshold: 0,  reputation: -75, forgivable: false },
  lockpick:  { severity: 15,  threshold: 15, reputation: -4 },
  theft:     { severity: 15,  threshold: 15, reputation: -20 },
  fence:     { severity: 25,  threshold: 15, reputation: -5 },
  trespass:  { severity: 25,  threshold: 10, reputation: -10 },
  forbidden: { severity: 25,  threshold: 0,  reputation: -25, forgivable: false }, // objects with interactionIsCrime = true
  explosion: { severity: 30,  threshold: 0,  reputation: -10, victimSeverity: 10, victimReputation: -30, propertySeverity: 10, propertyReputation: -10 }
};

// How long after closing time a shop stays merely closed (the owner says so) before staying inside is trespassing
export const TrespassGraceSeconds = 60 * 60;

// Killing someone whose script says deathAttribution = "obvious" always commits, and costs this much more
export const ObviousKillReputation = -50;

// Default of `lawfulness` on characters: just above the lockpicking threshold (15), so an ordinary citizen
// objects to picking an owned lock.
export const DefaultLawfulness = 16;

// Reputation makes witnesses lenient (or touchy): every `ReputationPerLawfulnessPoint` reputation points
// the player has with a witness' faction forgives one point of lawfulness, up to `MaxLeniency` either way.
export const ReputationPerLawfulnessPoint = 10;
export const MaxLeniency = 30;

// Heat is kept per faction and fades with world time
export const HeatDecayPerDay = 10;
export const SecondsPerDay   = 24 * 60 * 60;

// What the world does at each heat level (see heat.mjs)
export const HeatTiers = {
  watch:  10, // witnesses warn the player
  report: 25, // guards of the faction go looking for the player to arrest them
  hunt:   60, // guards shoot on sight, witnesses turn hostile
  war:    100 // the whole faction turns hostile
};

// A single ordinary incident can push heat up to this much without starting a war on its own: one witnessed
// murder is a manhunt, a second one is a war. Obvious kills (guards, leaders) are not capped.
export const HeatCapPerIncident = HeatTiers.war - 1;

// How many checks (see TickDelay) an incident nobody noticed stays open before it is voided, when there is no combat
// going on. Combat keeps incidents open until it ends. Counted in checks rather than world seconds, so that it does
// not depend on how fast the clock runs inside a level.
export const CommitWindowTicks = 3;

// Task delay (ms) between two checks of the pending incidents
export const TickDelay = 2000;

// A committed assault stays "open" for this long (world seconds): if the victim then dies, it is upgraded to a murder
// instead of being charged twice.
export const EscalationWindowSeconds = 10 * 60;

// --- Noise (see noise.mjs) ---
// How far (in tiles) an act can be heard. Weapons can provide their own `noiseRange`.
export const NoiseRanges = {
  firearm: 25,
  other: 6,
  explosion: 30,
  lockpick: { success: 2, failure: 5, criticalFailure: 10 },
  theft: 2
};

// The culprit's sneak skill (0-100) shrinks the noise it makes by up to this share. Critical failures ignore it.
export const SneakNoiseReduction = 0.3;

// Walls and doors muffle: a listener without line of sight hears as if it was this much farther away. So does
// a listener on another floor. (The plan was to measure the walkable path; scripts cannot ask for one yet.)
export const MuffledDistanceFactor = 1.5;
export const OtherFloorDistanceFactor = 2;

// A noise is remembered this long (ms, real time) so that the incident it belongs to, raised just after
// (a shot, then the hit), can pick it up.
export const NoiseMemoryMs = 1500;

// --- Investigation (see awareness.mjs) ---
export const InvestigationReach = 3;          // how close (tiles) the curious get to the source of the noise
export const InvestigationWaitSeconds = 4;    // how long they look around once there
export const InvestigationTimeout = 40000;    // task delay after which an investigation is given up
export const MaxPendingTicks = 30;            // an incident with investigators on the way is voided after that many checks anyway

// --- Temperament (see `courage` in characters/character.mjs) ---
export const DefaultCourage = 50;
export const CowardiceThreshold = 30;   // below this, a witness runs away instead of joining the fight
export const FleeDistance = 12;         // tiles
export const FleeWaitSeconds = 8;       // how long it stays away before going back to what it was doing

// --- Body discovery (see index.mjs) ---
// A "suspected" victim killed unseen is charged to the player when somebody who cares finds the body or, failing
// that, when it has been missing this long (game seconds).
export const SuspectedMissedAfterSeconds = 6 * 3600;

// --- Forbidden skills (see preview.mjs) ---
// Skills that are a crime when used on what is not yours. The noise hint is shown while one of them is the active
// skill. A level script can say otherwise with `get forbiddenSkills() { return [...]; }` (a lawless level: `[]`).
export const DefaultForbiddenSkills = ["lockpick", "steal"];

export function forbiddenSkills() {
  const skills = level.script?.forbiddenSkills;

  return Array.isArray(skills) ? skills : DefaultForbiddenSkills;
}

// --- Caught stealing (see index.mjs) ---
// A character who catches the player stealing from them (a failed steal check) warns them, then turns on them.
// They put up with `TheftAttemptsBase` failed attempts (so they attack on the second), one more per tier of reputation
// the player has with their faction, one less per negative tier: a disliked player is attacked on the first failure,
// without a warning. At least one attempt is always allowed.
export const TheftAttemptsBase = 2;
// Failed attempts are forgotten after this long (game seconds)
export const TheftAttemptMemorySeconds = 6 * 3600;

// The tiers of the Reputation tab (ReputationPane.qml reputationCategory): neutral -24..24 is 0, liked is +1, liked+ +2,
// liked++ +3, max +4, and the same, negative, for disliked, disliked+, disliked++ and min.
export function reputationTier(value) {
  const magnitude = Math.abs(value);
  const tier = magnitude < 25 ? 0 : magnitude < 100 ? 1 : magnitude < 150 ? 2 : magnitude < 200 ? 3 : 4;

  return value < 0 && tier > 0 ? -tier : tier;
}

export function theftAttemptsAllowed(reputation) {
  return Math.max(1, TheftAttemptsBase + reputationTier(reputation));
}

// --- Stolen goods (see stolen.mjs) ---
// How long (game seconds) what the player took stays marked as stolen. After that, nobody can tell.
export const StolenMarkSeconds = 3 * SecondsPerDay;

// --- Jails (see behaviour/jail.mjs) ---
// How long (game minutes) the sentence is: at least this, plus this for each point of heat the region's factions hold
export const SentenceMinutesBase = 4 * 60;
export const SentenceMinutesPerHeat = 12;
export const SentenceMinutesMax = 3 * 24 * 60;

export function sentenceMinutes(heat) {
  return Math.round(Math.min(SentenceMinutesMax, SentenceMinutesBase + SentenceMinutesPerHeat * Math.max(0, heat)));
}
