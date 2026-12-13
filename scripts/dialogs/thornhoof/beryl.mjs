import DialogHelper from "../helpers.mjs";
import * as Research from "../../behaviour/thornhoof/research.mjs";
import * as Herd from "../../quests/thornhoof/herdState.mjs";

const receiver = "resonator-receiver";
const stone = "crystal-companion";
const quest = name => game.quests.getQuest(`thornhoof/${name}`);

export default class extends DialogHelper {
  entryText() {
    const research = Research.startResearch();

    if (research.inProgress) {
      research.script.meetBeryl();
      return { textKey: "intro", mood: "smile" };
    }
    return { textKey: "entry" };
  }

  get resonator() { return quest("resonator"); }

  canTalkSearch() { return !!this.resonator?.inProgress; }
  canTalkCharge() { return !!quest("batteryCharge")?.inProgress; }
  canTalkLevy() { return !!quest("levy") && !Herd.isBattleStarted(); }

  needsReceiverRepair() {
    return this.canTalkSearch() && this.resonator.hasObjective("repair-receiver")
      && !this.resonator.isObjectiveCompleted("repair-receiver") && !!game.player.inventory.getItemOfType(receiver);
  }

  canRepair() {
    return this.needsReceiverRepair() && game.player.statistics.repair >= 80;
  }

  canGiveParts() {
    return this.needsReceiverRepair() && !!this.resonator.hasVariable("boughtParts");
  }

  repair() {
    this.resonator.script.repairReceiver();
  }

  canGiveStone() {
    return this.canTalkSearch() && !this.resonator.isObjectiveCompleted("tuning-stone")
      && !!game.player.inventory.getItemOfType(stone);
  }

  giveStone() {
    game.player.inventory.removeItemOfType(stone);
    this.resonator.script.giveTuningStone();
  }

  canReportBearings() {
    return this.canTalkSearch() && this.resonator.script.bearingsTaken;
  }

  plotCamp() {
    this.resonator.script.plotCamp();
  }

  canTellCamp() {
    return this.canTalkSearch() && !this.canReportBearings() && Herd.playerKnowsHerdCamp();
  }

  tellCamp() {
    Herd.locateCamp();
  }

  canChargeLullaby() {
    return game.getVariable("shamanTaughtLullaby", 0) == 1 || game.player.statistics.spellcasting >= 100;
  }

  canChargeMend() {
    return !Research.isResearchWiped() && game.getVariable("scrollRetriesMend", 0) == 1;
  }

  chargeFrost() { quest("batteryCharge").script.choose("frost"); }
  chargeLullaby() { quest("batteryCharge").script.choose("lullaby"); }
  chargeMend() { quest("batteryCharge").script.choose("mend"); }

  get volunteerCount() {
    return Research.volunteerCount();
  }
}
