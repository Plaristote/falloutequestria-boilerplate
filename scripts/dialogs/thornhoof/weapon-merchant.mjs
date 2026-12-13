import Merchant from "../merchant.mjs";

const partsPrice = 400;

export default class Dialog extends Merchant {
  get resonator() {
    return game.quests.getQuest("thornhoof/resonator");
  }

  needsParts() {
    return !!this.resonator?.inProgress && !this.resonator.hasVariable("boughtParts")
      && !this.resonator.isObjectiveCompleted("repair-receiver");
  }

  canPayParts() {
    return game.player.inventory.count("bottlecaps") >= partsPrice;
  }

  buyParts() {
    game.player.inventory.removeItemOfType("bottlecaps", partsPrice);
    this.resonator.setVariable("boughtParts", 1);
  }
}
