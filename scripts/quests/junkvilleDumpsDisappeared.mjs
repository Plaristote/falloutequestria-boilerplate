import {QuestHelper, requireQuest, QuestFlags} from "./helpers.mjs";

const captiveCount = 3;
const questName = "junkvilleDumpsDisappeared";

function hasQuest() { return game.quests.hasQuest(questName); }
function getQuest() { return game.quests.getQuest(questName); }

export function startLookingForDisappearedPonies() {
  return requireQuest(questName);
}

export function isLookingForDisappearedPonies() {
  let result = false;
  if (hasQuest())
    result = !getQuest().script.captiveFound();
  console.log(questName, "-> isLookingForDisappearedPonies?", result);
  return result;
}

export function hasFoundDisappearedPonies() {
  let result = false;
  result = hasQuest() && getQuest().script.captiveFound();
  console.log(questName, "-> hasFoundDisappearedPonies?", result);
  return result;
}

export function onDisappearedPoniesFound() {
  requireQuest(questName, QuestFlags.HiddenQuest).completeObjective("find-disappeared");
  console.log(questName, "-> onDisappearedPoniesFound");
}

export function authorizeCaptiveRelease() {
  const quest = requireQuest("junkvilleDumpsDisappeared");
  quest.setVariable("authorizeCaptiveRelease", true);
}

export function captiveReleaseAuthorized() {
  const quest = getQuest();
  const result = quest && quest.getVariable("authorizeCaptiveRelease") === true;
  console.log(questName, "-> captiveReleaseAuthorized", result);
  return result;
}

export function areCaptorsDead() {
  return game.hasVariable("junkvilleDogsWipedOut");
}

export function areDogsHostile() {
  return game.diplomacy.areEnemies("player", "diamond-dogs");
}

/*
- "freed":        the scavengers made it home
- "dead":         they all died, their captors are still around
- "dead-avenged": they all died, and so did their captors
- "unknown":      the player hasn't found them
- "settled":      the captors are dead: the scavengers only need to be told to leave
- "hostile":      still held, and the player and the pack are enemies
- "released":     the pack agreed to let them go, but they are still down there
- "ransom":       still held, the pack has asked for supplies
- "no-demand":    still held, the player hasn't heard what the pack wants
*/
export function scavengerSituation() {
  const quest = getQuest();

  if (!quest)
    return "unknown";
  if (quest.isObjectiveCompleted("save-captives"))
    return "freed";
  if (quest.script.captiveAllDead())
    return areCaptorsDead() ? "dead-avenged" : "dead";
  if (!quest.script.captiveFound())
    return "unknown";
  if (areCaptorsDead())
    return "settled";
  if (areDogsHostile())
    return "hostile";
  if (captiveReleaseAuthorized())
    return "released";
  return quest.script.ransomActive ? "ransom" : "no-demand";
}

export function enableScavengerRansom(mode) {
  getQuest().setVariable("ransom", mode);
}

export function skipScavengerRansom() {
  getQuest().setVariable("ransomSkipped", 1);
}

export function dogsExpectingSupplies() {
  const quest = getQuest();
  return quest
      && !areDogsHostile()
      && quest.hasVariable("ransom")
      && !quest.isObjectiveCompleted("bring-ransom")
      && !quest.hasVariable("reportedHealedDogs");
}

export class JunkvilleDumpsDisappeared extends QuestHelper {
  initialize() {
    this.model.location = "junkville";
  }
  
  get xpReward() {
    return this.captiveAlive() ? 1000 : 750;
  }

  get savedCount() {
    return this.model.hasVariable("save-count") ? this.model.getVariable("save-count") : 0;
  }

  set savedCount(value) {
    this.model.setVariable("save-count", value);
  }

  get killedCaptiveCount() {
    return this.model.hasVariable("killed-captives") ? this.model.getVariable("killed-captives") : 0;
  }

  set killedCaptiveCount(value) {
    this.model.setVariable("killed-captives", value);
  }

  get suppliesRequested() {
    return this.model.hasVariable("ransom");
  }

  get ransomActive() {
    return this.model.getVariable("ransom", 0) == "normal" && !this.ransomSkipped && !this.ransomCancelled;
  }

  get ransomCancelled() {
    return !this.ransomResolved && (areDogsHostile() || areCaptorsDead());
  }

  get ransomSkipped() {
    return this.model.hasVariable("ransomSkipped");
  }

  get ransomResolved() {
    return this.model.isObjectiveCompleted("bring-ransom") || this.model.hasVariable("reportedHealedDogs");
  }

  get requiredSupplies() {
    return { "medikit": 1, "healing-potion": 5 };
  }

  get woundedDogs() {
    return this.model.getVariable("woundedDogs", 3);
  }

  set woundedDogs(value) {
    this.model.setVariable("woundedDogs", value);
    if (value <= 0)
      this.model.completeObjective("healWoundedDogs");
  }

  get heardAboutQuestFromRandy() {
    return this.model.hasVariable("heardFromRandy");
  }

  onHeardAboutQuestFromRandy() {
    this.model.setVariable("heardFromRandy", 1);
  }

  canInventoryProvideRequiredSupplies(inventory) {
    return inventory.count("health-potion") >= 5 && inventory.count("doctor-bag") >= 1;
  }

  transferRequiredSupplies(inventorySource, inventoryTarget) {
    if (inventorySource) {
      inventorySource.removeItemOfType("health-potion", 5);
      inventorySource.removeItemOfType("doctor-bag");
    }
    if (inventoryTarget) {
      inventoryTarget.addItemOfType("health-potion", 5);
      inventoryTarget.addItemOfType("doctor-bag");
    }
  }

  getDescription() {
    const initBy = this.model.getVariable("initBy");
    let text = "";

    switch (initBy) {
    case "cook":
      text += `<p>${this.model.tr("desc-initby-cook")}</p>`;
      if (this.model.isObjectiveCompleted("find-disappeared"))
        text += `<p>${this.model.tr("desc-found-disappeared")}</p>`;
      break ;
    case "captive":
      text += `<p>${this.model.tr("desc-initby-captive")}</p>`;
      break ;
    default:
      text += `<p>${this.model.tr("desc-initby-dogs")}</p>`;
      break ;
    }
    if (this.suppliesRequested && !this.ransomResolved && !this.ransomCancelled) {
      text += `<p>${this.model.tr("desc-ransom")}</p>`;
    }
    if (this.model.isObjectiveCompleted("healWoundedDogs")) {
      if (this.model.isObjectiveCompleted("bring-ransom"))
        text += `<p>${this.model.tr("desc-brought-ransom")}</p>`;
      else
        text += `<p>${this.model.tr("desc-healed-dogs")}</p>`;
    }
    if (this.model.isObjectiveCompleted("save-captives")) {
      if (this.captiveAlive())
        text += `<p>${this.model.tr("desc-saved-all")}</p>`;
      else
        text += `<p>${this.model.tr("desc-saved-some")}</p>`;
    }
    return text;
  }

  getObjectives() {
    const objectives = [];

    objectives.push({
      label: this.tr("find-disappeared"),
      success: this.captiveFound()
    });
    if (this.model.isObjectiveCompleted("find-disappeared")) {
      if (this.model.isObjectiveCompleted("healWoundedDogs")) {
        objectives.push({
          label: this.tr("heal-wounded-dogs"), success: true
        });
      } else if (this.suppliesRequested && !this.ransomResolved && !this.ransomCancelled) {
        objectives.push({
          label: this.tr("bring-ransom"),
          success: this.captiveAlive() && this.model.isObjectiveCompleted("bring-ransom"),
          failed: !this.captiveAlive()
        });
      }
      objectives.push({
        label: this.tr("save-all-captives"),
        success: this.captiveAlive() && this.model.isObjectiveCompleted("save-captives"),
        failed: !this.captiveAlive()
      });
      if (!this.captiveAlive()) {
        objectives.push({
          label: this.tr("save-some-captives"),
          success: this.model.isObjectiveCompleted("save-captives"),
          failed: this.captiveAllDead()
        });
      }
      objectives.push({
        label: this.tr("report-success"),
        success: this.model.isObjectiveCompleted("report-success"),
        failed: !game.getCharacter("junkville-cook").isAlive()
      });
    }
    return objectives;
  }

  onCaptiveKilled() {
    this.killedCaptiveCount++;
    if (this.captiveAllDead())
      this.model.failed = true;
  }

  setDiamondDogsAsHostiles(value) {
    this.model.setVariable("dogs-hostile", value);
  }

  captiveFound() {
    return this.model.isObjectiveCompleted("find-disappeared");
  }

  captiveSaved() {
    this.savedCount++;
    if (this.savedCount == captiveCount)
      this.model.completeObjective("save-all-captives");
    if (this.savedCount + this.killedCaptiveCount == captiveCount)
      this.model.completeObjective("save-captives");
  }

  captiveAlive() {
    return !this.model.hasVariable("killed-captives");
  }

  captiveAllDead() {
    return !this.captiveAlive() && this.killedCaptiveCount >= captiveCount;
  }

  captiveKilledByDogs() {
    return this.model.getVariable("dogs-hostile") === true;
  }

  completeObjective(name, success) {
    console.log("JUNKVILLEDUMPSDISAPPEARED COMPLETEOBJECTIVE", name, success);
    if (name === "save-captives") {
      if (success)
        this.model.completed = true;
      else
        this.model.failed = true;
    } else if (name === "bring-ransom" && success) {
      const negociateQuest = requireQuest("junkvilleNegociateWithDogs");
      negociateQuest.completeObjective("bring-medical-supplies");
      level.findGroup("wounded").objects.forEach(dog => dog.script.onHealed());
    }
  }

  onCompleted() {
    super.onCompleted();
    if (this.model.isObjectiveCompleted("save-all-captives"))
      game.dataEngine.addReputation("junkville", 100);
    else
      game.dataEngine.addReputation("junkville", this.model.failed ? -75 : 50);
  }
}
