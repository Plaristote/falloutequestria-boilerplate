// The towns that are not told by their own slides: Thornhoof and the Steel Rangers, under whoever holds Sentinel
import {
  ruler, knowsThornhoof, knowsRangers, rangersJoin, thornhoofJoins, isThornhoofDestroyed
} from "./federationState.mjs";

const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Federation art

function slide(subtitle, duration) {
  return { image, subtitle, duration };
}

function getRangersSlides() {
  if (!knowsRangers())
    return [];
  if (rangersJoin())
    return [slide("The Steel Rangers, who had once made you one of their own, took a seat in the Crystal Federation. The council vote was close. It was the pony who had worn their armor as an Initiate who carried it, and their knowledge and their fighters were the Federation's from then on.", 13000)];
  return [slide("The Steel Rangers did not join the Crystal Federation. They had never quite forgiven you, or learned to trust a machine that answered to anypony. They kept their distance, limited their trade with it, and watched Sentinel from their bunkers with a wariness that never went away.", 13000)];
}

function getThornhoofSlides() {
  if (!knowsThornhoof() || isThornhoofDestroyed())
    return [];
  if (thornhoofJoins())
    return [slide("Thornhoof, saved from the Golden Herd and with its walls still standing, sent its delegates to the Crystal Federation. Its forges worked for the Federation's needs, and its delegates were seldom shy about reminding the council of whom they had once fought beside.", 12000)];
  return [];
}

export default function getFederationSlides() {
  switch (ruler()) {
  case "player":
    return [...getThornhoofSlides(), ...getRangersSlides()];
  case "sombra":
    return knowsThornhoof() || knowsRangers()
      ? [slide("Thornhoof's forges and the Steel Rangers' bunkers were taken as Sentinel took everything else. Those who bowed kept their lives. Those who did not, did not.", 10000)]
      : [];
  }
  return [];
}
