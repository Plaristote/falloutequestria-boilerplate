import {QuestFlags, requireQuest} from "../../quests/helpers.mjs";
import {triggerLearnWaterCarrierIdentity} from "../../quests/cristal-den/bibins-sabotage-delivery.mjs";
import * as Checks from "../../cmap/helpers/checks.mjs";

function triggerWaterCarrierLeadInSheriffQuest(self) {
  const quest    = self.sheriffMurderQuest;
  const event    = "talkedWithWaterCarrier";
  const eventAlt = "talkedWithWaterCarrierAlt";
  if (quest && self.dialog.npc.hasVariable("identity-known")) {

    if (quest.script.hasEvent("foundSheriffStarAlt")) {
      if (!quest.script.hasEvent(eventAlt)) quest.script.pushEvent(eventAlt);
      return ;
    }

    if (quest.script.hasEvent("doctorsAdvice")) {
      if (!quest.script.hasEvent(event)) quest.script.pushEvent(event);
      return ;
    }
  }
}

export function receiveSuitcaseEntryState() {
  const suitcase = game.player.inventory.getItemOfType("bibin-sabotage-suitcase");
  const suitcaseWasOpened = suitcase.script.isOpened;
  return suitcaseWasOpened ? "delivery-entry-suitcase-opened" : "delivery-entry";
}

class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
    triggerWaterCarrierLeadInSheriffQuest(this);
  }

  get sabotageQuest() {
    return requireQuest("hillburrow/sabotage", QuestFlags.HiddenQuest);
  }

  get deliveryQuest() {
    return game.quests.getQuest("cristal-den/bibins-sabotage-delivery");
  }

  get sheriffMurderQuest() {
    return game.quests.getQuest("hillburrow/oldSheriffMurder");
  }

  get identityKnown() {
    return this.dialog.npc.hasVariable("identity-known");
  }

  onLearnedIdentity() {
    this.dialog.npc.setVariable("identity-known", 1);
    triggerWaterCarrierLeadInSheriffQuest(this);
    triggerLearnWaterCarrierIdentity();
  }

  dynamiteHasBeenFound() {
    const quest = requireQuest("hillburrow/sabotage", QuestFlags.HiddenQuest);
    return quest.isObjectiveCompleted("findWaterCarrierDynamite");
  }

  // The doctor made the player suspect him: asking him where he was the night Scratchy Lead died
  canConfrontAboutSheriffMurder() {
    const quest = this.sheriffMurderQuest;

    return !!quest && quest.inProgress && quest.script.hasEvent("doctorsLeadsWithWaterCarrier")
        && !quest.script.hasEvent("waterCarrierConfessedMurder");
  }

  // The player ran Bibin's delivery to him: they are on the same side, as far as he knows
  hasDeliveredForBibin() {
    return !!this.deliveryQuest && this.deliveryQuest.isObjectiveCompleted("delivery");
  }

  // "We're both friends of Bibin": he either opens up, or sees through it and it is the same as being called a liar
  bibinFriendshipSpeech() {
    const winner = Checks.skillContest(game.player, this.dialog.npc, "speech", 20);

    return winner == game.player ? "sheriff-murder-confession" : "sheriff-murder-lie-called-out";
  }

  onConfessedSheriffMurder() {
    const quest = this.sheriffMurderQuest;

    quest.script.pushUniqueEvent("waterCarrierConfessedMurder");
    quest.completeObjective("findMurderer");
  }

  get sheriffStar() {
    return this.dialog.npc.inventory.getItemOfType("quest-hillburrow-murder-evidence");
  }

  waterCarrierHasSheriffStar() {
    return !!this.sheriffStar;
  }

  // He confessed, and still has the star
  canAskForSheriffStar() {
    const quest = this.sheriffMurderQuest;

    return !!quest && quest.inProgress && quest.script.hasEvent("waterCarrierConfessedMurder")
        && this.waterCarrierHasSheriffStar();
  }

  // The player takes the star for Itchy to see. The quest already knows about it, there is nothing left to reveal.
  onSheriffStarHandedOver() {
    const star = this.sheriffStar;

    if (!star)
      return ;
    this.dialog.npc.inventory.removeItem(star);
    star.setVariable("revealed", 1);
    this.dialog.player.inventory.addItem(star);
    this.sheriffMurderQuest.script.onItemPicked(star);
  }

  onConfrontedAboutSheriffMurder() {
  }

  canAskAboutSabotage() {
    return this.sabotageQuest && !this.sabotageQuest.hidden;
  }

  intimidationAttempt() {
    const winner = Checks.skillContest(game.player, this.dialog.npc, "strength", 3);

    return `sabotage-intimidation-${winner == game.player ? "success" : "fail"}`;
  }

  canConvinceToConfess() {
    return this.dialog.player.statistics.speech >= 89;
  }

  findOutDynamiteFromNpc() {
    const quest = game.quests.addQuest("hillburrow/sabotage", QuestFlags.HiddenQuest);
    quest.completeObjective("findSuspect");
  }

  onConfessionHeard() {
    this.sabotageQuest.script.onWaterCarrierConfessed();
  }

  onLearnAboutBibinInvolvment() {
    this.sabotageQuest.script.discoverBibinInvolvement();
  }

  // He lied about the night of the murder and was called out on it
  onCalledOutAboutSheriffMurder() {
    this.sheriffMurderQuest.script.pushUniqueEvent("calledOutWaterCarrier");
  }

  startFight() {
    this.sabotageQuest.script.foughtWaterCarrier = true;
    this.turnOnPlayer();
  }

  // Same as being cornered about the sabotage, without being part of the sabotage story
  startMurderFight() {
    this.turnOnPlayer();
  }

  turnOnPlayer() {
    this.dialog.npc.statistics.faction = "";
    this.dialog.npc.setAsEnemy(game.player);
  }

  takeToPotiokBoss() {
    this.sabotageQuest.script.startWaterCarrierScene();
  }

  hasBibinDeliveryQuest() {
    return this.identityKnown && this.deliveryQuest && game.player.inventory.count("bibin-sabotage-suitcase") > 0;
  }

  onMakeDelivery() {
    return receiveSuitcaseEntryState();
  }

  onDeliveryDone() {
    const suitcase = game.player.inventory.getItemOfType("bibin-sabotage-suitcase");
    const suitcaseWasOpened = suitcase.script.isOpened;

    suitcase.script.giveTo(this.dialog.npc);
    this.deliveryQuest.completeObjective("delivery");
  }

  deliveryTryToLearnSuitcaseContents() {
    const winner = Checks.skillContest(game.player, this.dialog.npc, "speech", 20);
    return winner == game.player ? "delivery-contents-success" : "delivery-contents-failure";
  }

  onDeliveryLearnedSuitcaseContents() {
    const quest = requireQuest("hillburrow/sabotage", QuestFlags.HiddenQuest);
    quest.script.onWaterCarrierConfessed();
    this.onLearnAboutBibinInvolvment();
  }

  canAskDeliveryPassword() {
    return !this.deliveryQuest.isObjectiveCompleted("ask-password");
  }

  onDeliveryLearnedPassword() {
    this.deliveryQuest.completeObjective("ask-password");
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
