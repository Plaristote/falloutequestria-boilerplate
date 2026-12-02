export class TheaterLadder {
  constructor(model) {
    this.model = model;
  }

  getAvailableInteractions() {
    return ["use", "look"];
  }

  onUse() {
    game.setVariable("capitalTheaterFromTunnels", 1);
    game.switchToLevel("capital-theater", "tunnel-entry-zone");
  }
}
