import {bittyDead, potiokRuleEnded} from "../quests/cristal-den/potioks.mjs";
import {getHerdOutcome, isWastelandConquered} from "./herdOutcome.mjs";
import {ruler, knowsHillburrow, hillburrowJoins} from "./federationState.mjs";
import {areDenSlaversDead} from "../characters/cristal-den/slavers/denSlaversDead.mjs";

const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Hillburrow art

function slide(subtitle, duration) {
  return { image, subtitle, duration };
}

function getQuest(name) {
  return game.quests.getQuest(name);
}

// The Potioks hold Hillburrow through Bitty and her guards, so the town is free
// once the guards are dead (the slave riot), Bitty is dead, or the dynasty is gone.
function potioksStillRuleHillburrow() {
  const riot = getQuest("hillburrow/slaveRiot");

  if (riot && riot.isObjectiveCompleted("killPotioks"))
    return false;
  return !bittyDead() && !potiokRuleEnded();
}

function getSheriffState() {
  const sheriff = game.getCharacter("hillburrow/sheriff");
  const quest = getQuest("hillburrow/oldSheriffMurder");
  const bibinDead = game.hasVariable("bibinDead");
  const joined = !!quest && quest.script.hasEvent("vendettaPartnership");

  return {
    // NOTE: nothing records "has talked to the sheriff", so any trace of her will do.
    met: !!quest || (!!sheriff && (sheriff.hasVariable("knowsPlayerName") || joined)),
    alive: !!sheriff && sheriff.isAlive(),
    joined,
    diedFighting: !!quest && quest.hasVariable("vengeanceFailure"),
    murderSolved: !!quest && (quest.isObjectiveCompleted("solveMurder") || quest.isObjectiveCompleted("avenged") || bibinDead),
    // Rathian's empire or Sombra's tyranny swallows the Potioks' hold on the region, so it never stops her from staying
    potioksRule: potioksStillRuleHillburrow() && ruler() !== "rathian" && ruler() !== "sombra",
    ruler: ruler()
  };
}

function getSheriffSlides(state) {
  if (!state.met)
    return [];
  if (!state.alive) {
    if (state.joined)
      return [slide("Itchy Powder left Hillburrow to follow you, and never came back. She died on the road, in the company of the pony who had finally given her old sheriff's death a meaning. Hillburrow never got to say goodbye.", 10000)];
    if (state.diedFighting)
      return [slide("Itchy Powder went after the pony who had killed her predecessor, and did not survive the fight. Hillburrow buried a second sheriff.", 8000)];
    return [slide("Itchy Powder never saw the end of her first year as sheriff. Hillburrow went on without anypony to enforce its laws, and everypony got used to it.", 8000)];
  }

  const opening = state.joined ? "When her adventures at your side were over, " : "";
  if (state.potioksRule || !state.murderSolved) {
    const reason = state.potioksRule && !state.murderSolved
      ? "With the Potioks still holding the town and her predecessor's killer never found, she saw nothing left to protect."
      : state.potioksRule
        ? "The Potioks were still holding Hillburrow, and a sheriff who answered to them was no sheriff at all."
        : "Her predecessor's killer was never found, and she could not bring herself to wear his badge over his grave.";
    return [slide(`${opening}Itchy Powder left Hillburrow by herself. ${reason} She rode out one morning, and nopony ever saw her again.`, 11000)];
  }
  if (state.ruler === "rathian" || state.ruler === "sombra") {
    const masters = state.ruler === "rathian" ? "the New Crystal Empire's new masters" : "the governors of your Crystal Empire";
    const empire = state.ruler === "rathian" ? "The Empire" : "Your Empire";

    return [slide(`${opening}Itchy Powder stayed in Hillburrow. Her predecessor's murder was solved and the town was its own again, and the villagers made her Mayor. She tried to defend their rights against ${masters}. It did not go well. ${empire} made an example of her, and its police executed her in the village square, where everypony could watch.`, 14000)];
  }
  return [slide(`${opening}Itchy Powder stayed in Hillburrow. Her predecessor's murder was solved and the town was its own again, and she kept the peace with a firm hoof and a fair mind. Ponies came to trust her more than anypony before her, and in time they elected her Mayor.${state.ruler === "player" && hillburrowJoins() ? " When Hillburrow joined the Crystal Federation, she was the one who spoke for it." : ""}`, 12000)];
}

function getRainyState() {
  const rainy = game.getCharacter("hillburrow/rainy-purple");
  const riot = getQuest("hillburrow/slaveRiot");
  const vendetta = getQuest("cristal-den/rainy-purple-vendetta");
  const killedInRiot = !!riot && riot.hasVariable("rainyDead");
  const killedInVendetta = !!vendetta && vendetta.getVariable("rainyPurpleKilled", 0) == 1;

  return {
    // NOTE: nothing records "has talked to Rainy Purple" either.
    met: !!riot || !!vendetta || (!!rainy && rainy.hasVariable("proposed-help")),
    alive: !!rainy && rainy.isAlive() && !killedInRiot && !killedInVendetta,
    killedInRiot,
    vendetta: !!vendetta,
    joined: !!vendetta && vendetta.isObjectiveCompleted("join"),
    vendettaDone: !!vendetta && vendetta.completed && !vendetta.failed,
    // The riot never freed her: she is still a slave at the mine, unless the guards are gone
    stillSlave: !riot || !(riot.isObjectiveCompleted("killPotioks") || (riot.completed && !riot.failed)),
    slaversDead: !!vendetta && vendetta.isObjectiveCompleted("killSlavers"),
    // The slavers died before she could go after them, so she stays behind with nothing left to avenge
    slaversAlreadyDead: areDenSlaversDead()
  };
}

// The Empire's slavery ban frees her, and she turns the fury of a lifetime in chains into the Empire's justice
function getRainyEmpireSlides(freed) {
  return [
    freed
      ? slide("Rainy Purple lived to see the slavers of Crystal Den fall, and found that nothing was left to get up for. Then the New Crystal Empire banned slavery everywhere, and began hunting those who carried on the trade. She enlisted the next morning, and the slavers of the wasteland learned her name.", 12000)
      : slide("When the New Crystal Empire banned slavery, the chains came off Rainy Purple without anypony asking her. She did not go home, if she had one. She enlisted that same week to enforce the ban, and the slavers of the wasteland learned her name.", 12000),
    slide("She was good at it, and the Empire noticed. The courts found a use for a mare nopony could bribe or frighten, and made her their executor. She carried out the death penalty on countless ponies. Some were slavers who had earned the rope. Many were nothing of the sort. She never asked which, and slept less every year.", 15000)
  ];
}

function getRainySlides(state) {
  if (!state.met)
    return [];
  if (!state.alive) {
    if (state.killedInRiot)
      return [slide("Rainy Purple never got to see the slavers pay. She fell in the slave riot at Hillburrow, with a stolen weapon in her hooves and her chains finally broken.", 9000)];
    if (state.vendetta && !state.joined)
      return [slide("Rainy Purple went after the slavers of Crystal Den by herself. She did not come back. The slave pens kept their locks, and nopony told her story.", 9000)];
    if (state.slaversDead)
      return [slide("Rainy Purple did not live to see it, but the slavers who had destroyed her life fell to the same fight that killed her.", 9000)];
    return [slide("Rainy Purple died with her vengeance unfinished, and nopony was left to carry it on.", 7000)];
  }
  if (state.stillSlave && !state.vendetta) {
    if (ruler() === "rathian")
      return getRainyEmpireSlides(false);
    return [slide("Rainy Purple never left the coal mine of Hillburrow. She was still breaking coal when she died in her chains, and nopony came to cut them.", 9000)];
  }
  if (state.vendettaDone || state.slaversAlreadyDead) {
    if (ruler() === "rathian")
      return getRainyEmpireSlides(true);
    return [slide("Rainy Purple lived to see the slavers fall, and found that nothing was left to get up for. She settled in at the Café of Crystal Derams, with a bottle and a quiet corner. Every day the bottles got bigger, and the visits fewer. Eventually, she took her own life. Nopony at the bar was surprised, and everypony felt a little guilty.", 14000)];
  }
  return [slide("Rainy Purple was free of her chains, but not of the slavers who had put them on her. She still lived in Hillburrow, waiting for someone to help her settle her score.", 9000)];
}

// Sentinel's new order, as Hillburrow lived it. Only for a player who set hoof in the village.
function getSentinelSlides(touched) {
  if (!touched)
    return [];
  switch (ruler()) {
  case "rathian":
    return [slide("Under the New Crystal Empire, Hillburrow's coal mine was manned by robots, and the ponies who had dug it for generations were sent home. The coal belonged to whatever the Empire judged useful. Its industry got cheap energy, and the villagers got the cold: the winters stayed as hard as ever, and the first one was the deadliest.", 14000)];
  case "player":
    if (hillburrowJoins())
      return [slide("Hillburrow had no reason to doubt you, and joined the Crystal Federation. Its coal went to the Federation's workshops at a fair price, and in exchange Sentinel's patrols kept the roads open. The winters were still cold, but nopony in the village had to face them alone anymore.", 12000)];
    return [slide("Hillburrow did not trust the Crystal Federation, and said so. It kept its mine, its sheriff and its doors closed to the Federation's envoys. Sentinel's patrols never crossed the village line, but the roads around it grew quieter, and the winters, colder.", 12000)];
  case "sombra":
    return [slide("Sentinel's machines came to Hillburrow without a word. They took the mine and the coal, and the villagers could only watch the cart of black stones roll toward your throne.", 10000)];
  }
  return [];
}

export default function getHillburrowSlides() {
  // Taken or sacked by the Golden Herd: the Golden Herd slides tell it
  if (isWastelandConquered(getHerdOutcome()))
    return [];
  const sheriff = getSheriffState();
  const rainy = getRainyState();

  return [
    ...getSheriffSlides(sheriff),
    ...getRainySlides(rainy),
    ...getSentinelSlides(knowsHillburrow() || sheriff.met || rainy.met)
  ];
}
