import {SceneManager} from "../../behaviour/sceneManager.mjs";

// quest capital/ghouls-love
export default class extends SceneManager {
  reallyTriggerNextStep() {
    return super.triggerNextStep();
  }

  triggerNextStep() {
    level.tasks.addUniqueTask("continueLoveScene", 150, 1);
  }

  get quest() {
    return game.quests.getQuest("capital/ghouls-love");
  }

  get singer() {
    return level.findObject("singer");
  }

  get barmaid() {
    return level.findObject("barmaid");
  }

  get actors() {
    return [this.singer, this.barmaid];
  }

  get confessor() {
    return this.quest.getVariable("confessor", "singer") == "barmaid" ? this.barmaid : this.singer;
  }

  get beloved() {
    return this.confessor === this.barmaid ? this.singer : this.barmaid;
  }

  line(speaker, name) {
    return i18n.t(`dialogs.capital/theater/${speaker}.scene-${speaker}-${name}`);
  }

  get states() {
    const first = this.confessor === this.singer ? "singer" : "barmaid";
    const second = first == "singer" ? "barmaid" : "singer";

    return [
      this.approach.bind(this),
      this.speak.bind(this, first, "confession"),
      this.speak.bind(this, second, "answer"),
      this.speak.bind(this, first, "embrace")
    ];
  }

  approach() {
    const actions = this.confessor.actionQueue;
    const nextStep = this.triggerNextStep.bind(this);

    actions.pushReach(this.beloved);
    actions.pushScript({ onTrigger: nextStep, onCancel: nextStep });
    actions.start();
  }

  speak(who, name) {
    const speaker = who == "singer" ? this.singer : this.barmaid;
    const target  = speaker === this.singer ? this.barmaid : this.singer;

    speaker.actionQueue.reset();
    return this.dialogLineStep({
      speaker, target,
      line: this.line(who, name),
      duration: 7,
      bubbleDuration: 6,
      color: "pink"
    });
  }

  finalize() {
    super.finalize();
    [this.singer, this.barmaid].forEach(ghoul => ghoul.setVariable("inLove", 1));
    this.quest.completeObjective("confession");
  }

  // Leaving in the middle of the scene must not complete it: it starts over next time
  onLevelExit() {
    if (this.active)
      this.state = 0;
  }
}

