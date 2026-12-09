import {callGuards, AlarmLevel} from "../characters/components/alarm.mjs";
import * as incidents from "./incidents/index.mjs";
import {TrespassGraceSeconds, SecondsPerDay} from "./incidents/config.mjs";

export default class PrivateZone {
  constructor(model) {
    model.tasks.addUniqueTask("trespassWatch", 2000, 0);
  }

  trespassWatch() {
    this.checkTrespassing();
  }

  get trespassIsCrime() {
    return true;
  }

  get privateZones() {
    return [];
  }

  isInPrivateZone(character) {
    return this.privateZones.some(name => {
      const group = this.model.findGroup(name);
      const zone = group ? group.controlZone : null;

      return zone && zone.isInside(character.position.x, character.position.y, character.floor);
    });
  }

  isTrespassing(character) {
    return this.trespassIsCrime && this.shopOwner && this.shopOwner.isAlive() && this.isInPrivateZone(character);
  }

  checkTrespassing(noticed = false) {
    if (!level.combat) { // TODO maybe we DO need it in combat too
      const trespassing = this.isTrespassing(game.player);
      const entered = trespassing && !this.trespassing;

      this.trespassing = trespassing;
      if (!trespassing)
        this.trespassIncident = null;
      else if (entered || noticed)
        this.reportTrespasser();
    }
  }

  trespassIncidentActive() {
    const incident = this.trespassIncident;

    return incident && (incident.committed || incidents.pendingIncidents().indexOf(incident) >= 0);
  }

  reportTrespasser() {
    if (!this.trespassIncidentActive())
      this.trespassIncident = incidents.onTrespass(game.player, this);
    return this.trespassIncident;
  }

  // The player wants to talk to the owner (ShopOwner.onTalkTo).
  // Returns false if the conversation should not start. Potentially reports intruders.
  allowsConversation(user) {
    if (this.isTrespassing(user))
      return this.refuseTrespasser(user);
    if (this.opened === false) {
      level.addTextBubble(this.shopOwner, i18n.t("bubbles.shop-closed"), 2500, "orange");
      return false;
    }
    return true;
  }

  refuseTrespasser(user) {
    const known = this.trespassIncidentActive();

    this.shopOwner.fieldOfView.setCharacterDetected(user);
    this.trespassing = true;
    this.reportTrespasser();
    if (known)
      level.addTextBubble(this.shopOwner, i18n.t("bubbles.shop-intruder"), 3000, "red");
    return false;
  }

  onZoneEntered(object) {
    if (object === game.player)
      this.checkTrespassing();
  }
}
