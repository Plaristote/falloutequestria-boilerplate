export default class {
  constructor(model) {
    this.model = model;
  }

  onZoneEntered(object) {
    if (object === game.player)
      this.model.parent.script?.checkTrespassing?.();
  }
}
