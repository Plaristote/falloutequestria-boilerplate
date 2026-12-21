import DialogHelper from "../helpers.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";
import * as Armor from "../../behaviour/steel-rangers/powerArmor.mjs";
import {afterDialog} from "../../behaviour/spawn.mjs";

// The Thornhoof audience: two points of argument convince the Elder
const pointsNeeded = 2;
const lieSpeech    = 100;
const targetSpeech = lieSpeech * 3 / 4;
const farmersSkill = 60; // outdoorsman or barter
const failedLiePenalty = -15;
const capsOffer    = 15000;
const honorReward  = 75;
const council = "thornhoof-council/";

export default class extends DialogHelper {
  constructor(dialog) {
    super(dialog);
    game.setVariable("rangerElderMet", 1); // his name can be used on a requisition (see orders.mjs)
  }

  getEntryPoint() {
    if (this.isAudiencePending())
      return council + "entry";
  }

  get quest() {
    return game.quests.getQuest("steel-rangers/reinforcements");
  }

  // The audience happens once: every way through it ends with a decision
  isAudiencePending() {
    return !!(this.quest && this.quest.inProgress) && Council.isReinforcementUseful();
  }

  get points() {
    return this.quest.getVariable("points", 0);
  }

  hasSaid(topic) {
    return this.quest.hasVariable(`said-${topic}`);
  }

  say(topic) {
    this.quest.setVariable(`said-${topic}`, 1);
  }

  // Adds to the Elder's reasons, and returns the accepting state once he has enough
  score(points, acceptedState = "plea-accepted") {
    this.quest.setVariable("points", this.points + points);
    if (this.points < pointsNeeded)
      return ;
    this.quest.script.convince();
    return council + acceptedState;
  }

  entryText() {
    this.quest.script.meetElder();
    return { textKey: council + (Council.isRangerMember() ? "entry-member" : "entry"), mood: "neutral" };
  }

  idleText() {
    if (this.quest && !this.quest.inProgress) {
      const accepted = !this.quest.failed;

      return { textKey: accepted ? "after-accepted" : "after-refused", mood: "neutral" };
    }
  }

  canAskWho() {
    return !this.hasSaid("who");
  }

  askedWho() {
    this.say("who");
  }

  get hoarfrostDead() {
    return game.getVariable("hoarfrostDead", 0) == 1;
  }

  canSayHoarfrostIsWell() {
    return !this.hoarfrostDead && !this.hasSaid("hoarfrost") && !Council.isRangerMember();
  }

  sayHoarfrostIsWell() {
    this.say("hoarfrost");
  }

  canReportHoarfrostDeath() {
    return this.hoarfrostDead && !this.hasSaid("hoarfrost");
  }

  reportHoarfrostDeath() {
    this.say("hoarfrost");
  }

  blameAssassin() {
    this.say("hoarfrost");
    return this.score(1);
  }

  canTalkAboutCouncil() {
    return !this.hasSaid("council");
  }

  // A good liar wins outright, a poor one only loses standing
  tellLie() {
    this.say("council");
    if (game.player.statistics.speech >= lieSpeech)
      return this.score(pointsNeeded, "lie-accepted");
    game.dataEngine.addReputation("steel-rangers", failedLiePenalty);
  }

  admitDisapproval() {
    this.say("council");
    this.quest.script.refuse("disapproved");
  }

  canArgueNextTarget() {
    return !this.hasSaid("target") && game.player.statistics.speech >= targetSpeech;
  }

  argueNextTarget() {
    this.say("target");
    return this.score(1);
  }

  canArgueFarmers() {
    const stats = game.player.statistics;

    return this.points >= 1 && !this.hasSaid("farmers")
        && (stats.outdoorsman >= farmersSkill || stats.barter >= farmersSkill);
  }

  argueFarmers() {
    this.say("farmers");
    return this.score(1);
  }

  giveUp() {
    this.quest.script.refuse("refused");
  }

  refusedText() {
    if (this.dialog.previousAnswer == council + "join-decline")
      return { textKey: council + "offer-again", mood: "neutral" };
    if (this.dialog.previousAnswer == council + "disapproved")
      return { textKey: council + "refused-disapproved", mood: "neutral" };
  }

  takeCaps() {
    game.player.inventory.addItemOfType("bottlecaps", capsOffer);
  }

  declineReward() {
    game.dataEngine.addReputation("steel-rangers", honorReward);
  }

  askForArmor() {
    if (Council.isRangerMember()) {
      Armor.secure();
      return council + "armor-member";
    }
  }

  acceptJoining() {
    Armor.secure();
  }

  // A summoned guest does not get to wander out on their own
  endAudience() {
    if (!Council.isVisiting())
      return ;
    const guard = level.findObject("council-guard#1");

    if (!guard || !guard.isAlive())
      return ;
    afterDialog(this.dialog.npc, "callEscort", () => {
      level.initializeDialog(guard, "steel-rangers/council-guard");
    });
  }
}
