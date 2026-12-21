import getRathianFate from "./rathian.mjs";
import {SentinelOutcome} from "../characters/rathian/flags.mjs";
import * as Lore from "../quests/stable-103/sentinelLore.mjs";

// Without the Rathian quest there is no Sentinel plot to tell, unless the game ended on it anyway:
// the Golden Herd fell before the Device came home (Rathian takes Sentinel, or the player wiped it out)
function rathianDiedBeforeSentinelPlotline() {
  const ending = game.getVariable("gameEnding");

  return !Lore.isRathianQuestStarted()
      && !["stable-hostile", "sentinel-rathian", "sentinel-destroyed", "sentinel-player", "sentinel-overmare"].includes(ending);
}

function getStableEndingState() {
  const celestialDevice = game.quests.getQuest("celestialDevice");
  const rathianQuest = game.quests.getQuest("stable-103/rathian");
  const gameEnding = game.getVariable("gameEnding", null);
  const sentinelOutcome = Lore.sentinelOutcome();
  const rathianFate = getRathianFate(rathianQuest);
  const rathianClaimedSentinel = sentinelOutcome === SentinelOutcome.AppliedToRathian;
  const overmareAlive = game.getVariable("overmareDead", 0) == 0;
  const sentinelLeftUntouched = gameEnding == null || gameEnding == "stable-betrayed" || gameEnding === "stable-opened";

  // NOTE: guessed flag name - nothing in what's been built so far ever
  // sets this. Whichever quest eventually lets the player tip off the
  // Steel Rangers about Sentinel should set it.
  const steelRangersWarned = game.hasVariable("steelRangersWarnedAboutSentinel");

  return {
    gameEnding,
    rathianQuestStarted: Lore.isRathianQuestStarted(),
    celestialDevice: !!celestialDevice && celestialDevice.completed,
    sentinelOutcome,
    rathianFate,
    rathianClaimedSentinel,
    overmareAlive,
    // Taking Sentinel makes the Overmare protest (see the Overmare terminal dialog): a good speech wins the dwellers over,
    // otherwise she keeps her seat. Without a protest, she is dead, or the dark magic took the player.
    wonOverStable: game.getVariable("overmareProtest", null) === "won",
    cursed: game.player.getBuff("dark-magic-buff") != null,
    sentinelLeftUntouched,
    steelRangersWarned
  };
}

function getStableSentinelSlides(state) {
  const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Sentinel art
  const texts = {
    "sentinel-overmare": "Sentinel woke for the first time in centuries, and answered exactly as it was built to: to the Overmare, and through her, to Stable 103. The robots that had slept alongside it took their places at last, ready to make good on a hundred-year-old promise.",
    "sentinel-player": state.overmareAlive
      ? (state.cursed
        ? "Sentinel woke, and chose to answer to you. The Overmare stepped aside, whatever she truly felt about it kept carefully to herself, and an army built for a purpose nopony alive still remembered finally had somepony to serve."
        : state.wonOverStable
          ? "Sentinel woke, and chose to answer to you. The Overmare protested, and demanded that it be put back to sleep. You stood before the dwellers of Stable 103 and spoke, and for the first time in a hundred years, they listened to somepony who was not their Overmare."
          : "Sentinel woke, and answered to you. It answered to the Overmare too, whose own imprint it carried. She protested, but she could not undo what was done, and neither of you could command it without the other.")
      : "Sentinel woke, and answered to you. The Overmare was dead, and the dwellers of Stable 103 had nopony else to look to.",
    "sentinel-rathian": "Sentinel woke for the first time in centuries. Under the command of Rathian, it conquered the Crystal Wasteland, and helped him build an authoritarian state.",
    "sentinel-destroyed": "Sentinel was gone, and with it, any hope - or threat - of the old world ever coming back to claim the Crystal Wasteland. For better or for worse, its long forgotten promises are never to be fulfilled."
  };
  const subtitle = texts[state.gameEnding];
  const slides = [];

  // The player never went looking for Rathian: nothing told them he knew about Sentinel
  if (state.gameEnding === "sentinel-rathian" && !state.rathianQuestStarted) {
    slides.push({
      image,
      subtitle: "One day, Rathian came to Stable 103. He knew what the Overmares had kept hidden for a century: a security system called Sentinel, asleep beneath the Stable. It answered to him. Robots rose from the underground, took the corridors, the reactor and the Overmare's office, and the Stable was his before anypony had finished sounding the alarm.",
      duration: 14000
    });
  }
  if (subtitle != undefined)
    slides.push({ image, subtitle, duration: 8000 });
  return slides;
}

function getStableOvermareSlides(state) {
  const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Overmare art
  let subtitle;

  if (state.gameEnding === "sentinel-rathian") {
    subtitle = state.overmareAlive
      ? "Rathian's first decree stripped the Overmare of her post. Stable 103 was reorganized under his rule: its engineers, its reserves and its dwellers were put to work for the New Crystal Empire."
      : "With the Overmare gone, nopony stood between Rathian and Stable 103. He reorganized it under his rule, and its engineers, its reserves and its dwellers were put to work for the New Crystal Empire.";
    return [{ image, subtitle, duration: 9000 }];
  }
  if (state.overmareAlive) {
    switch (state.gameEnding) {
      case "sentinel-overmare":
        subtitle = "The Overmare took up the burden her predecessors had always refused. Whatever came of Sentinel from here, it would be on her terms, and her conscience.";
        break ;
      case "sentinel-player":
        if (state.cursed)
          subtitle = "The Overmare kept her seat in Stable 103, ruling over dwellers who never learned just how close their home had come to changing forever - or at whose hooves.";
        else if (state.wonOverStable)
          subtitle = "The Overmare tried to stop you, but you convinced your fellow stable dwellers. They chose you as their new leader, and she stepped down. After preparating its people, the Stable opened up to the wasteland.";
        else
          subtitle = "The Overmare kept her seat in Stable 103, and her imprint kept her hoof on Sentinel. Yet had woken it up, and the Stable was now open to the outside world. You became Sentinel's operative, managing the army for the Overmare.";
        break ;
      case "stable-opened":
        subtitle = "The Overmare kept her office, and, for the first time in a hundred years, stopped pretending the world outside her door didn't exist.";
        break ;
      default:
        subtitle = "The Overmare remained exactly where she'd always been - ruling Stable 103 her way, certain, as ever, that she'd been right to keep it sealed.";
    }
  } else {
    if (state.gameEnding === "sentinel-player")
      return [{ image, subtitle: "The dwellers of Stable 103 accepted you as their leader. They had no Overmare left, and Sentinel's army stood at the doors. But they never stopped being wary: of you, and of what the wasteland had done to you.", duration: 10000 }];
    return [];
    /*subtitle = state.gameEnding === "sentinel-destroyed"
      ? "The Overmare didn't survive the night Sentinel was destroyed in front of her. Whatever she'd have said about it, she never got the chance."
      : "The Overmare didn't survive. Stable 103 would need a new Overmare - one who, this time, might not let its secrets cost quite so much.";*/
  }

  return [{ image, subtitle, duration: 7000 }];
}

function federationText(state) {
  const founding = "You did not replace the Crystal Wasteland's towns. You bound them: with Sentinel as its shield, you founded the Crystal Federation, a council in which each member kept its own laws and its own ponies. Whoever joined, and whoever refused, was a matter of what you had done for them.";
  const rumors = " Rumors travelled faster than facts about the rest: a protector, a warlord, a ghost story told to frighten foals, depending on who was telling it, and how far from Stable 103 they lived.";

  if (state.overmareAlive && state.wonOverStable)
    return founding + " Stable 103 opened its door to the world under Sentinel's protection, and you led it, and the Federation, from the Overmare's old office. The dwellers walked outside for the first time, and found a world that was waiting for them.";
  if (state.overmareAlive)
    return founding + " The Overmare kept Stable 103 closed, and kept her hoof on Sentinel. You managed the Federation's army from the shadows, and for years it was her seal beside yours on every order.";
  if (!state.overmareAlive)
    return founding + " From the Overmare's old office, you led Stable 103 and the Federation. The dwellers followed, and kept a careful eye on you." + rumors;
  return founding + rumors;
}

function getStableFutureSlides(state) {
  const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Crystal Wasteland/future art

  switch (state.gameEnding) {
    case "sentinel-rathian":
      return [{
        image,
        subtitle: "With Sentinel's power, Rathian founded the New Crystal Empire. The Steel Rangers accepted the new status quo and joined the empire: they stopped hoarding what they knew and started teaching it. Within a few years, schools opened in settlements that had never seen one; within a decade, apprentices who'd once scavenged for scrap were fixing generators, filtering water, printing books. None of it came free - Rathian's word was law, and Sentinel's patrols made sure everypony remembered it - but for a wasteland that had spent generations losing knowledge instead of gaining it, order paid for with obedience was, for many ponies, still worth the price.",
        duration: 20000
      }];

    case "sentinel-overmare":
      return [{
        image,
        subtitle: "With Sentinel's protection, Stable 103 stopped merely surviving the Crystal Wasteland and started shaping it. Trade routes bent toward its gates; smaller settlements, tired of scraping by alone, petitioned to join what the Overmare began calling the Republic. It wasn't democracy, not quite - a seat at the table cost caps, contracts, or leverage, and the old Stable families kept most of it - but it was stability, infrastructure, and safety on a scale the wasteland hadn't seen since before the War, and for many, that was enough to call it home.",
        duration: 15000
      }];

    case "sentinel-player":
      if (game.player.getBuff("dark-magic-buff") != null) {
        return [{
          image,
          subtitle: "Under your command, Sentinel's army secured the Crystal Wasteland town by town, and after a while, the ponies who first resisted you accepted you as their ruler. But something was changing within you, slowly and surely. You became known as a cruel King, ruling through tyranny, and while you resurrected the Crystal Empire, ponies sometimes remembered fondly of the old chaotic wasteland. To those who remember history, it appears doomed to repeat itself.",
          duration: 23000
        }];
      }
      return [{
        image,
        subtitle: federationText(state),
        duration: 16000
      }];

    case "sentinel-destroyed":
      if (state.overmareAlive) {
        return [{
          image,
          subtitle: "Stable 103 never learned how close Sentinel had come to waking. It was gone before the Overmare could decide what to do with it, and the door stayed shut, as it always had.",
          duration: 8000
        }];
      }
      return [{
        image,
        subtitle: "Without Sentinel, and without the Overmare who might have decided its fate, Stable 103 fell to whoever could hold onto her office next. The door survived. What waited behind it, from then on, was up to whichever Overmare came after her.",
        duration: 10000
      }];

    case "stable-hostile": {
      const base = [{
        image,
        subtitle: "You were chosen to save Stable 103. But the wasteland taught you otherwise, and in the end you turned on the community that had raised you. You walked out of its door for the last time, and nopony there ever saw you again.",
        duration: 9800
      }];
      if (!state.celestialDevice) {
        base.push({
          image,
          subtitle: "Without a Celestial Device, Stable 103 was not able to endure. Despite the Overmare's best effort to keep the community together, the door had to open one last time, spilling unprepared stable dwellers into the Crystal wasteland. Few survivors assimilated to the harsh reality of this new world. Most were killed, by bandits, monsters, or the people they thought were their close friends.",
          duration: 16350
        });
      }
      return base;
    }

    case "stable-opened":
      return [{
        image,
        subtitle: "With your help, the Overmare built relationships with the neighboring communities, and turned the Stable into a booming provider of arts and technology for the whole Crystal Wasteland.",
        duration: 8000
      }];

    default:
      return [{
        image,
        subtitle: "Stable 103 stayed exactly as it had always been: sealed, hidden, and closed - to you as well, for good. Whatever became of it after that, you'd never be let back in to see.",
        duration: 7000
      }];
  }
}

function getStableEpilogueSlides(state) {
  if (!state.sentinelLeftUntouched)
    return [];


  if (state.steelRangersWarned) {
    const image = "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg"; // TODO: replace with Steel Rangers/Stable 103 exterior art
    return [{
      image,
      subtitle: "Word of Sentinel reached the Steel Rangers eventually, and they came to collect it. Stable 103 fell to them without much of a fight. They never woke it either - not yet, anyway - but it belonged to them now, and maybe, someday, they'd change their mind. The dwellers who survived the takeover scattered into the wasteland; most found their way to Junkville, and, piece by piece, helped turn a dumpster into a town.",
      duration: 9000
    }];
  } else {
    return [];
  }
}

// Some slide for the future of the stable as stable-opened with sentinel not activated
// With your help, she built relationships with the neighboring communities, and turned the Stable into a booming provider of arts and technology for the whole Crystal Wasteland.

export default function getStableSlides() {
  if (rathianDiedBeforeSentinelPlotline()) {
    return [{
      image: "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg", // TODO: replace with Celestial Device homecoming art
      subtitle: "You brought the Celestial Device home, saving it from a slow death from starvation. If the wasteland had anything else in store for you, you managed to safely slip by it.",
      duration: 8000
    }];
  }

  const state = getStableEndingState();

  return [
    ...getStableSentinelSlides(state),
    ...getStableOvermareSlides(state),
    ...getStableFutureSlides(state),
    ...getStableEpilogueSlides(state)
  ];
}
