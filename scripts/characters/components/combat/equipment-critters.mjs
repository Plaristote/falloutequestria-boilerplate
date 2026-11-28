export default class {
  constructor(model) {
    this.model = model;
  }

  // Critters fight with what nature gave them: they never look for equipment
  get scavenges() { return false; }

  pickBestUseSlotToUseAgainst(target) {
    return "use-1";
  }

  swapWeapons() {
  }
}
