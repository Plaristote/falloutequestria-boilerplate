import {areDenSlaversDead} from "../characters/cristal-den/slavers/denSlaversDead.mjs";
import {matriarchDead} from "../quests/cristal-den/potioks.mjs";
import {TROUT} from "../quests/cristal-den/heir-selection.mjs";
import {getPotiokSuccessor, getBibinState} from "./cristalDenState.mjs";
import {getHerdOutcome} from "./herdOutcome.mjs";
import {ruler, potioksJoin} from "./federationState.mjs";
import {isShadowPonySourceRemoved, areShadowPoniesCulled} from "../quests/cristal-den/ghoulExpedition.mjs";
import {isFargoDead} from "../behaviour/cristal-den/caravanLeadership.mjs";

const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Crystal Den art

function slide(subtitle, duration) {
  return { image, subtitle, duration };
}

function getCristalDenEndingState() {
  const {bibinAlive, successor, dynastyDead, bibinRules} = getBibinState();
  const herdOutcome = getHerdOutcome();
  const riotQuest = game.quests.getQuest("hillburrow/slaveRiot");
  const laurie = game.getCharacter("cristal-den/caravan-leader");

  return {
    touched: game.dataEngine.hasLevelBeenVisited("cristal-den-entrance")
          || game.dataEngine.hasLevelBeenVisited("cristal-den-center"),
    successor,
    matriarchAlive: !matriarchDead(),
    dynastyDead,
    bibinAlive,
    bibinRules,
    herdOutcome,
    herdRules: herdOutcome == "conquest-peaceful" || herdOutcome == "conquest-force",
    slaversDead: areDenSlaversDead(),
    hillburrowMineLost: !!(riotQuest && riotQuest.isObjectiveCompleted("killPotioks")),
    laurieAlive: !game.hasVariable("laurieDead") && (!laurie || laurie.isAlive()),
    fargoAlive: !isFargoDead(),
    rathianEmpire: game.getVariable("gameEnding", null) === "sentinel-rathian",
    ruler: ruler(),
    potioksJoin: potioksJoin(),
    shadowPoniesKilled: areShadowPoniesCulled(),
    shadowSourceRemoved: isShadowPonySourceRemoved()
  };
}

// Rathian holds Sentinel: the New Crystal Empire swallows Crystal Den, and its power struggles no longer matter
function getEmpireSlides(state) {
  let text;

  if (state.bibinRules) {
    text = "Bibin had taken Crystal Den from the Potioks, and had no intention of handing it to anypony else. He barred the gates and called the slums to the walls. Sentinel's machines took them in an afternoon, and Crystal Den joined the New Crystal Empire all the same.";
  } else if (state.dynastyDead) {
    text = "With no Potiok left to claim it and no Bibin to speak for the slums, Crystal Den had nopony to resist the New Crystal Empire. Rathian's envoys walked in through the open gates, and the town came under his rule without a single shot.";
  } else {
    text = "The Potioks barred the gates of Crystal Den and called every guard they had to the walls. It was over in a day. Sentinel's machines did not tire, did not bargain and did not bleed, and the family that had ruled the town for generations became a footnote in the New Crystal Empire's ledgers.";
  }
  return [slide(text, 12000)];
}

// The player holds Sentinel and builds a Federation out of the factions that are there: who joins, and who is made to
function getFederationSlides(state) {
  let text;

  if (state.bibinRules) {
    text = "Bibin had taken the seat of the Potioks, and he was not about to share it with a Crystal Federation. He called the slums to the walls and refused every envoy. Sentinel's machines took the town in an afternoon, and Bibin with it. Crystal Den joined the Federation anyway, with a governor of your choosing.";
  } else if (state.potioksJoin && state.bibinAlive) {
    text = "The Potioks, who owed you the seat they sat on, joined the Crystal Federation and kept Crystal Den. Bibin did not. He called the slums to arms against the Federation and its new member. Sentinel's machines crushed the revolt in a day, and the slums learned that the Federation did not tolerate its enemies, whatever its name.";
  } else if (state.potioksJoin) {
    text = "The Potioks, who owed you the seat they sat on, joined the Crystal Federation and kept Crystal Den. With the slums leaderless, nopony stood against it, and the town's walls, its guards and its markets were put at the Federation's service.";
  } else if (state.dynastyDead) {
    text = "With no Potiok left to claim it and no Bibin to speak for the slums, Crystal Den had nopony to resist the Crystal Federation. Its delegates walked in through the open gates, and the town joined without a single shot.";
  } else {
    text = "The Potioks owed you nothing, and refused to join the Crystal Federation. The Federation closed its roads to Crystal Den's caravans and lined its walls with Sentinel's machines, and the family that had ruled the town for generations had to choose between the walls and the Federation's table. In the end, they chose the table, and a place far down it." + (state.bibinAlive ? " Bibin held out in the slums a little longer, but he was alone, and he knew it." : "");
  }
  return [slide(text, 14000)];
}

function getTyrannySlides(state) {
  let text = "Crystal Den did not wait to be asked twice. Sentinel's machines were at its gates before the Potioks and Bibin had finished arguing over who should speak for the town. It joined your Crystal Empire as everything else did: whether it wanted to or not.";

  if (state.bibinRules)
    text = "Bibin barred the gates of Crystal Den and called the slums to the walls. It was over in a day, and Crystal Den joined your Crystal Empire as everything else did: whether it wanted to or not.";
  return [slide(text, 11000)];
}

function getEmpireSlaversSlides(state) {
  if (state.slaversDead)
    return [];
  return [slide("The New Crystal Empire banned slavery, and the slavers of Crystal Den were the first to feel it. Their convoys were turned back at the gates, their pens emptied, and their guild was dragged, one master after another, before the Empire's courts.", 11000)];
}

function getPotiokSlides(state) {
  if (state.herdOutcome == "conquest-force")
    return [slide("The Potioks held the walls of Crystal Den for nine days. When the Golden Herd broke through, the family was put to the sword or put in chains, and the seat they had occupied for generations went to a stallion who had never set hoof in the town before.", 12000)];
  if (state.herdRules)
    return [slide("The Potioks' long reign over Crystal Den ended with Bibin sitting in their place. He did not keep the seat for himself for long. When the Golden Herd marched in from Thornhoof, he opened the gates to them, and the town learned that it had traded one family of masters for an army of them.", 14000)];
  if (state.bibinRules)
    return [slide("The Potiok dynasty was no more. Bibin moved from his bar in the slums to the seat of power, with fine words about a new order. The names on the doors changed. The rents, the guards and the locks did not.", 11000)];
  if (state.dynastyDead)
    return [slide("With no Potiok left to claim it, the seat of Crystal Den went to whoever could hold it for a week. Enforcers, merchants and gang bosses carved the town between them, and many ponies came to speak almost fondly of the days when they only had one family to fear.", 12000)];

  const opening = state.matriarchAlive
    ? "When the Matriarch finally passed, "
    : "After the Matriarch's death, ";
  const texts = {
    "bitty": `${opening}Bitty Potiok took her seat, and ran the town the way she had run her mine: with a tight purse and a short temper. The coal came first, and everypony else a distant second. Crystal Den stayed in Potiok hooves, but it was not ruled well, only ruled hard.`,
    "rewan": `${opening}Rewan Potiok took her seat. He had spent years waiting for it, and spent the years that followed making sure nopony could take it from him. Rivals were bought or removed, the family's coffers filled, and the town's walls and pipes were left for later. He ruled cleverly, but mostly for himself.`,
    "crafty": `${opening}Crafty Potiok was pulled out of his workshop and put on her seat. He was no politician, and several of his inventions exploded in public. But pumps got repaired, farming tools reached the fields, and for once the town had a ruler more interested in making things than in taking them. All told, he ruled well.`,
    [TROUT]: `${opening}Trout Potiok took her seat, to general surprise. Nopony had expected much of him, yet the accounts balanced, the quarrels were settled quietly, and the town had never been so well managed. It had never been so shameless either: brothels, gambling halls and chem dens spread from street to street, and every secret whispered in them seemed to find its way to the new master. Crystal Den prospered as the wasteland's den of vice, and nopony thought to ask what its ruler was feeding on.`,
    "contested": state.matriarchAlive
      ? "The Matriarch put off naming an heir for as long as she lived. When she died, her heirs each claimed to be the one she would have chosen. The Potioks still ruled Crystal Den, in name, but they spent so long fighting each other that nopony was really governing it."
      : "The Matriarch died without naming an heir, and her family tore itself apart over her seat. The Potioks still ruled Crystal Den, in name, but they spent so long fighting each other that nopony was really governing it.",
    "none": "The Matriarch outlived every one of her heirs. She held on to Crystal Den with all the ruthlessness she had left, but there was nopony to hand it to, and all the town could do was wait to see who would fight for it."
  };

  return [slide(texts[state.successor], state.successor === TROUT ? 17000 : 12000)];
}

function getSlumsSlides(state) {
  if (state.herdRules && !state.bibinRules)
    return [slide("The ponies of the slums fought the Golden Herd with kitchen knives and bar stools, and lost. Those who survived were chained, and sent to dig and build for the new masters of Crystal Den.", 10000)];
  if (state.herdRules)
    return [slide("The ponies of the slums, who had been promised freedom, were the first to be put in chains. The Golden Herd called it earning their place. Whatever the name, the slummers who had cheered for Bibin now worked, ate and slept at the pleasure of their new masters.", 12000)];
  if (state.bibinRules)
    return [slide("In the slums, ponies waited for the new day Bibin had promised them. They are still waiting. Their champion had moved uptown, and the mud, the hunger and the long shifts stayed exactly where he had left them.", 10000)];
  if (state.bibinAlive)
    return [slide("The slums stayed poor, but they did not stay quite as miserable. Bibin remained among them, keeping the Potiok rent collectors at hoof's length and his bar open to anypony after a hard day. It was not the new world he talked about. It was still a little better than the old one.", 12000)];
  return [slide("Without Bibin, nopony spoke for the slums anymore. Its ponies went on as they had before: poor, tired, and one bad week away from the slave pens or worse.", 9000)];
}

function getSlaversSlides(state) {
  if (!state.slaversDead) {
    return [slide("The slavers of Crystal Den never lacked for customers. Business boomed, convoys of ponies in chains became a common sight on the roads of the Crystal Wasteland, and small settlements learned to keep a watch at night.", 11000)];
  }
  if (state.herdRules)
    return [slide("The slavers' guild of Crystal Den was gone, but its trade did not die with it. The Golden Herd had no need for middleponies: it took its own captives, and kept them.", 9000)];

  let text = "With the slavers' guild wiped out, no more convoys in chains left Crystal Den. The town felt it in its purse: the pens stood empty, and the mines and workshops that had run on slave labor struggled to find hooves.";

  if (state.hillburrowMineLost)
    text += " With the Hillburrow mine already lost to the Potioks, coal grew scarce, and the comfort that had set the town apart from the rest of the wasteland faded for good.";
  else
    text += " Coal from Hillburrow slowed to a trickle and prices climbed. In time, some employers started paying wages, grudgingly, while others sent for chains from further away.";
  return [slide(text, 14000)];
}

// What became of the shadow ponies near the capital, told the way each variant of the caravan slide needs it
function getShadowPoniesText(state, texts) {
  if (state.shadowPoniesKilled && state.shadowSourceRemoved)
    return texts.solved;
  if (state.shadowPoniesKilled)
    return texts.culled;
  if (state.shadowSourceRemoved)
    return texts.sourceRemoved;
  return texts.unsolved;
}

function getCaravanSlides(state) {
  let text;

  if (state.fargoAlive && state.laurieAlive) {
    text = "Narbie Fargo stayed at the head of his company, and Laurie stood at his side. The griffin who had never run from a fight proved just as stubborn with ledgers and contracts, and Fargo Caravans had rarely been so well led.";
    text += getShadowPoniesText(state, {
      solved: " With the shadow ponies gone and no more being made, their caravaners became famous as the ones who had reopened the capital's roads, and their influence soon reached far beyond Crystal Den.",
      culled: " Having put down the shadow ponies, their caravaners won fame and new contracts. But the thing that made them was still down there, and every so often, a convoy near the capital failed to come back.",
      sourceRemoved: " No new shadow ponies came out of the capital, though few knew why. Those already roaming still preyed on convoys, and it took many hard years for the roads to grow safe.",
      unsolved: " The shadows near the capital still haunted their routes, and every season they had to choose which roads were worth the lives."
    });
  } else if (state.fargoAlive) {
    text = "Laurie's death was a heavy blow, but Narbie Fargo refused to let his company die with her. He put a veteran caravaner in her place and kept the ledgers himself. Fargo Caravans held together, though it never again had a leader who rode into the shadows first.";
    text += getShadowPoniesText(state, {
      solved: " With the shadow ponies gone and no more being made, the roads around the capital grew safe again, and the company slowly won back everything it had lost.",
      culled: " The shadow ponies were put down and the contracts came back. But the thing that made them was still down there, and every so often, a convoy near the capital failed to come back.",
      sourceRemoved: " No new shadow ponies came out of the capital, though few knew why. Those already roaming still preyed on his convoys, and the company paid for every one of those seasons.",
      unsolved: " The shadows near the capital still haunted his routes, and every season he had to choose which roads were worth the lives."
    });
  } else if (state.laurieAlive) {
    text = "When Narbie Fargo died, many expected his caravans to die with him. Instead, Laurie stepped up. The griffin who had never run from a fight proved just as stubborn with ledgers and contracts, and Fargo Caravans had rarely been so well led.";
    text += getShadowPoniesText(state, {
      solved: " With the shadow ponies gone and no more being made, her caravaners became famous as the ones who had reopened the capital's roads, and their influence soon reached far beyond Crystal Den.",
      culled: " Having put down the shadow ponies, her caravaners won fame and new contracts. But the thing that made them was still down there, and every so often, a convoy near the capital failed to come back.",
      sourceRemoved: " No new shadow ponies came out of the capital, though few knew why. Those already roaming still preyed on convoys, and it took many hard years for the roads to grow safe.",
      unsolved: " The shadows near the capital still haunted her routes, and every season she had to choose which roads were worth the lives."
    });
  } else {
    text = "Narbie Fargo's death left the caravaners with nopony to run the business, and without Laurie, nopony to rally them either. The crews drifted apart, one contract at a time, and traders from faraway lands moved in to take over the routes.";
    text += getShadowPoniesText(state, {
      solved: " They found the roads around the capital safer than they had been in years, and few remembered whom they had to thank for it.",
      culled: " For a while they enjoyed the roads that Fargo's ponies had helped clear, until new shadows began to creep out of the capital.",
      sourceRemoved: " They had to fight their way past the last of the shadow ponies, but at least no new ones came to replace them.",
      unsolved: " Many of them learned about the shadows near the capital the hard way."
    });
  }
  return [slide(text, 15000)];
}

export default function getCristalDenSlides() {
  const state = getCristalDenEndingState();

  if (!state.touched)
    return [];
  // Sacked, or swallowed by Stormhide's Sentinel: the Golden Herd slides tell it
  if (state.herdOutcome == "sack" || state.herdOutcome == "stormhide-sentinel")
    return [];
  // The New Crystal Empire absorbed the town: its power struggles no longer matter
  if (state.rathianEmpire) {
    return [
      ...getEmpireSlides(state),
      ...getEmpireSlaversSlides(state),
      ...getCaravanSlides(state)
    ];
  }
  // Sentinel serves the player: a Federation of the factions, or a crown if the dark magic took them
  if (state.ruler === "player" || state.ruler === "sombra") {
    return [
      ...(state.ruler === "player" ? getFederationSlides(state) : getTyrannySlides(state)),
      ...getSlaversSlides(state),
      ...getCaravanSlides(state)
    ];
  }
  // Conquered, the caravans do not run as they used to
  return [
    ...getPotiokSlides(state),
    ...getSlumsSlides(state),
    ...getSlaversSlides(state),
    ...(state.herdRules ? [] : getCaravanSlides(state))
  ];
}
