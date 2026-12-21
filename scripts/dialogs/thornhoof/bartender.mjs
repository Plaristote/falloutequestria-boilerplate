import {BarkeepHelper} from "../barkeep.mjs";
import * as Bar from "../../behaviour/thornhoof/bar.mjs";

export default class extends BarkeepHelper {
  constructor(dialog) {
    super(dialog, [
      { name: "beer",        price: 4,  onDrink: "drunk" },
      { name: "whiskey",     price: 7,  onDrink: "drunk", strength: 2 },
      { name: "applejack",   price: 5,  onDrink: "drunk", textKey: "drink-applejack" },
      { name: "sparkleCola", price: 10 }
    ]);
  }

  entryText() {
    if (Bar.barReputation() >= 3)
      return { textKey: "entry-regular" };
    return { textKey: "entry" };
  }

  get roundPassedOutCount() {
    return this.roundPassedOut || 0;
  }

  get roundBeerPrice() { return this.getRoundPrice("beer", true); }
  get roundWhiskeyPrice() { return this.getRoundPrice("whiskey", true); }

  onAskAboutRound() {
    if (this.roundClientCount == 0)
      return "round/nobody";
    if (!this.canAffordRound("beer", true))
      return "round/too-expensive";
    return "round/offer";
  }

  canPayBeerRound() { return this.canAffordRound("beer", true); }
  canPayWhiskeyRound() { return this.canAffordRound("whiskey", true); }

  payBeerRound() { return this.afterRound(this.serveRound("beer", true)); }
  payWhiskeyRound() { return this.afterRound(this.serveRound("whiskey", true)); }

  afterRound(result) {
    if (result.playerPassedOut)
      return null;
    return result.passedOut > 0 ? "round/served-passed-out" : "round/served";
  }

  onRoundServed(clientCount) {
    game.dataEngine.addReputation("thornhoof", 1);
    Bar.addBarReputation(1);
  }
}
