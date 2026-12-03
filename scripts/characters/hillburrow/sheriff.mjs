import {CharacterBehaviour} from "../character.mjs";
import {AlarmComponent} from "../components/alarm.mjs";
import {GuardComponent} from "../components/guard.mjs";
import {isAfterVengeanceSpeechEnabled, failVengeance} from "../../quests/hillburrow/oldSheriffMurder.mjs";

export class Sheriff extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.alarmComponent = new AlarmComponent(this);
    this.guardComponent = new GuardComponent(this);
  }

  onCharacterDetected(character) {
    if (this.alarmComponent.onCharacterDetected(character))
      return ;
    super.onCharacterDetected(character);
  }

  onTurnStart() {
    if (this.alarmComponent.onTurnStart())
      return true;
    return super.onTurnStart();
  }

  onActionQueueCompleted() {
    this.alarmComponent.onActionQueueCompleted();
    super.onActionQueueCompleted();
  }

  get deathAttribution() { return "obvious"; }
  get lawfulness() { return 90; }

  get dialog() {
    return "hillburrow/sheriff";
  }

  get speakOnDetection() {
    return isAfterVengeanceSpeechEnabled(this.model);
  }

  offscreenVengeance() {
    const actions = this.model.actionQueue;

    actions.pushMovement(0, 12);
    actions.pushScript(this.finalizeOffscreenVengeance.bind(this));
    actions.start();
  }

  finalizeOffscreenVengeance() {
    level.deleteObject(this.model);
    failVengeance();
  }
}
