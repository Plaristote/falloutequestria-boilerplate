import Merchant from "../merchant.mjs";
import {skillCheck} from "../../cmap/helpers/checks.mjs";
import {afterDialog} from "../../behaviour/spawn.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";
import * as Armor from "../../behaviour/steel-rangers/powerArmor.mjs";
import * as Orders from "../../behaviour/steel-rangers/orders.mjs";

const spinel = "electromagic-spinel";
const armor  = "power-armor";
// What a forged Power Armor order takes: three questions, each answered with a skill check (skill + d100 against
// the target). A third wrong answer is not allowed: the second one is the last.
const armorTargets = [105, 110, 115];
const maxStrikes = 2;
const strikesVar = "armorStrikes";

export default class extends Merchant {
  constructor(dialog) {
    super(dialog);
    this.armor1Speech  = () => this.argue(1, "speech");
    this.armor1Barter  = () => this.argue(1, "barter");
    this.armor2Speech  = () => this.argue(2, "speech");
    this.armor2Science = () => this.argue(2, "science");
    this.armor3Speech  = () => this.argue(3, "speech");
    this.armor3Barter  = () => this.argue(3, "barter");
  }

  // The small talk and the trade open up once he has introduced himself
  isIntroduced() {
    return this.dialog.npc.getVariable("introduced", 0) === 1;
  }

  markIntroduced() {
    this.dialog.npc.setVariable("introduced", 1);
  }

  canCollect() {
    return Armor.isSecured() && !Armor.isGiven() && Council.isRangerMember();
  }

  entryText() {
    if (this.canCollect())
      return { textKey: "entry-promised", mood: "smile" };
  }

  collect() {
    Armor.give();
  }

  // --- Orders ---

  canPickUpSpinel() {
    return !!Orders.find(spinel, Orders.recipients.scribe);
  }

  collectSpinel() {
    const shelf = level.findObject("storage-room.shelf#3");
    const quest = game.quests.getQuest("capital/find-spinel");

    Orders.remove(spinel, Orders.recipients.scribe);
    if (shelf && shelf.inventory.count(spinel) > 0)
      shelf.inventory.removeItemOfType(spinel, 1);
    game.player.inventory.addItemOfType(spinel);
    if (quest && quest.inProgress && !quest.isObjectiveCompleted("find-spinel"))
      quest.completeObjective("find-spinel");
  }

  // An order the player made out to themself: the quartermaster knows who wrote it
  canPickUpOwn() {
    return Orders.hasOrderFor(Orders.recipients.self);
  }

  canPickUpArmor() {
    return !!Orders.find(armor, Orders.recipients.elder) && !Armor.isGiven();
  }

  startArmorClaim() {
    this.dialog.npc.setVariable("armorRound", 1);
  }

  // Answers the quartermaster's question of the current round. Success moves on to the next one.
  argue(round, skill) {
    const npc = this.dialog.npc;

    if (skillCheck(game.player, skill, { target: armorTargets[round - 1] }))
      return round >= armorTargets.length ? "armor/convinced" : `armor/round-${round + 1}`;
    const strikes = npc.getVariable(strikesVar, 0) + 1;

    npc.setVariable(strikesVar, strikes);
    npc.setVariable("armorRound", round);
    return strikes >= maxStrikes ? "armor/caught" : "armor/strike";
  }

  retryArmor() {
    return `armor/round-${this.dialog.npc.getVariable("armorRound", 1)}`;
  }

  releaseArmor() {
    Orders.remove(armor, Orders.recipients.elder);
    Armor.giveByForgedOrder();
  }

  banishFromBunker() {
    afterDialog(this.dialog.npc, "banishFromBunker", () => Council.banish());
  }
}

