import Helper from "../helpers.mjs";
import {skillCheck} from "../../cmap/helpers/checks.mjs";
import {requireQuest, QuestFlags} from "../../quests/helpers.mjs";
import {isLaurieDead, getFargoGrudge, setFargoGrudge} from "../../behaviour/cristal-den/caravanLeadership.mjs";
import {isHerdUndefeated} from "../../quests/thornhoof/herdState.mjs";
import {isBibinBattleRecruiting} from "../../quests/cristal-den/bibins-final-battle.mjs";

export default class extends Helper {
  getEntryPoint() {
    switch (getFargoGrudge()) {
    case "pending":
      return "laurie/entry";
    case "refused":
      return "laurie/refused";
    }
  }

  // BEGIN Battle support: the Matriarch wants the caravaneers' fighters against Bibin
  get bibinBattleQuest() {
    return game.quests.getQuest("cristal-den/bibins-final-battle");
  }

  canAskBibinBattleSupport() {
    return isBibinBattleRecruiting() && !this.bibinBattleQuest.isObjectiveCompleted("recruitCaravaneers");
  }

  // The player has been asked to take the Thornhoof caravan (or did it): they know what the Herd is doing to the roads
  canArgueHerdWithKnowledge() {
    return !!game.quests.getQuest("thornhoof/caravan") && isHerdUndefeated();
  }

  // Without that knowledge, it takes some talent to make the same case
  canArgueHerdWithSpeech() {
    return !this.canArgueHerdWithKnowledge() && game.player.statistics.speech > 90;
  }

  onCaravaneersConvinced() {
    this.bibinBattleQuest.script.onCaravaneersRecruited();
  }
  // END Battle support

  onLaurieConfrontation() {
    const quest = game.quests.getQuest("thornhoof/caravan");

    setFargoGrudge("refused");
    if (!quest?.isObjectiveCompleted("convince-narbi-fargo"))
      return {textKey: "laurie/entry-unapproved"};
  }

  onLaurieForgiven() {
    setFargoGrudge("forgiven");
  }

  laurieTest(skill) {
    return skillCheck(game.player, skill, {dice: 100, target: 125});
  }

  laurieAccountTest() {
    if (!this.laurieTest("speech"))
      return "laurie/thrown-out";
  }

  laurieOddsTest() {
    if (!this.laurieTest("survival"))
      return "laurie/thrown-out";
  }

  laurieBarterTest() {
    if (!this.laurieTest("barter"))
      return "laurie/thrown-out";
  }

  lauriePromiseTest() {
    if (!this.laurieTest("speech"))
      return "laurie/thrown-out";
  }

  laurieShieldTest() {
    if (game.player.statistics.strength + game.player.statistics.endurance < 14)
      return "laurie/thrown-out";
  }

  get laurieCompensation() {
    return 2500;
  }

  canPayLaurieCompensation() {
    return game.player.inventory.count("bottlecaps") >= this.laurieCompensation;
  }

  payLaurieCompensation() {
    game.player.inventory.removeItemOfType("bottlecaps", this.laurieCompensation);
    this.dialog.npc.inventory.addItemOfType("bottlecaps", this.laurieCompensation);
  }

  deliveredLaurieCaravan() {
    return !!game.quests.getQuest("thornhoof/caravan")?.isObjectiveCompleted("lead-caravan");
  }

  onAcceptedCaravanWork() {
    game.setVariable("fargo-caravan-on", 1);
  }

  canPickCaravanSkill() {
    return !this.hasCaravanJob();
  }

  canPickGunnerSkill() {
    return !this.hasGhoulHunterJob();
  }

  hasCaravanJob() {
    return game.getVariable("fargo-caravan-on", 0) == 1;
  }

  hasGhoulHunterJob() {
    return game.getVariable("fargo-ghoul-hunter-on", 0) == 1;
  }

  hasInvestigateUnhausJob() {
    return !!game.quests.getQuest("unhaus/investigateUnhaus") || !!game.getVariable("toldFargoAboutChangelings");
  }

  hasAnyFargoJob() {
    return this.hasCaravanJob() || this.hasGhoulHunterJob() || this.hasInvestigateUnhausJob();
  }

  hasRemainingSkillJob() {
    return !this.hasCaravanJob() || !this.hasGhoulHunterJob() || this.canAcceptInvestigateUnhaus();
  }

  canAskForFirstJob() {
    return !this.hasAnyFargoJob();
  }

  canAskForMoreWork() {
    return this.hasAnyFargoJob() && this.hasRemainingSkillJob();
  }

  canAskAboutPlace() {
    return !this.hasAnyFargoJob();
  }

  canAskAboutCelestialDevice() {
    return this.hasAnyFargoJob();
  }

  hasNoMoreWorkToOffer() {
    return this.hasAnyFargoJob() && !this.hasRemainingSkillJob();
  }

  onEnterWorkAnswer() {
    game.setVariable("knowsLaurieIsCaravaneer", 1);
    if (this.dialog.previousAnswer === "work-ghoul-hunter-accept")
      return {text: this.dialog.tr("work-answer-too-weak"), mood: "cocky"};
    if (this.hasAnyFargoJob())
      return {text: this.dialog.tr("work-answer-repeat"), mood: "cocky"};
  }

  ghoulHunterLevelTest() {
    const partyLevels = game.playerParty.list.reduce(
      (total, character) => total + character.statistics.level / 2,
      0
    );
    const score = game.player.statistics.level + partyLevels;
    if (score < 10)
      return "work-answer";
  }

  onAcceptedGhoulHunterWork() {
    game.setVariable("fargo-ghoul-hunter-on", 1);
    if (isLaurieDead())
      return {textKey: "work-ghoul-hunter-start-without-laurie"};
  }

  getChangelingQuest() {
    return requireQuest("changelingQuest", QuestFlags.HiddenQuest);
  }

  hasFoundChangelingHive() {
    const quest = this.getChangelingQuest();
    return !!(quest && quest.isObjectiveCompleted("findLair"));
  }

  canAcceptInvestigateUnhaus() {
    return !game.quests.getQuest("unhaus/investigateUnhaus") && !this.hasFoundChangelingHive();
  }

  hasFoundUnhausSecretButNotToldFargo() {
    return this.hasFoundChangelingHive() && !game.getVariable("toldFargoAboutChangelings");
  }

  revealUnhaus() {
    game.worldmap.revealCity("unhaus");
  }

  acceptInvestigateUnhausQuest() {
    let quest = game.quests.getQuest("unhaus/investigateUnhaus");

    if (!quest)
      quest = game.quests.addQuest("unhaus/investigateUnhaus");
    quest.script.onFargoGaveQuest();
  }

  convinceFargoChangelingsTest() {
    if (!skillCheck(game.player, "speech", {dice: 50, target: 100}))
      return "work-investigator-not-convinced";
  }

  onFargoConvincedChangelingsReal() {
    game.setVariable("toldFargoAboutChangelings", 1);

    const investigateQuest = game.quests.getQuest("unhaus/investigateUnhaus");
    if (investigateQuest && !investigateQuest.completed) {
      investigateQuest.completeObjective("find-hive");
      investigateQuest.completed = true;
    }
    // TODO changeling detection spell quest ?
    //requireQuest("cristal-den/changelingDetectionSpell");
  }

  onEnterAboutEscort() {
    if (isLaurieDead())
      return {textKey: "thornhoof-caravan/about-escort-without-laurie", mood: "sad"};
  }

  hasThornhoofCaravanQuest() {
    const quest = game.quests.getQuest("thornhoof/caravan");
    return quest && !quest.isObjectiveCompleted("convince-narbi-fargo");
  }

  get thornhoofCaravanCost() {
    return 5000;
  }

  thornhoofCaravanCanPay() {
    return game.player.inventory.count("bottlecaps") >= this.thornhoofCaravanCost;
  }

  thornhoofCaravanIntimidateTest() {
    if (game.player.statistics.strength + game.player.statistics.endurance < 14)
      return "thornhoof-caravan/on-test-fail";
  }

  thornhoofCaravanSurvivalTest() {
    if (!skillCheck(game.player, "survival", {dice: 50, target: 100}))
      return "thornhoof-caravan/on-test-fail";
  }

  thornhoofCaravanConvinceTest() {
    const skill = game.player.statistics.speech > game.player.statistics.barter ? "speech" : "barter";
    if (!skillCheck(game.player, skill, {dice: 50, target: 100}))
      return "thornhoof-caravan/on-test-fail";
  }

  thornhoofCaravanAccepted() {
    const quest = game.quests.getQuest("thornhoof/caravan");
    quest.completeObjective("convince-narbi-fargo");
  }

  thornhoofCaravanAcceptedWithPayment() {
    const quest = game.quests.getQuest("thornhoof/caravan");
    quest.setVariable("paidInAdvance", this.thornhoofCaravanCost);
    this.thornhoofCaravanAccepted();
    game.player.inventory.removeItemOfType("bottlecaps", this.thornhoofCaravanCost);
    this.dialog.npc.inventory.addItemOfType("bottlecaps", this.thornhoofCaravanCost);
  }
}
