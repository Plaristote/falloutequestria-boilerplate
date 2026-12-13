import LevelBase from "./thornhoof.mjs";
import HiddenRefugees from "./components/thornhoofHiddenRefugees.mjs";
import Laboratory from "./components/thornhoofLaboratory.mjs";

function isDustlockArrested() {
  const quest = game.quests.getQuest("thornhoof/leafQuest");
  return quest && quest.getVariable("dustlockArrested", 0) == 1;
}

function removeDustlock() {
  const character = level.findObject("dustlock-home.dustlock");
  if (character)
    level.deleteObject(character);
}

export default class extends LevelBase {
  constructor(model) {
    super(model);
    this.hiddenRefugees = new HiddenRefugees(this);
    this.laboratory = new Laboratory(this);
  }

  get interiorAmbiance() {
    return "town-tech-interior";
  }

  onLoaded() {
    super.onLoaded();
    this.hiddenRefugees.onLevelLoaded("thornhoof-industrial-zone");
    if (isDustlockArrested()) removeDustlock();
    this.placeResonatorReceiver();
    // The quest can start while the player is already here
    level.tasks.addUniqueTask("placeResonatorReceiver", 2000, 0);
  }

  placeResonatorReceiver() {
    if (level.hasVariable("receiverPlaced") || !game.quests.getQuest("thornhoof/resonator")?.inProgress)
      return ;
    level.findObject("warehouse.backroom.desk").inventory.addItemOfType("resonator-receiver");
    level.setVariable("receiverPlaced", 1);
  }

  onExit() {
    super.onExit();
    this.hiddenRefugees.onLevelExited("thornhoof-industrial-zone");
  }

  onZoneEntered(zoneName, character) {
    this.laboratory.onZoneEntered(zoneName, character);
  }
}
