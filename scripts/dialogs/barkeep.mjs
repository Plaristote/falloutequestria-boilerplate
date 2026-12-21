import MerchantHelper, {makeOrderChoice} from "./merchant.mjs";
import {drinkAlcohol} from "../behaviour/drunkenness.mjs";
import {getBarClients} from "../behaviour/bar.mjs";

// How long the player lies on the floor before time starts to pass, so that the fall can be seen
const wakeUpDelay = 1500;

function isAlcoholic(beverage) {
  return beverage.onDrink == "drunk" || beverage.onConsume == "drunk";
}

function orderBeverage(beverage) {
  this.firstDrink = false;
  if (!isAlcoholic(beverage)) {
    this.orderConsumible(beverage);
    return this.afterOrderDrink || "order-drink";
  }
  this.spendMoney(beverage.price);
  // The dialog ends as soon as the player is on the floor
  if (this.drinkAsPlayer(beverage.strength).passedOut)
    return null;
  return this.afterOrderDrink || "order-drink";
}

function makeBeverageChoice(self, beverage) {
  return makeOrderChoice(self, beverage, {
    type:     "drink",
    textHook: function() {
      if (beverage.textKey)
        return self.dialog.t(beverage.textKey);
      return i18n.t(`barkeep.dialog-choices.order-${beverage.name}`);
    },
    hook:     orderBeverage
  });
}

function addBeverage(beverage) {
  this[`${beverage.name}Price`] = beverage.price || this.getPriceWithDiscount(5);
  this.beverageChoices.push(makeBeverageChoice(this, beverage));
}

// Beverages: { name, price, onDrink: "drunk" (alcohol), strength (drinks worth, 1 by default), textKey (own label) }
export class BarkeepHelper extends MerchantHelper {
  constructor(dialog, beverages) {
    super(dialog);
    this.beverages = beverages;
    this.beverageChoices = [];
    beverages.forEach(addBeverage.bind(this));
    this.beverageChoices.push("exit-without-drinks")
  }

  openDrink() {
    this.firstDrink = true;
  }

  barDialog() {
    return {
      text: this.dialog.t(this.firstDrink ? "order-drink" : "order-drink-alt"),
      answers: this.beverageChoices
    };
  }

  onConsume(type) {
    if (type == "drunk")
      return this.drinkAsPlayer(1);
    return super.onConsume(type);
  }

  // The player takes a drink. Returns { passedOut }
  drinkAsPlayer(strength = 1) {
    const barkeeper = this.dialog.npc;
    const result = drinkAlcohol(this.dialog.player, {
      strength: strength,
      defer: wakeUp => {
        barkeeper.script.wakeUpDrunkPlayer = wakeUp;
        barkeeper.tasks.addTask("wakeUpDrunkPlayer", wakeUpDelay, 1);
      }
    });

    if (!result.passedOut)
      game.asyncAdvanceTime(5);
    return result;
  }

  // Rounds for the room
  get roundClients() {
    return getBarClients(this.dialog.npc);
  }

  get roundClientCount() {
    return this.roundClients.length;
  }

  getBeverage(name) {
    return this.beverages.find(beverage => beverage.name == name);
  }

  getRoundPrice(name, joinIn) {
    return (this.roundClientCount + (joinIn ? 1 : 0)) * this.getBeverage(name).price;
  }

  canAffordRound(name, joinIn) {
    return this.roundClientCount > 0 && this.canBuy(this.getRoundPrice(name, joinIn));
  }

  // Everybody in the room takes the drink. The player drinks first when joining in.
  // Returns { clients, passedOut, playerPassedOut }
  serveRound(name, joinIn) {
    const beverage = this.getBeverage(name);
    const clients = this.roundClients;
    const price = this.getRoundPrice(name, joinIn);
    let passedOut = 0;
    let playerPassedOut = false;

    this.spendMoney(price);
    if (joinIn)
      playerPassedOut = this.drinkAsPlayer(beverage.strength).passedOut;
    else
      game.asyncAdvanceTime(5);
    clients.forEach(client => {
      if (drinkAlcohol(client, { strength: beverage.strength }).passedOut)
        passedOut++;
    });
    this.roundPassedOut = passedOut;
    this.onRoundServed(clients.length);
    return { clients: clients.length, passedOut: passedOut, playerPassedOut: playerPassedOut };
  }

  // Overridden by the bars that keep track of their regulars
  onRoundServed(clientCount) {
  }
}
