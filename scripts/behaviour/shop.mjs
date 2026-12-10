import {callGuards, AlarmLevel} from "../characters/components/alarm.mjs";
import {RoutineComponent} from "./routine.mjs";
import {overrideBehaviour} from "./override.mjs";
import * as incidents from "./incidents/index.mjs";
import PrivateZone from "./privateZone.mjs";
import {TrespassGraceSeconds, SecondsPerDay} from "./incidents/config.mjs";

const stealReactions = [
  {content: i18n.t("bubbles.steal-warning-1"), duration: 2500, color: "yellow"},
  {content: i18n.t("bubbles.steal-warning-2"), duration: 2500, color: "orange"},
  {content: i18n.t("bubbles.steal-warning-3"), duration: 4000, color: "red"},
  {content: i18n.t("bubbles.steal-warning-4"), duration: 3500, color: "red"}
];

const entryReactions = [
  {content: i18n.t("bubbles.shop-welcome-1"), duration: 2500},
  {content: i18n.t("bubbles.shop-welcome-2"), duration: 2500},
  {content: i18n.t("bubbles.shop-welcome-3"), duration: 2500}
];

const exitReactions = [
  {content: i18n.t("bubbles.shop-goodbye-1"), duration: 2500},
  {content: i18n.t("bubbles.shop-goodbye-2"), duration: 2500}
];

const defaultRoutine = [
  { hour: "8",  minute: "30", callback: "openShopRoutine"  },
  { hour: "19", minute: "30", callback: "closeShopRoutine" }
];

function displayRandomTextBubble(character, options) {
  character.script.displayRandomTextBubble(options);
}

export default class extends PrivateZone {
  constructor(model, routine) {
    super(model);
    this.model = model;
    this.isShop = true;
    this.maxShopliftAttempts = 3;
    this.routineComponent =  new RoutineComponent(this, routine || defaultRoutine);
  }

  get lightLayer() {
    return level.tilemap.getLightLayer(this.model.path);
  }

  get shopDoors() {
    return this.model.find(object => object.type == "Doorway");
  }

  get shopOwner() {
    return this.model.findObject("owner")
        || this.model.parent.findObject("owner")
        || this.model.find(object => object.type == "Character")[0];
  }

  get privateZones() {
    return this.shopOwner?.script?.shopPrivateZones || [];
  }

  get trespassGraceSeconds() { return TrespassGraceSeconds; }

  secondsSinceClosing() {
    const closing = this.routineComponent.routine.find(routine => routine.callback === "closeShopRoutine");

    if (this.opened || !closing)
      return 0;
    return SecondsPerDay - game.timeManager.secondsUntilTime(closing);
  }

  isPastTrespassHour() {
    return this.trespassIsCrime !== false && !this.opened && this.secondsSinceClosing() >= this.trespassGraceSeconds;
  }

  isOffLimits(character) {
    return super.isOffLimits(character) || (this.isPastTrespassHour() && this.isInsideShop(character));
  }

  isTrespassing(character) {
    return super.isTrespassing(character) && this.shopOwner && this.shopOwner.isAlive();
  }

  // `ownerInBed` tells that the owner is in the private quarters that go with the shop, wherever they are.
  allowsConversation(character, user, ownerInBed = false) {
    if (user !== game.player || this.trespassIsCrime === false)
      return true;
    if (ownerInBed && this.isPastTrespassHour())
      return this.refuseTrespasser(character, user);
    if (!super.allowsConversation(character, user))
      return false;
    if (!this.opened && (ownerInBed || this.shopOccupants().indexOf(user) >= 0)) {
      level.addTextBubble(character, i18n.t("bubbles.shop-closed"), 2500, "orange");
      return false;
    }
    return true;
  }

  get shopShelfs() {
    const npc = this.shopOwner;
    const npcShelfs = npc?.script?.shopShelfs;
    return npcShelfs ? npcShelfs : this.findAllShelves();
  }

  findAllShelves() {
    return this.model.find(object => object.type == "StorageObject");
  }

  get stealAttemptCount() {
    return this.model.hasVariable("stealAttemptCount")
         ? this.model.getVariable("stealAttemptCount") : 0;
  }
  set stealAttemptCount(value) {
    this.model.setVariable("stealAttemptCount", value);
  }

  get guards() {
    return level.findGroup("guards");
  }
  
  get opened() {
    return this.routineComponent.getCurrentRoutine().callback === "openShopRoutine";
  }

  onLoaded() {
    this.shopDoors.forEach(door => {
      if (!door.script) return ;
      overrideBehaviour(door.script, "canGoThrough", character => {
        return character == this.shopOwner;
      });
      overrideBehaviour(door.script, "onUse", character => {
        if (character == this.shopOwner) {
          door.opened = !door.opened;
          return true;
        }
        if (character == game.player && door.locked && !this.opened)
          this.notifyOpenHours();
      });
      overrideBehaviour(door.script, "onLook", character => {
        if (character == game.player) {
          this.notifyOpenHours();
          return true;
        }
      });
    });
  }

  notifyOpenHours() {
    let openHour, closeHour;

    for (let i = 0 ; i < this.routineComponent.routine.length ; ++i) {
      const routine = this.routineComponent.routine[i];

      switch (routine.callback) {
      case "openShopRoutine":  openHour  = i18n.t("timeOfDay", routine); break ;
      case "closeShopRoutine": closeHour = i18n.t("timeOfDay", routine); break ;
      }
    }
    game.appendToConsole(i18n.t("messages.shop-open-hours", { open: openHour, close: closeHour } ));
  }

  isShopOwnerConscious() {
    return this.shopOwner.isAlive() && !this.shopOwner.unconscious;
  }

  sendOwnerTo(destination) {
    const owner = this.shopOwner;
    const script = owner?.script;

    if (script && script.followsShopRoutine !== false && typeof script[destination] === "function"
        && !level.isInCombat(owner) && (destination !== "goToSleep" || script.bed))
      script[destination]();
  }

  openShopRoutine() {
    if (this.isShopOwnerConscious()) {
      this.shopDoors.forEach(door => door.locked = false);
      if (this.lightLayer)
        this.lightLayer.visible = true;
      this.sendOwnerTo("goToWork");
    }
  }

  closeShopRoutine() {
    if (this.isShopOwnerConscious()) {
      this.shopDoors.forEach(door => { door.opened = false; door.locked = true });
      this.chaseCustomers();
      if (this.lightLayer)
        this.lightLayer.visible = false;
      this.sendOwnerTo("goToSleep");
    }
  }

  initializeBarterController(barterController) {
    const storages = this.shopShelfs;

    if (storages && storages.length) {
      if (this.withOwnerInventory !== true)
        barterController.removeInventory(this.shopOwner.inventory);
      storages.forEach(function(storage) {
        barterController.addInventory(storage.objectName, storage.inventory);
      });
    }
  }
  
  chaseCustomers() {
    const occupants = this.shopOccupants();
    
    for (var i = 0 ; i < occupants.length ; ++i) {
      if (occupants[i].getObjectType() == "Character" && this.shopOwner.fieldOfView.isDetected(occupants[i])) {
        level.moveCharacterToZone(occupants[i], "");
        if (occupants[i] === level.player)
          level.cameraFocusRequired(level.player);
      }
    }
  }

  shopOccupants() {
    return this.model.getControlZoneOccupants();
  }

  isInsideShop(character) {
    return this.model.controlZone.isInside(character.position.x, character.position.y, character.floor);
  }

  isUnderSurveillance() {
    const shopOwner = this.shopOwner;

    if (shopOwner) {
      const occupants = this.model.getControlZoneOccupants();

      return occupants.indexOf(shopOwner) >= 0
          && shopOwner.isAlive()
          && !shopOwner.unconscious;
    }
    return false;
  }

  canShopOwnerNoticeMovementOf(object) {
    return object !== this.shopOwner
        && object.getObjectType() == "Character"
        && this.isUnderSurveillance()
        && (!object.sneaking || this.shopOwner.fieldOfView.isDetected(object));
  }
  
  onZoneEntered(object) {
    if (object === game.player)
      super.onZoneEntered(object);
    if (!level.combat && this.canShopOwnerNoticeMovementOf(object))
    {
      if (this.opened)
        displayRandomTextBubble(this.shopOwner, entryReactions);
      else if (!this.isPastTrespassHour())
        level.addTextBubble(this.shopOwner, i18n.t("bubbles.shop-closed"), 2000, "orange");
    }
  }

  onZoneExited(object) {
    if (!level.combat && this.opened && this.canShopOwnerNoticeMovementOf(object))
      displayRandomTextBubble(this.shopOwner, exitReactions);
  }

  get ownerFaction() {
    return this.shopOwner?.getFactionName ? this.shopOwner.getFactionName() : "";
  }

  get warnsThieves() { return true; }

  onShopliftAttempt(user, guard = null, critical = false) {
    const watched = this.isUnderSurveillance();
    if (watched) {
      if (guard)
        guard.fieldOfView.setCharacterDetected(user);
      incidents.onTheft(user, this, critical ? "criticalFailure" : "failure", guard || this.shopOwner);
    }
    else
      incidents.onTheft(user, this, "success");
    if (watched) {
      this.triggerShopliftReaction(user);
      return false;
    }
    return true;
  }

  triggerShopliftReaction(user) {
    let i = this.stealAttemptCount;

    this.stealAttemptCount = i + 1;
    i = Math.min(i, this.maxShopliftAttempts);
    if (i >= this.maxShopliftAttempts && this.guards)
      callGuards(this.guards, user, AlarmLevel.Arrest);
    level.addTextBubble(this.shopOwner, stealReactions[i].content, stealReactions[i].duration, stealReactions[i].color);
  }

  refillShop() {
    this.shopShelfs.forEach(shelf => {
      if (shelf.script?.onShopRefill)
        shelf.script.onShopRefill();
    });
  }
}
