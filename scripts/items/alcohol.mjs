import {Drink} from "./drink.mjs";
import {drinkAlcohol} from "../behaviour/drunkenness.mjs";

class Alcohol extends Drink {
  constructor(model) {
    super(model);
    this.alcoholic = true;
  }

  consumedBy(target) {
    drinkAlcohol(target);
  }
}

export function create(model) {
  return new Alcohol(model);
}
