import {QuestHelper} from "../helpers.mjs";
import {isLaurieDead, isFargoDead} from "../../behaviour/cristal-den/caravanLeadership.mjs";

const monsterCount = 5;
const clueCount = 4;
const cluesXp = 500;

export function isShadowPonySourceRemoved() {
  const quest = game.quests.getQuest("cristal-den/ghoulExpedition");

  if (quest && (quest.hasVariable("entityKilled") || quest.hasVariable("entityTaken")))
    return true;
  return game.player.getBuff("dark-magic-buff") != null || game.player.getBuff("dark-magic-sickness") != null;
}

// The optional hunt: enough shadow ponies put down to make the roads safer
export function areShadowPoniesCulled() {
  const quest = game.quests.getQuest("cristal-den/ghoulExpedition");

  return !!(quest && quest.getVariable("killed", 0) >= monsterCount);
}

export default class extends QuestHelper {
  get xpReward() {
    return 1500 + (this.foundClues ? cluesXp : 0);
  }

  initialize() {
    this.model.location = "capital-ruins";
  }

  getDescription() {
    let text = `<p>${this.model.tr("description")}</p>`;

    this.events.forEach(event => {
      text += "<p>" + this.model.tr(`desc-${event}`) + "</p>";
    })
    return text;
  }

  get killCount() {
    return this.model.getVariable("killed", 0);
  }

  set killCount(value) {
    this.model.setVariable("killed", value);
  }

  get clues() {
    return JSON.parse(this.model.getVariable("clues", "[]"));
  }

  set clues(value) {
    this.model.setVariable("clues", JSON.stringify(value));
  }

  get foundClues() {
    return this.clues.length >= clueCount;
  }

  get sombraIdentified() {
    return this.clues.indexOf("sombra-identity") >= 0;
  }

  // Secondary objective: does not complete the quest
  onMonsterKilled() {
    this.killCount++;
    if (this.killCount >= monsterCount && !this.model.completed)
      this.pushUniqueEvent("solved");
  }

  onEntityTaken() {
    this.resolveSource("entityTaken", "takenEntity");
  }

  onEntityKilled() {
    this.resolveSource("entityKilled", "killedEntity");
  }

  // Taking or destroying the fragment completes the quest. The first of the two wins.
  resolveSource(variable, event) {
    if (this.model.completed)
      return ;
    this.model.setVariable(variable, 1);
    this.pushUniqueEvent(event);
    this.model.completed = true;
  }

  findClue(clueId) {
    if (this.clues.indexOf(clueId) >= 0)
      return ;
    const clues = this.clues;
    clues.push(clueId);
    this.clues = clues;
    if (clueId === "sombra-identity" && !this.model.completed)
      this.pushUniqueEvent("identified");
    if (clues.length === clueCount) {
      this.pushUniqueEvent("foundClues");
      if (this.model.completed)
        game.playerParty.addExperience(cluesXp);
    }
  }

  getObjectives() {
    // Taking or destroying the fragment counts as having found it, identified or not
    const objectives = [{
      label: this.model.tr("find-source"),
      success: this.sombraIdentified || this.model.completed
    }];

    // Hidden until done
    if (this.model.hasVariable("entityKilled"))
      objectives.push({ label: this.model.tr("destroy-source"), success: true });
    else if (this.model.hasVariable("entityTaken"))
      objectives.push({ label: this.model.tr("remove-source"), success: true });

    objectives.push({
      label: `${this.model.tr("killCount")} ${this.killCount}/${monsterCount}`,
      success: this.killCount >= monsterCount
    });

    if (this.clues.length > 0) {
      objectives.push({
        label: `${this.model.tr("findClues")} ${this.clues.length}/${clueCount}`,
        success: this.foundClues
      });
    }
    if (this.model.completed) {
      objectives.push({
        label: this.model.tr(isLaurieDead() ? "report-to-caravan-leader" : "report-to-laurie"),
        success: this.model.isObjectiveCompleted("report-to-laurie"),
        failed: !this.model.isObjectiveCompleted("report-to-laurie") && isLaurieDead() && isFargoDead()
      });
    }
    return objectives;
  }
}
