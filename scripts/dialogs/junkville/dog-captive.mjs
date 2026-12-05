import {requireQuest} from "../../quests/helpers.mjs";
import {
  captiveReleaseAuthorized,
  areCaptorsDead,
  onDisappearedPoniesFound
} from "../../quests/junkvilleDumpsDisappeared.mjs";

const questName = "junkvilleDumpsDisappeared";

class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
    this.dialog.ambiance = "cavern";
    this.dialog.mood = "sad";
  }

  onMeetCaptive() {
    onDisappearedPoniesFound();
  }

  hasQuest() {
    return game.quests.hasQuest(questName);
  }

  onSituationExplained() {
    if (!this.hasQuest())
      game.quests.addQuest(questName).setVariable("initBy", "captive");
    game.quests.getQuest(questName).setVariable("situationExplained", 1);
  }

  wasSentByJunkville() {
    if (!this.hasQuest())
      return false;
    const quest = game.quests.getQuest(questName);
    const involvedRandy = quest.getVariable("initBy") == "cook"
      || quest.script.heardAboutQuestFromRandy
      || quest.getVariable("reportedScavengerFound") == 2; // 1 means the intendant was told instead
    return involvedRandy && quest.hasVariable("situationExplained");
  }

  wasReleaseAccepted() {
    return captiveReleaseAuthorized();
  }

  dogsEradicated() {
    return areCaptorsDead();
  }

  triggerGoToExit() {
    game.level.script.sendCaptivesToExit();
  }

  onBreakout() {
    const canForceIt = game.player.statistics.level > 2
      && (game.player.statistics.strength > 8 || game.player.statistics.traits.indexOf("bruiser") >= 0);
    return canForceIt ? "breakout" : "breakout-fail";
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
