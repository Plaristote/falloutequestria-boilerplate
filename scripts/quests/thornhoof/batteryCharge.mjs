import {QuestHelper} from "../helpers.mjs";
import {checkManpower} from "../../behaviour/thornhoof/research.mjs";

export default class extends QuestHelper {
  initialize() {
    this.model.location = "thornhoof";
    this.model.addObjective("choose-spell", this.tr("choose-spell"));
  }

  // spell: "frost", "lullaby" or "mend". The battery only takes one.
  choose(spell) {
    game.setVariable("thornhoofBatterySpell", spell);
    this.model.setVariable("spell", spell);
    this.model.completeObjective("choose-spell");
    this.model.completed = true;
    checkManpower();
  }

  getDescription() {
    let html = "<p>" + this.tr("description") + "</p>";

    if (this.model.hasVariable("spell"))
      html += "<p>" + this.tr(`desc-${this.model.getVariable("spell")}`) + "</p>";
    return html;
  }

  get xpReward() {
    return 500;
  }
}
