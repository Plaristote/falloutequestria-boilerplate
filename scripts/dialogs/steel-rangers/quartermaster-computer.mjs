import DialogHelper from "../helpers.mjs";
import * as Orders from "../../behaviour/steel-rangers/orders.mjs";

export default class extends DialogHelper {
  get item() {
    return this.dialog.npc.getVariable("selectedItem", "");
  }

  chooseSpinel() {
    this.dialog.npc.setVariable("selectedItem", "electromagic-spinel");
  }

  chooseArmor() {
    this.dialog.npc.setVariable("selectedItem", "power-armor");
  }

  canOrderSpinel() {
    return Orders.isOrderable("electromagic-spinel");
  }

  canOrderArmor() {
    return Orders.isOrderable("power-armor");
  }

  canOrderForScribe() {
    return Orders.canOrderFor(this.item, Orders.recipients.scribe);
  }

  canOrderForElder() {
    return Orders.canOrderFor(this.item, Orders.recipients.elder);
  }

  // Nothing stops the order from being placed: it is the quartermaster who will recognize what it is
  placeForSelf() {
    Orders.place(this.item, Orders.recipients.self);
  }

  placeForScribe() {
    Orders.place(this.item, Orders.recipients.scribe);
  }

  placeForElder() {
    Orders.place(this.item, Orders.recipients.elder);
  }
}
