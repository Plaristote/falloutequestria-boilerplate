import * as incidents from "./incidents/index.mjs";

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

  // Relative to this.model
  get privateZones() {
    return [];
  }

  isOffLimits(character) {
    return this.isInPrivateZone(character);
  }

  isInPrivateZone(character) {
    return this.privateZones.some(name => {
      const group = this.model.findGroup(name);
      const zone = group ? group.controlZone : null;
      return zone && zone.isInside(character.position.x, character.position.y, character.floor);
    });
  }

  isTrespassing(character) {
    return this.trespassIsCrime && this.isOffLimits(character);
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

  allowsConversation(character, user) {
    if (user !== game.player || this.trespassIsCrime === false)
      return true;
    if (this.isTrespassing(user))
      return this.refuseTrespasser(character, user);
    return true;
  }

  refuseTrespasser(character, trespasser) {
    const known = this.trespassIncidentActive();

    character.fieldOfView.setCharacterDetected(trespasser);
    this.trespassing = true;
    this.reportTrespasser();
    if (known)
      level.addTextBubble(character, i18n.t("bubbles.shop-intruder"), 3000, "red");
    return false;
  }

  onZoneEntered(object) {
    if (object === game.player)
      this.checkTrespassing();
  }
}
