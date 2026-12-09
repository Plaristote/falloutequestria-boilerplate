import ShopOwner from "./../shop-owner.mjs";

export default class extends ShopOwner {
  constructor(model) {
    super(model);
    this.dialog = "cristal-den/doctor";
  }

  get bed() {
    return this.shop.findObject("bedroom.bed");
  }

  get bedroomDoor() {
    return this.shop.findObject("door#2");
  }

  unlockBedroomDoor() {
    const door = this.bedroomDoor;

    if (door)
      door.locked = false;
  }

  goToWork() {
    this.unlockBedroomDoor();
    super.goToWork();
  }

  goToSleep() {
    this.unlockBedroomDoor();
    super.goToSleep();
  }
}
