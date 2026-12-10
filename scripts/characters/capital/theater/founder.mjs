import {TheaterGhoul} from "./ghoul.mjs";

export default class extends TheaterGhoul {
  get dialogName() { return "capital/theater/founder"; }
  get bedName() { return "founder-room.bed"; }
  get defaultWorkPosition() { return { x: 15, y: 10, z: 0 }; }

  get dialog() {
    if (this.model.hasVariable("notTalking"))
      return null;
    return super.dialog;
  }

  get textBubbles() {
    if (this.model.hasVariable("notTalking"))
      return [{ content: i18n.t("dialogs.capital/theater/founder.brooding-bubble"), duration: 3000, color: "darkblue" }];
    return super.textBubbles;
  }

  startBrooding() {
    this.model.setVariable("notTalking", 1);
    this.model.tasks.addUniqueTask("endBroodingTask", 60*60*2*1000, 1);
  }

  endBroodingTask() {
    this.model.unsetVariable("notTalking");
  }
}
