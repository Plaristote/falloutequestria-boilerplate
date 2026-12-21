import {CharacterBehaviour} from "../character.mjs";
import {CompanionCharacter} from "../components/companion.mjs";
import {DealWithRathian} from "./flags.mjs";

function gaveUpSentinel(model) {
  const flag = model.getVariable("dealWithRathian");
  return (flag & DealWithRathian.GaveUpSentinel) > 0;
}

export default class Rathian extends CompanionCharacter {
  get canSplitUp() {
    return false;
  }

  get freeTrade() {
    return false;
  }

  get trackingQuest() {
    return game.quests.getQuest("stable-103/rathian");
  }

  get questStarted() {
    const quest = this.trackingQuest;

    return !!quest && !quest.hidden;
  }

  get shouldBeAtJunkville() {
    return !this.questStarted || gaveUpSentinel(this.model);
  }

  get shouldBeAtGoldenHerd() {
    return this.questStarted && !this.trackingQuest.failed && !this.trackingQuest.isObjectiveCompleted("trackCulprit");
  }

  get shouldGetSentinelWithPlayer() {
    return this.model.hasVariable("acquireSentinelWithPlayer");
  }
}
