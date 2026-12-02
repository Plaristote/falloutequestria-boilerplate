// Curiosity: a character who hears something suspicious goes to look, then goes back to what it was doing.
//
// Going back means: if the character has a routine, the routine is resumed (it re-triggers by itself and the
// character goes wherever it is supposed to be at that time of the day); if it has none, it walks back to where
// it was standing when it heard the noise.
import {InvestigationReach, InvestigationWaitSeconds, InvestigationTimeout, FleeDistance, FleeWaitSeconds} from "./config.mjs";

const investigations = new Map();

const curiousBubbles = [1, 2, 3].map(n => ({ content: i18n.t(`incidents.bubbles.curious-${n}`), duration: 2500, color: "yellow" }));

const afraidBubbles = [1, 2, 3].map(n => ({ content: i18n.t(`incidents.bubbles.afraid-${n}`), duration: 2500, color: "orange" }));

function routineOf(character) {
  const routine = character.script?.routineComponent || character.script?.routine;

  return routine && typeof routine.triggerRoutine === "function" ? routine : null;
}

export function canInvestigate(character) {
  return character.script?.canInvestigate !== false && !!character.actionQueue;
}

// Who is out looking at something right now (for the debug overlay)
export function investigators() {
  return Array.from(investigations.keys()).filter(isInvestigating);
}

export function isInvestigating(character) {
  if (!investigations.has(character))
    return false;
  if (!character.isAlive() || character.unconscious) {
    investigations.delete(character);
    return false;
  }
  return true;
}

// Takes the character off whatever it was doing: remembers where it stood and whether its routine was running,
// pauses the routine, clears its queue. Does nothing if that was already done (the first state is the one to go back to).
function interrupt(character, bubbles) {
  if (!investigations.has(character)) {
    const routine = routineOf(character);

    investigations.set(character, {
      origin: { x: character.position.x, y: character.position.y, z: character.floor || 0 },
      routine,
      routineWasInterrupted: routine ? !!routine.interrupted : false
    });
    // Keeps the routine from sending the character elsewhere in the meantime
    if (routine)
      routine.interrupted = true;
  }
  character.actionQueue.reset();
  if (bubbles && typeof character.script?.displayRandomTextBubble === "function")
    character.script.displayRandomTextBubble(bubbles);
}

// Pushes the end of the episode on the queue, and a safety net in case the queue never gets there
function finishAfterQueue(character) {
  character.actionQueue.pushScript({
    onTrigger: () => scheduleEnd(character),
    onCancel:  () => scheduleEnd(character)
  });
  character.actionQueue.start();
  // A blocked path, a character stuck somewhere... it gives up and goes back anyway
  character.tasks.addUniqueTask("investigationTimeout", InvestigationTimeout, 1);
}

// Sends the character to look at `position`. Returns false if it was already busy investigating.
export function investigate(character, position) {
  if (isInvestigating(character))
    return false;
  const z = position.z !== undefined ? position.z : (character.floor || 0);

  interrupt(character, curiousBubbles);
  character.actionQueue.pushReachNear(Math.round(position.x), Math.round(position.y), z, InvestigationReach);
  character.actionQueue.pushLookAt(Math.round(position.x), Math.round(position.y));
  character.actionQueue.pushWait(InvestigationWaitSeconds);
  finishAfterQueue(character);
  return true;
}

// Sends a frightened character away from `from`, then back to what it was doing (cowards at a crime scene)
export function flee(character, from) {
  const dx = character.position.x - from.position.x;
  const dy = character.position.y - from.position.y;
  const length = Math.sqrt(dx * dx + dy * dy) || 1;

  interrupt(character, afraidBubbles);
  character.actionQueue.pushMovement(
    Math.round(character.position.x + dx / length * FleeDistance),
    Math.round(character.position.y + dy / length * FleeDistance),
    character.floor || 0
  );
  character.actionQueue.pushWait(FleeWaitSeconds);
  finishAfterQueue(character);
}

// The action queue is busy running the script that called us: leave it a moment before sending the character back
function scheduleEnd(character) {
  character.tasks.addUniqueTask("investigationEnded", 500, 1);
}

// Called by the tasks above (see CharacterBehaviour). Safe to call twice.
export function finish(character) {
  const entry = investigations.get(character);

  if (!entry)
    return ;
  investigations.delete(character);
  character.tasks.removeTask("investigationTimeout");
  character.tasks.removeTask("investigationEnded");
  if (!character.isAlive() || character.unconscious)
    return ;
  if (entry.routine)
    entry.routine.interrupted = entry.routineWasInterrupted;
  if (level.isInCombat(character))
    return ; // the fight decides where it goes now
  character.actionQueue.reset();
  if (entry.routine) {
    if (!entry.routine.interrupted) {
      try { entry.routine.triggerRoutine(); }
      catch (err) { console.log("awareness.mjs: could not resume routine:", err); }
    }
  } else {
    character.actionQueue.pushMovement(entry.origin.x, entry.origin.y, entry.origin.z);
    character.actionQueue.start();
  }
}
