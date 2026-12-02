import {GuardBehaviour} from "../../guard.mjs";
import {GuardComponent} from "../../components/guard.mjs"
import {RoutineComponent} from "../../../behaviour/routine.mjs";

export class Guard extends GuardBehaviour {
  constructor(parent) {
    super(parent);
    this.guardComponent = new GuardComponent(this);
    if (this.watchesBoxing) {
      this.routineComponent = new RoutineComponent(this, [
        {hour: "22", minute: "00", callback: "spectateBoxingMatches"},
        {hour: "02", minute: "01", callback: "backToPost"}
      ]);
    }
  }

  // Guards leave their post to watch the boxing matches, except the ones that must stay.
  get watchesBoxing() {
    return true;
  }

  // A guard that has been bribed does not report trespassers nor the escaping prisoner.
  get looksTheOtherWay() {
    return false;
  }

  spectateBoxingMatches() {
    const actions = this.model.actionQueue;
    const self = this;

    this.guardComponent.disable();
    actions.reset();
    actions.pushMoveToZone("ring-spectate");
    actions.pushLookAt(14, 22);
    actions.pushScript({
      onCancel: function() { self.model.tasks.addUniqueTask("spectateBoxingMatches", 1500 + Math.random() * 6500, 1); }
    });
    actions.start();
  }

  backToPost() {
    this.guardComponent.enable();
  }

  get cellRoom() {
    return level.findGroup("hostel.cell-room");
  }

  onCharacterDetected(character) {
    super.onCharacterDetected(character);
    if (this.looksTheOtherWay)
      return ;
    if (character == game.player && level.isInsideZone(this.cellRoom.controlZone, character)) {
      if (this.model.isEnemy(character))
        return ;
      level.addTextBubble(this.model, i18n.t("cristal-den-slum-bubbles.bibin-trespassing"), 3500, "red");
      this.model.setAsEnemy(character);
      this.model.fieldOfView.setEnemyDetected(character);
    }
    if (character.characterSheet === "cristal-den/bibins/potiok-spy") {
      if (this.model.isEnemy(character) || level.isInsideZone(this.cellRoom.controlZone, character))
        return ;
      level.addTextBubble(this.model, i18n.t("cristal-den-slum-bubbles.bibin-guard-prisoner-escaping"), 3250, "red");
      this.model.setAsEnemy(character);
      this.model.fieldOfView.setEnemyDetected(character);
    }
  }
}
