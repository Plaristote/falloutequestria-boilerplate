import CharacterBehaviour from "./../shop-owner.mjs";

export default class extends CharacterBehaviour {
  get deathAttribution() { return "suspected"; }
  get courage() { return 20; }

  constructor(model) {
    super(model);
    this.dialog = "cristal-den/librarian";
  }

  get bed() {
    return level.findObject("house#2.bed");
  }

  canSell(item) {
    return true;
  }
}
