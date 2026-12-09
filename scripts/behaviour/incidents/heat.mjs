import {callGuards, AlarmLevel} from "../../characters/components/alarm.mjs";
import {getCallableGuards} from "./guards.mjs";
import {canArrest} from "../jail.mjs";
import {HeatDecayPerDay, SecondsPerDay, HeatTiers} from "./config.mjs";
import {heatSources} from "../diplomacyGroups.mjs";
import {standingFaction} from "./standing.mjs";

const heatKey     = faction => `heat:${faction}`;
const heatTimeKey = faction => `heatAt:${faction}`;
const warKey      = faction => `heatWar:${faction}`;

function now() {
  return game.timeManager.getTimestamp();
}

// Heat a faction holds itself, after decay
function ownHeat(faction) {
  if (!faction || !game.hasVariable(heatKey(faction)))
    return 0;
  const elapsed = Math.max(0, now() - game.getVariable(heatTimeKey(faction), now()));
  const decayed = game.getVariable(heatKey(faction)) - HeatDecayPerDay * elapsed / SecondsPerDay;

  return Math.max(0, decayed);
}

// Current heat of a faction: its own, or the heat of a faction it stands with if that is higher. Heat with the
// crystal den is heat with the potioks, and so with the hillburrow potioks (see behaviour/diplomacyGroups.mjs).
export function getHeat(faction) {
  faction = standingFaction(faction);
  return heatSources(faction).reduce((highest, source) => Math.max(highest, ownHeat(source)), ownHeat(faction));
}

function setHeat(faction, value) {
  game.setVariable(heatKey(faction), value);
  game.setVariable(heatTimeKey(faction), now());
}

export function getTier(heat) {
  if (heat >= HeatTiers.war)    return "war";
  if (heat >= HeatTiers.hunt)   return "hunt";
  if (heat >= HeatTiers.report) return "report";
  if (heat >= HeatTiers.watch)  return "watch";
  return "none";
}

// Adds heat to a faction and returns {before, after, tier}. The faction holds it itself: pardoning the faction it
// inherits from clears what it inherited, not what was done to it directly.
export function addHeat(faction, amount) {
  const before = getHeat(faction);

  faction = standingFaction(faction);
  if (faction && amount > 0)
    setHeat(faction, Math.min(ownHeat(faction) + amount, 2 * HeatTiers.war));
  const after = getHeat(faction);

  return { before, after, tier: getTier(after) };
}

const tierRanks = ["none", "watch", "report", "hunt", "war"];
const higherTier = (a, b) => tierRanks.indexOf(a) >= tierRanks.indexOf(b) ? a : b;

// Applies the consequences a heat level calls for. Returns the list of what happened, for the logger.
// The guards that hear about it are those of the level, whatever their faction, when the faction the crime is
// charged to is hot enough; but also those whose own faction is hot enough, which is how the guards of a faction
// that stands with the victim's (hillburrow-potioks with hillburrow) go after the player too.
export function respondToHeat(faction, actor, tier) {
  const effects = [];

  if (tier === "report" || tier === "hunt" || tier === "war" || getCallableGuards().length > 0) {
    const arresting = [];
    const shooting = [];

    getCallableGuards().forEach(guard => {
      const guardTier = higherTier(tier, getTier(getHeat(guard.getFactionName?.())));

      if (guardTier === "report" || guardTier === "hunt" || guardTier === "war") {
        // With a jail, guards arrest all the way up to the "hunt" tier; shooting is for wars and for towns without one
        const arrest = guardTier === "report" || (guardTier === "hunt" && canArrest());

        (arrest ? arresting : shooting).push(guard);
      }
    });
    if (arresting.length > 0) {
      callGuards({ groups: [], objects: arresting }, actor, AlarmLevel.Arrest);
      effects.push("guards-searching");
    }
    if (shooting.length > 0) {
      callGuards({ groups: [], objects: shooting }, actor, AlarmLevel.ShootOnSight);
      effects.push("guards-hunting");
    }
  }
  if (tier === "war" && !game.hasVariable(warKey(faction))) {
    game.setVariable(warKey(faction), 1);
    game.diplomacy.setAsEnemy(true, "player", faction);
    effects.push("war");
  }
  return effects;
}

// Lets a faction forgive (used by fines and quests): lowers heat, drops the war flag if heat falls below war
export function reduceHeat(faction, amount) {
  faction = standingFaction(faction);
  setHeat(faction, Math.max(0, ownHeat(faction) - amount));
}

// A served sentence wipes the slate clean, unless things went as far as war. Returns whether it did.
export function pardon(faction) {
  if (!faction || getTier(getHeat(faction)) === "war")
    return false;
  setHeat(standingFaction(faction), 0);
  return true;
}
