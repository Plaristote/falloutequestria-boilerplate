import {RandomEncounterComponentWithQuestsEvents} from "./randomEncounters.mjs";
import Caravan from "./caravan.mjs";
import GhoulHunterExpedition from "./behaviour/cristal-den/ghoulHunterExpedition.mjs";
import SlaveConvoy from "./behaviour/cristal-den/slaveConvoy.mjs";
import cristalDenPatrol from "./behaviour/cristal-den/copper-patrol.mjs";
import rangerColumn from "./behaviour/thornhoof/rangerColumn.mjs";
import {getValueFromRange} from "./behaviour/random.mjs";
import makeEndGameSlides from "./slides/endGame.mjs";
import {applyDiplomacyGroups} from "./behaviour/diplomacyGroups.mjs";
import {getHeat, getTier, addHeat as incidentsAddHeat} from "./behaviour/incidents/heat.mjs";
import {preview} from "./behaviour/incidents/preview.mjs";
import {debugSnapshot, onStolenGoodsOffered as incidentGoodsOffered} from "./behaviour/incidents/index.mjs";
import {onItemLooted as incidentItemLoot} from "./behaviour/incidents/stolen.mjs";
import {runHook} from "./cmap/helpers/perkHooks.mjs";

function contains(array, faction1, faction2) {
  return array.indexOf(faction1) >= 0 && array.indexOf(faction2) >= 0;
}

export default class extends RandomEncounterComponentWithQuestsEvents {
  constructor(model) {
    super(model);
    this.caravan = new Caravan;
    this.ghoulHunterExpedition = new GhoulHunterExpedition;
    this.slaveConvoy = new SlaveConvoy;
  }

  get rathianIntroduced() { return game.hasVariable("rathianIntroduced"); }
  set rathianIntroduced(value) { game.setVariable("rathianIntroduced", value); }
  get rathianTrack() { return game.hasVariable("rathianTrack"); }
  set rathianTrack(value) { game.setVariable("rathianTrack", value); }

  get activeCaravans() {
    return [this.caravan, this.ghoulHunterExpedition, this.slaveConvoy, cristalDenPatrol(), rangerColumn()]
      .filter(caravan => caravan.hasCaravan);
  }
  get activeProcesses() {
    return this.activeCaravans;
  }

  outdoorsTick(minute) {
    if (this.rathianTrack)
      game.quests.getQuest("stable-103/rathian").script.updateRathianTrack();
    if (game.hasVariable("resonatorBearings"))
      game.quests.getQuest("thornhoof/resonator").script.updateBearings();
    if (this.activeCaravans.length > 0)
      return ;
    super.outdoorsTick(minute);
  }

  onLoaded() {
    this.activeProcesses.forEach(controller => controller.onGameLoaded());
  }

  onLevelChanged() {
    if (game.level && game.player)
      runHook(game.player, "onLevelChanged");
    if (game.level && game.worldmap.getCurrentCity())
      game.playerParty.list.forEach(member => member.script?.scheduleCityRemark?.());
  }

  onExitingLevel() {
    this.activeProcesses.forEach(controller => controller.onExitingLevel());
  }

  diplomacyUpdate(factions, hostility) {
    console.log("diplomacyUpdate", factions, ", hostility=", hostility);
    applyDiplomacyGroups(factions, hostility);
  }

  // BEGIN Stolen Item Marking and Trading
  onItemLooted(container, user, item) {
    try {
      incidentItemLoot(container, user, item);
    } catch (err) {
      console.log("onItemLooted:", err);
    }
  }

  onStolenGoodsOffered(npc, inventory) {
    try {
      return incidentGoodsOffered(npc, inventory);
    } catch (err) {
      console.log("onStolenGoodsOffered:", err);
      return false;
    }
  }
  // END Stolen Item Marking and Trading

  // BEGIN Heat/Incidents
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
  // END Heat/Incidents

  enableEncounters() {
    console.log("NOW ENABLING ECOUERs");
    game.setVariable("enable-encounters", true);
  }

  randomEncounterTrigger() {
    if (game.getVariable("enable-encounters") === true) {
      if (this.rathianIntroduced)
        super.randomEncounterTrigger();
      else
        this.randomIntroduceRathian();
    } else {
      console.log("randomEncounterTrigger: encounters disabled");
    }
  }

  randomIntroduceRathian() {
    const minDelay = 60 * 60 * 12 * 1;
    const minStartAt = game.getVariable("startedAt") + minDelay;

    if (game.timeManager.getTimestamp() > minStartAt) {
      this.rathianIt = this.rathianIt ? this.rathianIt + 1 : 1;
      if (getValueFromRange(this.rathianIt, 10) >= 8)
        this.introduceRathian();
    }
  }

  introduceRathian() {
    if (!game.worldmap.getCurrentCity()) {
      this.rathianIntroduced = true;
      game.worldmap.paused = true;
      game.setVariable("rathianIntroduced", true);
      game.randomEncounters.prepareEncounter("rathian-meeting", {
        "optional": false,
        "title": i18n.t("encounters.ambush"),
      });
    }
  }

  getEndGameSlides() {
    return makeEndGameSlides();
  }
  
  isMainQuestDone() {
    return false;
  }
}
