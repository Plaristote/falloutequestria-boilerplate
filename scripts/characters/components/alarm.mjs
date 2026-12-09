import {recoverStolenGoods} from "../../behaviour/incidents/stolen.mjs";
import {canArrest, isEvading} from "../../behaviour/jail.mjs";
export const AlarmLevel = {
  ShootOnSight: 0,
  Arrest: 1
};

export function callGuards(guards, target, alarmLevel) {
  console.log("Calling guards", guards, guards.objects.length,
    "to position", target.position.x, target.position.y, target.floor, target);
  for (let i = 0 ; i < guards.groups.length ; ++i)
    callGuards(guards.groups[i], target, alarmLevel);
  for (let i = 0 ; i < guards.objects.length ; ++i) {
    guards.objects[i].script.receiveAlarmSignal(
      target.position.x, target.position.y, target.floor, target, alarmLevel
    );
  }
}

const MaxAlarmAttempts = 5;

export class AlarmComponent {
  constructor(parent) {
    const self = this;
    this.parent = parent;
    this.alarmAttempts = 0;
    this.parent.alarmTask = this.alarmTask.bind(this);
    this.parent.receiveAlarmSignal = this.receiveAlarmSignal.bind(this);
    this.parent.arrestDialogState = "town-guard";
    this.defaultShouldJoinOngoingCombat = parent.shouldJoinOngoingCombat ? parent.shouldJoinOngoingCombat.bind(parent) : undefined;
    parent.shouldJoinOngoingCombat = function() { return self.shouldJoinOngoingCombat(); };
  }

  get model() { return this.parent.model; }

  get alarmPosition() {
    return {
      x: this.model.getVariable("alarmAtX"),
      y: this.model.getVariable("alarmAtY"),
      z: this.model.getVariable("alarmAtZ")
    };
  }

  set alarmPosition(value) {
    this.model.setVariable("alarmAtX", value.x);
    this.model.setVariable("alarmAtY", value.y);
    this.model.setVariable("alarmAtZ", value.z);
  }
  get alarmLevel() { return this.model.getVariable("alarmLevel"); }
  set alarmLevel(value) { this.model.setVariable("alarmLevel", value); }
  get targetPath() { return this.model.getVariable("alarmTarget"); }
  set targetPath(value) { this.model.setVariable("alarmTarget", value); }
  get target() { return level.findObject(this.targetPath); }
  get isActive() { return this.model.tasks.hasTask("alarmTask"); }

  shouldJoinOngoingCombat() {
    this.parent.combatTarget = this.target;
    return this.alarmLevel == AlarmLevel.ShootOnSight
      || (this.defaultShouldJoinOngoingCombat && this.defaultShouldJoinOngoingCombat());
  }

  alarmTask() {
    if (this.model.actionQueue.isEmpty()) {
      if (++this.alarmAttempts > MaxAlarmAttempts) {
        console.log("Guard", this.model, "gave up on reaching the alarm signal");
        this.cancelAlarmSignal();
      } else
        this.goToAlarmSignal();
    } else if (this.isTargetFound())
      this.onTargetFound();
  }
  
  receiveAlarmSignal(x, y, z, target, alarmLevel) {
    console.log("Guard", this.model, "received alarm signal", x, y, z, alarmLevel);
    this.configureAlarmLevel(target, alarmLevel);
    this.alarmAttempts = 0;
    if (!this.isTargetFound())
    {
      this.model.movementMode = "running";
      this.alarmPosition = { x: x, y: y, z: z };
      this.goToAlarmSignal();
      this.model.tasks.addTask("alarmTask", 1500, 0);
    }
    else
      this.onTargetFound();
  }

  configureAlarmLevel(target, alarmLevel) {
    if (this.model.hasVariable("alarmLevel"))
      this.alarmLevel = Math.min(alarmLevel, this.alarmLevel);
    else
      this.alarmLevel = alarmLevel;
    this.targetPath = target ? target.path : level.player.path;
  }

  goToAlarmSignal() {
    const target = this.alarmPosition;

    this.model.actionQueue.reset();
    this.model.actionQueue.pushReachNear(target.x, target.y, target.z, 2);
    this.model.actionQueue.pushScript({
      onTrigger: function() { return true; },
      onCancel: () => { if (level.combat) this.failedToReachAlarmSignal = true; }
    });
    if (this.model.actionQueue.start())
      console.log(this.model, "going toward alarm", target.x, target.y, target.z);
    else
      console.log(this.model, "goToAlarmSignal failed", this.model.path, "to", target.x, target.y, target.z);
  }

  isTargetFound() {
    const target = this.target;

    return this.model.fieldOfView.isDetected(target) && this.model.hasLineOfSight(target);
  }
  
  isAlarmSignalReached() {
    if (this.model.hasVariable("alarmAtX"))
      return this.model.getDistance(this.alarmPosition.x, this.alarmPosition.y) <= 2;
    return false;
  }
  
  cancelAlarmSignal() {
    this.onAlarmSignalReached();
    this.model.actionQueue.reset();
  }

  onAlarmSignalReached() {
    this.alarmAttempts = 0;
    this.model.unsetVariable("alarmAtX");
    this.model.unsetVariable("alarmAtY");
    this.model.unsetVariable("alarmTarget");
    this.model.unsetVariable("alarmLevel");
    this.model.tasks.removeTask("alarmTask");
  }
  
  onTargetFound() {
    const shouldAttemptArrest = this.alarmLevel === AlarmLevel.Arrest && this.targetPath === "player" && canArrest();

    if (shouldAttemptArrest) {
      recoverStolenGoods();
      level.initializeDialog(this.model, this.parent.arrestDialogState);
    } else {
      this.model.setAsEnemy(this.target);
      this.model.requireJoinCombat();
    }
    this.onAlarmSignalReached();
  }

  onCharacterDetected(character) {
    if (isEvading(character)) {
      level.initializeDialog(this.model, "town-guard-jail");
      return true;
    }
    if (character.path === this.targetPath && this.isActive) {
      this.onTargetFound();
      return true;
    }
    return false;
  }
  
  onTurnStart() {
    if (this.failedToReachAlarmSignal) {
      this.failedToReachAlarmSignal = false;
    } else if (!this.parent.findCombatTarget() && this.isActive) {
      this.goToAlarmSignal();
      return true;
    }
    return false;
  }
  
  onActionQueueCompleted() {
    if (this.isAlarmSignalReached()) {
      this.model.fieldOfView.detectCharacters();
      this.onAlarmSignalReached();
    }
  }
}
