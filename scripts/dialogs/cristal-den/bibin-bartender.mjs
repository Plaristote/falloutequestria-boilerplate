import {BarkeepHelper} from "../barkeep.mjs";
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";
import {shouldWarnBibinWantsToSeePlayer} from "../../quests/cristal-den/bibins-meeting.mjs";

class Dialog extends BarkeepHelper {
  constructor(dialog) {
    super(dialog, [
      { name: "bibin's brew", price: 2, onDrink: "drunk" },
      { name: "whiskey",      price: 5, onDrink: "drunk" },
      { name: "sparkeCola",   price: 6 }
    ]);
  }

  onSpeakAboutMeetingBibin() {
    if (shouldWarnBibinWantsToSeePlayer()) {
      requireQuest("cristal-den/bibins-meeting", QuestFlags.NormalQuest);
      return { text: this.dialog.tr("about-place/bibin-meeting-invited"), mood: "smile" };
    }
    requireQuest("cristal-den/bibins-meeting", QuestFlags.NormalQuest);
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
