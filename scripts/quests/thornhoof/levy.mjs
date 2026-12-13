import {QuestHelper} from "../helpers.mjs";
import {volunteersNeeded, volunteerCount, checkManpower} from "../../behaviour/thornhoof/research.mjs";

const fugitives = ["stitch", "root", "cleft"];

export default class extends QuestHelper {
  initialize() {
    this.model.location = "thornhoof";
    this.model.addObjective("recruit", this.tr("recruit"));
  }

  // Fugitives who were spared, or put to work, serve without being asked
  countFugitives() {
    const trial = game.quests.getQuest("thornhoof/refugeesFight");

    if (!trial || !(trial.script.refugeesSaved || trial.script.refugeesWork))
      return ;
    const count = fugitives.filter(name => game.getCharacter(`thornhoof/refugees/${name}`)?.isAlive()).length;
    if (count > 0)
      this.addVolunteers("fugitives", count);
  }

  hasRecruited(source) {
    return this.model.hasVariable(source);
  }

  // Each source only gives once. More than the minimum is welcome.
  addVolunteers(source, count) {
    if (this.hasRecruited(source))
      return ;
    this.model.setVariable(source, count);
    game.setVariable("thornhoofVolunteers", volunteerCount() + count);
    if (volunteerCount() >= volunteersNeeded && this.model.inProgress) {
      this.model.completeObjective("recruit");
      this.model.completed = true;
    }
    checkManpower();
  }

  getDescription() {
    return "<p>" + this.tr("description") + "</p><p>"
      + this.tr("desc-count", { count: volunteerCount() }) + "</p>";
  }

  get xpReward() {
    return 700;
  }
}
