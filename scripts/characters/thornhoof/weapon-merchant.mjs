import ShopOwner from "./../shop-owner.mjs";
import {RoutineComponent} from "../../behaviour/routine.mjs";

export default class extends ShopOwner {
  get dialog() {
    return "thornhoof/weapon-merchant";
  }

  get shopShelfs() {
    return this.shop.findGroup("shelfs").objects;
  }

  get appartment() {
    return level.findGroup("marketplace.floor.appartment#2");
  }

  get bed() {
    return this.appartment.findObject("bed");
  }
}
