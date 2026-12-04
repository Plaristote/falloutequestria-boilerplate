import {getCompanionStrategy, DEFAULT_COMPANION_STRATEGY,
        getCompanionDistance, DEFAULT_COMPANION_DISTANCE} from "./strategies.mjs";
import {DEFAULT_ATTITUDE} from "../combat/target-attitudes.mjs";
import TargetSelector from "./target-selector.mjs";

function overrideGetter(target, propertyName, getter) {
  Object.defineProperty(target, propertyName, { get: getter, configurable: true });
}

export default class CompanionFighterComponent {
  constructor(script) {
    this.model = script.model;
    this.script = script;
    this._attached = false;
  }

  attach() {
    this.backupTargetSelector = this.script.targetSelector;
    this.backupOnPassTurn = this.script.onPassTurn.bind(this.script);
    this.script.targetSelector = new TargetSelector(this);
    this.script.adjustPositionScore = this.adjustPositionScoreForDistance.bind(this);
    this.script.onPassTurn = this.onPassTurn.bind(this);
    this.backupFightCombatTarget = this.script.fightCombatTarget.bind(this.script);
    this.script.fightCombatTarget = this.fightCombatTarget.bind(this);
    this.backupOnQueueCompleted = this.script.onCombatActionQueueCompleted.bind(this.script);
    this.script.onCombatActionQueueCompleted = this.onCombatActionQueueCompleted.bind(this);
    this.backupOnTurnStart = this.script.onTurnStart.bind(this.script);
    this.script.onTurnStart = this.onTurnStart.bind(this);
    this.script.allowsLootAt = this.allowsLootAt.bind(this);
  }

  detach() {
    this.script.targetSelector = this.backupTargetSelector;
    this.script.adjustPositionScore = undefined;
    this.script.onPassTurn = this.backupOnPassTurn;
    delete this.script.fightCombatTarget;
    delete this.script.onCombatActionQueueCompleted;
    delete this.script.onTurnStart;
    delete this.script.allowsLootAt;
  }

  get targetAttitude() { return this.script.targetAttitude; }
  get judgementSource() { return this.script.judgementSource; }
  get logPrefix() { return this.script.logPrefix; }

  get distanceSetting() {
    return this.model.getVariable("stalkingSetting", DEFAULT_COMPANION_DISTANCE);
  }

  get desiredDistance() {
    return getCompanionDistance(this.distanceSetting);
  }

  get keepsClose() {
    return this.distanceSetting === "close";
  }

  get isTooFarFromPlayer() {
    return this.model.floor !== game.player.floor
        || game.player.getDistance(this.model) > this.desiredDistance;
  }

  regroup() {
    const actions = this.model.actionQueue;

    if (!this.hasRegrouped && this.model.actionPoints > 0 && this.isTooFarFromPlayer) {
      this.hasRegrouped = true;
      actions.reset();
      actions.pushReach(game.player, this.desiredDistance);
      this.startingRegroup = true;
      this.regrouping = actions.start();
      this.startingRegroup = false;
      return this.regrouping;
    }
    return false;
  }

  onTurnStart(isContinuation = false) {
    if (!isContinuation) {
      this.hasRegrouped = false;
      this.regrouping = false;
    }
    return this.backupOnTurnStart(isContinuation);
  }

  allowsLootAt(position) {
    return !this.keepsClose
        || Math.max(Math.abs(level.player.position.x - position.x), Math.abs(level.player.position.y - position.y))
           <= this.desiredDistance;
  }

  fightCombatTarget() {
    if (this.keepsClose && this.regroup())
      return true;
    return this.backupFightCombatTarget();
  }

  onCombatActionQueueCompleted() {
    if (this.startingRegroup)
      return ;
    if (!this.regrouping)
      return this.backupOnQueueCompleted();
    this.regrouping = false;
    // Resume the turn, even if the way back didn't cost anything
    if (level.isCharacterTurn(this.model))
      this.script.onTurnStart(true);
  }

  // The engine tries positions from the LOWEST score up, so what we return is a cost: first how far
  // the position is from the distance we want to keep to the player, then how poor its view is.
  // A negative score rules the position out.
  adjustPositionScoreForDistance(x, y, baseScore) {
    if (this.keepsClose
        && Math.max(Math.abs(level.player.position.x - x), Math.abs(level.player.position.y - y)) > this.desiredDistance)
      return -1;
    if (baseScore < 0)
      return baseScore;
    const distance = Math.hypot(level.player.position.x - x, level.player.position.y - y);

    // baseScore is the vision quality minus one (0 to 99)
    return Math.round(Math.abs(distance - this.desiredDistance)) * 100 + Math.max(0, 99 - baseScore);
  }

  onPassTurn() {
    if (!this.regroup())
      this.backupOnPassTurn();
  }
}
