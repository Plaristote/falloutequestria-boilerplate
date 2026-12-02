import {getValueFromRange} from "behaviour/random.mjs";
import {RandomEncounterComponent} from "./randomEncounters.mjs";
import {getHeat, getTier, addHeat as incidentsAddHeat} from "./behaviour/incidents/heat.mjs";
import {preview} from "./behaviour/incidents/preview.mjs";
import {debugSnapshot} from "./behaviour/incidents/index.mjs";

export class Game extends RandomEncounterComponent {
  // BEGIN Heat/Incident
  getHeatTier(faction) {
    return getTier(getHeat(faction));
  }

  addHeat(faction, amount) {
    return incidentsAddHeat(faction, amount);
  }

  getHeatTiers() {
    const tiers = {};

    try {
      game.dataEngine.getFactionList().forEach(faction => {
        const tier = getTier(getHeat(faction));

        if (tier !== "none")
          tiers[faction] = tier;
      });
    } catch (err) { /* no faction list */ }
    return JSON.stringify(tiers);
  }

  getIncidentPreview(request) {
    try {
      const result = preview(JSON.parse(request));

      return result ? JSON.stringify(result) : "";
    } catch (err) {
      console.log("getIncidentPreview:", err);
      return "";
    }
  }

  getLevelHeat() {
    const faction = level.script?.faction;
    const value = faction ? getHeat(faction) : 0;

    return value > 0 ? JSON.stringify({ faction, value: Math.round(value), tier: getTier(value) }) : "";
  }

  getIncidentDebug() {
    try {
      return JSON.stringify(debugSnapshot());
    } catch (err) {
      return "";
    }
  }
  // END Heat/Incident
}
