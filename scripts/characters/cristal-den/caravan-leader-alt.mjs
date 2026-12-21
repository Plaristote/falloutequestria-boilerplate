import {CharacterBehaviour} from "../character.mjs";
import Cohesion from "../components/combat/cohesion.mjs";
import {caravanMasterName, onCaravanLeaderDied} from "../../behaviour/cristal-den/caravanLeadership.mjs";

function caravanForceNextDestination(value) {
  const weekDay = game.timeManager.weekDay;
  const days = weekDay == 0 ? 1 : 9 - weekDay;
  const seconds = game.timeManager.secondsUntilTime({ days, hour: 23, minute: 59, second: 59 });
  game.setVariable("enforceNextCaravanAt", game.timeManager.getTimestamp() + seconds);
  game.setVariable("enforceNextCaravan", value);
}

function caravanForcedNextDestination() {
  const timestamp = game.getVariable("enforceNextCaravanAt", 0);

  if (timestamp > game.timeManager.getTimestamp())
    return game.getVariable("enforceNextCaravan");
  return null;
}

export default class extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.leaderCohesion = new Cohesion(this, { range: 5, teammates: 2 });
  }

  get cohesion() {
    return this.leaderCohesion;
  }

  cohesionTeam() {
    return level.find(object => object.type == "Character" && object.objectName.indexOf("caravan-escort") == 0);
  }

  get dialog() {
    if (game.script.caravan.hasCaravan)
      return null;
    return this.dialogName;
  }

  get dialogName() {
    return "cristal-den/caravan-leader-alt";
  }

  onDied() {
    if (this.model.objectName.indexOf(caravanMasterName) == 0)
      onCaravanLeaderDied();
    super.onDied();
  }

  get nextCaravanDestination() {
    // Thornhoof Caravan Quest handler for the first of the two caravan steps
    if (level.name == "steel-ranger-entrance") {
      const thornhoofCaravanQuest = game.quests.getQuest("thornhoof/caravan");
      if (thornhoofCaravanQuest?.script?.caravanInProgress)
        return "thornhoof";
    }

    // On departure from Crystal Den
    if (level.name == "cristal-den-entrance") {
      const step = Math.floor(game.timeManager.day / 7);
      const candidates = ["junkville", "hillburrow", "steel-ranger-bunker"];
      if (game.hasVariable("thornhoofCaravanEnabled"))
        candidates.push("thornhoof");
      return caravanForcedNextDestination() || candidates[step] || "junkville";
    }

    // On departure from anywhere else
    return "cristal-den";
  }

  set nextCaravanDestination(value) {
    caravanForceNextDestination(value);
  }

  startGhoulHunterExpedition() {
    game.script.ghoulHunterExpedition.startExpedition(
      game.worldmap.getCurrentCity().name
    );
  }

  startCaravan() {
    game.script.caravan.startCaravan(
      game.worldmap.getCurrentCity().name,
      this.nextCaravanDestination
    );
  }
}
