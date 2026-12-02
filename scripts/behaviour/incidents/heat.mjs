import {callGuards, AlarmLevel} from "../../characters/components/alarm.mjs";
import {getCallableGuards} from "./guards.mjs";
import {canArrest} from "./jail.mjs";
import {HeatDecayPerDay, SecondsPerDay, HeatTiers} from "./config.mjs";

const heatKey     = faction => `heat:${faction}`;
const heatTimeKey = faction => `heatAt:${faction}`;
const warKey      = faction => `heatWar:${faction}`;

function now() {
  return game.timeManager.getTimestamp();
}

// Current heat of a faction, after decay
export function getHeat(faction) {
  if (!faction || !game.hasVariable(heatKey(faction)))
    return 0;
  const elapsed = Math.max(0, now() - game.getVariable(heatTimeKey(faction), now()));
  const decayed = game.getVariable(heatKey(faction)) - HeatDecayPerDay * elapsed / SecondsPerDay;

  return Math.max(0, decayed);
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

// Adds heat to a faction and returns {before, after, tier}
export function addHeat(faction, amount) {
  const before = getHeat(faction);
  const after  = Math.min(before + Math.max(0, amount), 2 * HeatTiers.war);

  if (faction && amount > 0)
    setHeat(faction, after);
  return { before, after, tier: getTier(after) };
}

// Applies the consequences a heat level calls for. Returns the list of what happened, for the logger.
export function respondToHeat(faction, actor, tier) {
  const effects = [];

  if (tier === "report" || tier === "hunt" || tier === "war") {
    const guards = getCallableGuards();

    if (guards.length > 0) {
      // With a jail, guards arrest all the way up to the "hunt" tier; shooting is for wars and for towns without one
      const arrest = tier === "report" || (tier === "hunt" && canArrest());

      callGuards({ groups: [], objects: guards }, actor, arrest ? AlarmLevel.Arrest : AlarmLevel.ShootOnSight);
      effects.push(arrest ? "guards-searching" : "guards-hunting");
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
  setHeat(faction, Math.max(0, getHeat(faction) - amount));
}

// A served sentence wipes the slate clean, unless things went as far as war. Returns whether it did.
export function pardon(faction) {
  if (!faction || getTier(getHeat(faction)) === "war")
    return false;
  setHeat(faction, 0);
  return true;
}
