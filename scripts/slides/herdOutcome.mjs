// How the Golden Herd plot ends, from the state of the game when the credits roll. Rules are checked from the top:
//
//   stormhide-sentinel : Stormhide holds Sentinel (Rathian left in his cell, imprint untouched, Herd undefeated)
//   crushed            : somebody else holds Sentinel and the Herd is undefeated: Sentinel breaks it
//   sentinel           : somebody else holds Sentinel and the Herd is beaten: the Sentinel slides say it all
//   peace              : the Herd was vanquished or talked into leaving
//   sack               : Herd undefeated, Stormhide dead: Junkville, Hillburrow and Crystal Den are sacked
//   conquest-peaceful  : Herd undefeated, Stormhide alive, Bibin rules: Crystal Den opens its gates
//   conquest-force     : Herd undefeated, Stormhide alive, Bibin does not rule: Crystal Den is taken by force
//
// In every case but the last four, the towns' own slides tell their story as usual.
import * as Herd from "../quests/thornhoof/herdState.mjs";
import * as Lore from "../quests/stable-103/sentinelLore.mjs";
import {DealWithRathian} from "../characters/rathian/flags.mjs";
import {getBibinState} from "./cristalDenState.mjs";

const sentinelHolders = ["sentinel-rathian", "sentinel-overmare", "sentinel-player"];

function isRathianLockedInHerdCamp() {
  const quest = Lore.getRathianQuest();
  const rathian = game.getCharacter("rathian");

  if (!quest || !rathian || !rathian.isAlive() || !quest.isObjectiveCompleted("dealWithRathian"))
    return false;

  const flag = rathian.getVariable("dealWithRathian", 0);

  return !game.hasVariable("rathianBetrayedAtStable")
      && (flag & DealWithRathian.LeaveBehind) > 0
      && (flag & (DealWithRathian.CellOpened | DealWithRathian.LeftWithPlayer | DealWithRathian.GaveUpSentinel)) == 0;
}

export function doesStormhideHoldSentinel() {
  return Herd.isHerdUndefeated() && Herd.isStormhideAlive()
      && !sentinelHolders.includes(game.getVariable("gameEnding", null))
      && !Lore.isSentinelResolved()
      && isRathianLockedInHerdCamp();
}

export function getHerdOutcome() {
  const undefeated = Herd.isHerdUndefeated();

  if (doesStormhideHoldSentinel())
    return "stormhide-sentinel";
  if (sentinelHolders.includes(game.getVariable("gameEnding", null)))
    return undefeated ? "crushed" : "sentinel";
  if (!undefeated)
    return "peace";
  if (!Herd.isStormhideAlive())
    return "sack";
  return getBibinState().bibinRules ? "conquest-peaceful" : "conquest-force";
}

// The towns of the Crystal Wasteland do not live on as usual
export function isWastelandConquered(outcome = getHerdOutcome()) {
  return ["stormhide-sentinel", "sack", "conquest-peaceful", "conquest-force"].includes(outcome);
}
