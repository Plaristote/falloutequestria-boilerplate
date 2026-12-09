import DialogHelper from "./helpers.mjs";
import {imprisonPlayer} from "../behaviour/jail.mjs";
import {recentIncidents} from "../behaviour/incidents/index.mjs";
import {reduceHeat} from "../behaviour/incidents/heat.mjs";
import {IncidentTypes} from "../behaviour/incidents/config.mjs";
import {skillCheck} from "../cmap/helpers/checks.mjs";
import {hasPerk} from "../cmap/helpers/perkHooks.mjs";

// A bluff must beat 60 plus the severity the crime was charged
const BluffDifficultyBase = 60;
const GenericCrimeSeverity = 25;

export default class extends DialogHelper {
  constructor(dialog) {
    super(dialog);
  }

  surrender() {
    if (!imprisonPlayer())
      this.resistArrest();
  }

  resistArrest() {
    const guard = this.dialog.npc;

    guard.setAsEnemy(this.dialog.player);
    guard.requireJoinCombat();
  }

  get crime() {
    const crimes = recentIncidents().filter(incident => incident.actor === game.player && !incident.bluffed);

    return crimes.length > 0 ? crimes.reduce((last, incident) => incident.committedAt >= last.committedAt ? incident : last) : null;
  }

  get bluffedCount() {
    return this.dialog.npc.getVariable("bluffed", 0);
  }

  set bluffedCount(value) {
    this.dialog.npc.setVariable("bluffed", value);
  }

  get maxBluffs() {
    return 9999;
  }

  canBluff() {
    return hasPerk(game.player, "bluff-master") && this.bluffedCount < this.maxBluffs;
  }

  bluffText() {
    const type = this.crime?.type;

    return this.dialog.t(`bluff-${IncidentTypes[type] ? type : "generic"}`);
  }

  bluff() {
    const crime = this.crime;
    const severity = crime ? crime.charged : GenericCrimeSeverity;

    this.bluffedCount++;
    if (!skillCheck(game.player, "speech", { target: BluffDifficultyBase + severity }))
      return "bluff-failed";
    if (crime) {
      crime.bluffed = true;
      reduceHeat(crime.faction, crime.charged);
    }
    return "bluff-success";
  }
}
