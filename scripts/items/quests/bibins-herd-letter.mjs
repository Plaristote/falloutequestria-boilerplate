import ItemBehaviour from "./../readable-note.mjs";
import {requireQuest, QuestFlags} from "./../../quests/helpers.mjs";

export default class extends ItemBehaviour {
  get noteContent() {
    return i18n.t("quests.cristal-den/investigate-bibin.herd-letter");
  }

  onNoteRead() {
    const quest = requireQuest("cristal-den/investigate-bibin", QuestFlags.HiddenQuest);
    super.onNoteRead();
    quest.script.pushUniqueEvent("read-herd-letter");
  }
}
