import {getValueFromRange} from "./behaviour/random.mjs";
import {skillCheck} from "./cmap/helpers/checks.mjs";
import OutdoorsCheck from "./worldmap/outdoorsCheck.mjs";
import {generateHostileEncounter} from "./worldmap/hostileEncounters.mjs";
import {generateEncounterLevel} from "./worldmap/encounterLevels.mjs";
import goldenHerdWarParty from "./worldmap/goldenHerdWarParty.mjs";
import {isHerdUndefeated} from "./quests/thornhoof/herdState.mjs";
import {onSpecialEncounterOccured, availableSpecialEncounters} from "./worldmap/specialEncounters.mjs";

const RandomEncounterChart = {
  None:     0,
  Friendly: 1,
  Hostile:  2,
  Special:  3,
  Dungeon:  4
};

function encounterTitleForParties(parties) {
  let title = '';

  for (let i = 0 ; i < parties.length ; ++i) {
    if (i > 0) {
      if (i + 1 >= parties.length)
        title += i18n.t("randomEncounters.and")
      else
        title += ", ";
    }
    title += i18n.t(`randomEncounters.names.${parties[i].name}`);
  }
  return title;
}

export class RandomEncounterComponent {
  constructor() {
    this.outdoorElapsedTime = 0;
  }

  outdoorsTick(minutes) {
    this.outdoorElapsedTime += minutes;
    if (this.outdoorElapsedTime >= 30) {
      this.randomEncounterTrigger();
      this.outdoorElapsedTime = 0;
    }
  }

  randomEncounterTrigger() {
    if (!game.worldmap.getCurrentCity()) {
      switch (this.randomEncounterCheck()) {
      case RandomEncounterChart.Friendly:
        this.triggerFriendlyEncounter();
        break ;
      case RandomEncounterChart.Hostile:
        this.triggerHostileEncounter();
        break ;
      case RandomEncounterChart.Special:
        if (this.availableSpecialEncounters().length > 0) {
          this.triggerSpecialEncounter();
          break ;
        }
        // falls through: no special encounter available, treated as a dungeon roll
      case RandomEncounterChart.Dungeon:
        console.log("/!!\\ FOUND A DUNGEON (none implemented yet though)");
        break ;
      }
    }
  }

  randomEncounterCheck() {
    const roll = getValueFromRange(0, 15000);
    const hostileProbabilities = this.hostileEncounterProbabilities();

    console.log("encounter roll", roll);
    if (roll == 42)
      return RandomEncounterChart.Special;
    else if (roll >= 100 && roll <= 115)
      return RandomEncounterChart.Dungeon;
    else if (roll >= hostileProbabilities[0] && roll <= hostileProbabilities[1])
      return RandomEncounterChart.Hostile;
    else if (roll >= 14900)
      return RandomEncounterChart.Friendly;
    return RandomEncounterChart.None;
  }

  hostileEncounterProbabilities() {
    const zones = game.worldmap.getCurrentZones();
    if (zones.indexOf("golden-horde-siege") >= 0 && isHerdUndefeated())
      return [3200, 6800];
    else if (zones.indexOf("capital-surroundings") >= 0)
      return [3200, 4500];
    return [3200, 4000];
  }

  hostileEncounterTruceDuration() {
    const zones = game.worldmap.getCurrentZones();
    let hours = 12;
    if (zones.indexOf("golden-horde-siege") >= 0 && isHerdUndefeated())
      hours = 3;
    else if (zones.indexOf("capital-surroundings") >= 0)
      hours = 8;
    return 60 * 60 * hours;
  }

  triggerHostileEncounter() {
    const parties = generateHostileEncounter();
    const lastTimestamp = game.getVariable("lastHostileEncounter", 0);

    if (game.timeManager.getTimestamp() - lastTimestamp < this.hostileEncounterTruceDuration()) {
      console.log("RandomEncounters: triggerHostileEncounter has been caught trying to harass the player. Canceled.");
      return ;
    } else {
      console.log("RandomEncounters: allowed:", game.timeManager.getTimestamp(), '-', lastTimestamp, '<', this.hostileEncounterTruceDuration());
    }
    game.setVariable("lastHostileEncounter", game.timeManager.getTimestamp());
    if (parties.length > 0) {
      const level     = generateEncounterLevel();
      const avoidable = new OutdoorsCheck(game.playerParty, parties);

      avoidable.run();
      game.randomEncounters.prepareEncounter(level, {
        "optional": avoidable.success,
        "title":    encounterTitleForParties(parties),
        "parties":  parties
      });
    } else {
      console.log("RandomEncounters: failed to trigger hostile encounter, could not generate a hostile CharacterParty");
    }
  }

  triggerFriendlyEncounter() {
    const desertMaps = ["random-desert-cabin"];
    const candidateMaps       = desertMaps;
    const mapRoll             = getValueFromRange(0, candidateMaps.length - 1);

    game.randomEncounters.prepareEncounter(candidateMaps[mapRoll], {
      "optional": true,
      "title": i18n.t(`worldmap.places.${candidateMaps[mapRoll]}`)
    });
  }

  triggerSpecialEncounter() {
    const candidates = availableSpecialEncounters();
    const index = Math.round(Math.random() * candidates.length);
    const encounter = candidates[index];

    if (!encounter) return false;
    onSpecialEncounterOccured(encounter);
    if (encounter.persistent) {
      const city = game.worldmap.createCity(encounter.level);
      city.level = encounter.level;
      city.position.x = game.worldmap.currentPosition.x;
      city.position.y = game.worldmap.currentPosition.y;
      city.size = 25;
      game.switchToLevel(encounter.level);
    } else {
      game.randomEncounters.prepareEncounter(encounter.level, {
        optional: false, title: encounter.level
      });
    }
    return true;
  }
}

export class RandomEncounterComponentWithQuestsEvents extends RandomEncounterComponent {
  outdoorsTick(minutes) {
    if (game.getVariable("enable-encounters") == true && this.shouldForceGoldenHerdEncounter())
      return this.triggerGoldenHerdEncounter();
    return super.outdoorsTick(minutes);
  }

  shouldForceGoldenHerdEncounter() {
    return !game.hasVariable("goldenHerdSiegeContact")
        && isHerdUndefeated()
        && !game.worldmap.getCurrentCity()
        && game.worldmap.getCurrentZones().indexOf("golden-horde-siege") >= 0;
  }

  triggerGoldenHerdEncounter() {
    const parties = [goldenHerdWarParty(6)];
    const avoidable = new OutdoorsCheck(game.playerParty, parties);

    game.setVariable("goldenHerdSiegeContact", 1);
    game.setVariable("lastHostileEncounter", game.timeManager.getTimestamp());
    avoidable.run();
    game.randomEncounters.prepareEncounter(generateEncounterLevel(), {
      "optional": avoidable.success,
      "title":    encounterTitleForParties(parties),
      "parties":  parties
    });
  }
}
