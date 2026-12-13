// Who holds Crystal Den. Shared by the Crystal Den slides and the Golden Herd outcome.
import {HEIRS, isHeirDead, matriarchDead} from "../quests/cristal-den/potioks.mjs";
import {TROUT, getChosenHeir, isTroutDead, livingHeirs} from "../quests/cristal-den/heir-selection.mjs";

export {TROUT};

// "none" means no Potiok is left to take the seat. "contested" means several are, and none was named.
export function getPotiokSuccessor() {
  const chosen = getChosenHeir();

  if (chosen === TROUT && !isTroutDead())
    return TROUT;
  if (HEIRS[chosen] && !isHeirDead(chosen))
    return chosen;

  const heirs = livingHeirs();

  if (heirs.length > 1)
    return "contested";
  return heirs.length == 1 ? heirs[0] : "none";
}

// Bibin alive, and the Potiok assassination done or the Potiok line gone
export function getBibinState() {
  const bibinAlive = !game.hasVariable("bibinDead");
  const successor = getPotiokSuccessor();
  const dynastyDead = matriarchDead() && successor === "none";
  const assassination = game.quests.getQuest("cristal-den/bibins-potiok-assassination");

  return {
    bibinAlive,
    successor,
    dynastyDead,
    bibinRules: bibinAlive && (dynastyDead || !!(assassination && assassination.completed && !assassination.failed))
  };
}
