import {toggleRoutine} from "./routine.mjs";

const SceneTickMs = 1789;
const IdleTicksBeforeRescue = 2;
const BusyTicksBeforeRescue = Math.ceil(60000 / SceneTickMs);

export class SceneManager {
  constructor(parent, id) {
    this.parent = parent;
    this.model = parent.model;
    this.id = id;
    if (this.active) {
      this.resumePending = true;
      this.registerSceneManager();
    }
  }

  get storageScope() {
    return "scene-" + this.id;
  }

  get active() {
    const current = this.state;
    return current !== null && this.states.length > current;
  }

  get state() {
    return this.model && this.model.hasVariable(this.storageScope)
      ? this.model.getVariable(this.storageScope)
      : null;
  }

  set state(value) {
    this.model.setVariable(this.storageScope, value);
  }

  get saveLocked() {
    return this._saveLocked;
  }

  set saveLocked(value) {
    game.saveLock = this._saveLocked = value;
  }

  get actors() {
    return [];
  }

  line(name, options = {}) {
    return i18n.t(`scenes.${this.id}.${name}`, options);
  }

  initialize() {
    this.resumePending = false;
    this.state = 0;
    this.registerSceneManager();
    this.prepare();
  }

  prepare() {
    this.attachActors();
    this.triggerCurrentStep();
  }

  attachActors() {
    const self = this;

    this.actors.forEach(actor => {
      if (actor) {
        toggleRoutine(actor, false);
        if (actor.script)
          actor.script.sceneManager = self;
        else
          console.log("Invalid script on scene actor", actor.displayName);
        actor.actionQueue.reset();
      }
      else
        console.log("Scene", this.id, "has invalid an actor.");
    });
  }

  resume() {
    this.resumePending = false;
    if (this.active) {
      this.attachActors();
      this.triggerCurrentStep();
    }
  }

  finalize() {
    this.watched = null;
    this.resumePending = false;
    if (this.saveLocked)
      this.saveLocked = false;
    this.actors.forEach(actor => {
      if (!actor)
        return ;
      toggleRoutine(actor, true);
      if (typeof actor.script?.refreshRoutine == "function")
        actor.script.refreshRoutine();
    });
    this.model.unsetVariable(this.storageScope);
    this.unregisterSceneManager();
  }

  registerSceneManager() {
    const script = level.getScriptObject();

    if (script && script.appendSceneManager)
      script.appendSceneManager(this);
  }
  
  unregisterSceneManager() {
    const script = level.getScriptObject();

    if (script && script.removeSceneManager)
      script.removeSceneManager(this);
  }

  triggerNextStep(continuing = true) {
    if (!continuing)
      return ;
    if (this.active) {
      this.state++;
      this.triggerCurrentStep(continuing);
    }
  }

  triggerCurrentStep(continuing = true) {
    const step = this.state;

    this.watched = null;
    if (this.states.length > step) {
      try {
        this.states[step](continuing);
      } catch (err) {
        console.log("[scene]", this.id, "step", step, "crashed:", err, err.stack);
        if (this.state === step && !this.watched)
          this.watched = this.makeWatch(null, () => this.triggerNextStep());
      }
    }
    else
      this.finalize();
  }

  playActions(actor, then = () => this.triggerNextStep(), onStall = then) {
    const watch = this.makeWatch(actor, onStall);

    this.watched = watch;
    actor.actionQueue.pushScript(() => {
      if (this.watched === watch) {
        this.watched = null;
        then();
      }
    });
    actor.actionQueue.start();
  }

  makeWatch(actor, onStall) {
    return { actor, onStall, idleTicks: 0, busyTicks: 0 };
  }

  stallReason(watch) {
    const actor = watch.actor;
    let reason = null;

    try {
      if (!actor)
        reason = "no actor";
      else if (!actor.isAlive() || actor.unconscious)
        reason = "actor is out";
      else if (actor.actionQueue.isEmpty())
        reason = "actor has nothing left to do";
    } catch (err) {
      reason = "actor is gone";
    }
    if (reason)
      return ++watch.idleTicks >= IdleTicksBeforeRescue ? reason : null;
    watch.idleTicks = 0;
    return ++watch.busyTicks >= BusyTicksBeforeRescue ? "actor is stuck" : null;
  }

  checkProgress() {
    const watch = this.watched;
    let reason;

    if (!watch || level.combat)
      return ;
    reason = this.stallReason(watch);
    if (reason)
      this.rescue(watch, reason);
  }

  rescue(watch, reason) {
    const step = this.state;
    let who = "nobody";

    this.watched = null;
    try {
      const actor = watch.actor;

      who = `${actor.objectName} at ${actor.position.x},${actor.position.y}`;
      actor.actionQueue.reset();
    } catch (err) {} // the actor may not exist anymore
    console.log(`[scene] ${this.id}: step ${step} stalled (${reason}), waiting on ${who}. Moving on.`);
    try {
      watch.onStall();
    } catch (err) {
      console.log("[scene]", this.id, "could not recover step", step, ":", err, err.stack);
      if (this.state === step && !this.watched)
        this.triggerNextStep();
    }
  }

  dialogLineStep(options) {
    const actions = options.speaker?.actionQueue;
    const bubbleDuration = (options.bubbleDuration * 1000) || (options.duration * 1300);
    const color = options.color || "white";

    if (!actions || options.speaker.unconscious) {
      options.fallback ? options.fallback() : this.triggerNextStep();
    } else {
      if (options.target)
        actions.pushLookAt(options.target);
      else if (options.towards)
        actions.pushLookAt(options.towards.x, options.towards.y);
      actions.pushSpeak(options.line, bubbleDuration, color);
      actions.pushWait(options.duration);
      this.playActions(options.speaker);
    }
  }

  openPromptStep(title, options) {
    const sceneOptions = JSON.parse(JSON.stringify(options));
    const callback = function (index) {
      try {
        options[index].callback();
      } catch (err) {
        console.log("SceneManager::openPromptStep: prompt callback crashed:", err);
      }
      this.triggerNextStep();
    };

    for (let i = 0 ; i < options.length ; ++i)
      sceneOptions[i].callback = callback.bind(this, i);
    game.openPrompt(title, sceneOptions);
  }

  onCombatTurn(character) {
  }
  
  onActionQueueCompleted(character) {
  }

  onDied(character) {
  }

  onDamageTaken(character) {
  }

  onSceneTick() {
    if (this.resumePending)
      this.resume();
    else
      this.checkProgress();
  }

  onLevelExit() {
    this.finalize();
  }
}
