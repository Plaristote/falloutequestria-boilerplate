import {CharacterBehaviour} from "../../character.mjs";

// His way out: the hatch to the tunnels (26,12). He walks to the tile beside it and disappears.
const exit = {x: 27, y: 12, z: 0};
const bubbleCount = 4;

export default class extends CharacterBehaviour {
  get talkedTo() {
    return this.model.hasVariable("talkedTo");
  }

  // He talks once. After that, only evasive remarks.
  get dialog() {
    return this.talkedTo ? null : "capital/obsidian/scavenger";
  }

  get textBubbles() {
    return [...Array(bubbleCount).keys()].map(n => ({
      content: i18n.t(`dialogs.capital/obsidian/scavenger.bubble-${n + 1}`), duration: 2800
    }));
  }

  // Hidden until the player detects him (sneak ability comes from his character sheet). Sneaking is saved.
  initialize() {
    if (this.model.isAlive())
      this.model.toggleSneaking(true);
  }

  // The player spotted him: he speaks first, once
  onDetected() {
    if (!this.model.isAlive() || this.talkedTo)
      return ;
    if (!this.canAutoTalk())
      return this.model.tasks.addUniqueTask("onDetectedRetry", 1000, 1);
    this.startDialog();
  }

  onDetectedRetry() {
    this.onDetected();
  }

  // He spotted the player first: he slips away, unless a conversation holds him back
  onCharacterDetected(character) {
    if (character === game.player && this.model.isAlive())
      this.flee();
    super.onCharacterDetected(character);
  }

  startDialog(dialog = null) {
    this.pauseForDialog();
    super.startDialog(dialog);
  }

  onTalkTo(...args) {
    if (!this.talkedTo)
      this.pauseForDialog();
    return super.onTalkTo(...args);
  }

  pauseForDialog() {
    this.model.setVariable("talking", 1);
    this.model.actionQueue.reset();
  }

  // Both ends of the conversation: back to hiding, and to the hatch
  runAway() {
    this.model.unsetVariable("talking");
    this.model.hidden = true;
    this.flee();
  }

  get hasReachedExit() {
    const position = this.model.position;

    return (position.z || 0) === exit.z
        && Math.abs(position.x - exit.x) <= 1
        && Math.abs(position.y - exit.y) <= 1;
  }

  flee() {
    this.model.setVariable("fleeing", 1);
    this.model.tasks.addUniqueTask("fleeTick", 500, 0);
  }

  // Outside of combat
  fleeTick() {
    if (!this.model.isAlive())
      this.model.tasks.removeTask("fleeTick");
    else if (this.model.hasVariable("talking"))
      return ;
    else if (this.hasReachedExit)
      this.vanish();
    else if (!level.isInCombat(this.model) && this.model.actionQueue.isEmpty()) {
      this.model.actionQueue.pushMovement(exit.x, exit.y, exit.z);
      this.model.actionQueue.start();
    }
  }

  // In combat he never fights: he runs
  onTurnStart(isContinuation = false) {
    this.flee();
    if (this.hasReachedExit)
      return this.vanish();
    if (!isContinuation && this.model.actionPoints > 0) {
      this.model.actionQueue.reset();
      this.model.actionQueue.pushMovement(exit.x, exit.y, exit.z);
      this.model.actionQueue.start();
      if (!this.model.actionQueue.isEmpty())
        return true;
    }
    level.passTurn(this.model);
  }

  onAttacked(dealer, damage, flags) {
    super.onAttacked(dealer, damage, flags);
    this.flee();
  }

  vanish() {
    level.deleteObject(this.model);
  }
}
