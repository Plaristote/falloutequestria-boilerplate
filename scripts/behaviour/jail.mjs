import {serveSentence} from "./incidents/index.mjs";
import {getHeat} from "./incidents/heat.mjs";
import {sentenceMinutes} from "./incidents/config.mjs";
import {getGuards} from "./incidents/guards.mjs";

// The sentence being served, if any, wherever the player is: { level, path, cell }
const sentenceKey = "jailSentence";

function currentSentence() {
  return game.hasVariable(sentenceKey) ? JSON.parse(game.getVariable(sentenceKey)) : null;
}

function jailForSentence(sentence) {
  return level.name === sentence.level ? level.findGroup(sentence.path)?.script : null;
}

export function getJail() {
  try { return level.script?.jail || null; }
  catch (err) { return null; }
}

export function canArrest() {
  return getJail() != null;
}

// The player is about to be locked up: nobody is after them anymore. A guard still looking for the player would
// keep trying to path to a cell it cannot enter.
function calmGuards() {
  getGuards().forEach(guard => {
    const alarm = guard.script?.alarmComponent;

    if (alarm?.isActive)
      alarm.cancelAlarmSignal();
  });
}

export function imprisonPlayer() {
  const sentence = currentSentence();
  const jail = sentence || getJail();

  if (jail) {
    calmGuards();
    const minutes = sentence ? 0 : sentenceMinutes(getHeat(level.script?.faction));
    const start = () => jailForSentence(jail).sentencePlayer(minutes);

    if (level.name === jail.level)
      start();
    else
      game.switchToLevel(jail.level, "", start);
    return true;
  }
  return false;
}

export function isEvading(character) {
  const sentence = currentSentence();

  return character === level.player
      && sentence != null && jailForSentence(sentence) && jailForSentence(sentence).isPlayerOutOfCell();
}

export default class Jail {
  constructor(model) {
    this.model = model;
  }

  get cells() {
    return this.model.groups.length > 0 ? this.model.groups : [this.model];
  }

  sentencePlayer(minutes) {
    const sentence = currentSentence() || { level: level.name, path: this.model.path };

    if (minutes > 0) {
      sentence.cell = Math.floor(Math.random() * this.cells.length);
      this.model.tasks.removeTask("sentenceEnded");
      this.model.tasks.addUniqueTask("sentenceEnded", minutes * 60 * 1000, 1);
      game.log({ category: "alert", text: i18n.t("messages.jail-sentence", { duration: Math.max(1, Math.ceil(minutes / (24 * 60))) }) });
    }
    game.setVariable(sentenceKey, JSON.stringify(sentence));
    calmGuards();
    this.sendToCell(level.player, this.cells[sentence.cell]);
  }

  sendToCell(character, cell) {
    const door = cell.findObject("door");

    door.opened = false;
    door.locked = true;
    level.moveCharacterToZone(character, cell.controlZone);
  }

  isPlayerOutOfCell() {
    return !this.cells.some(cell => cell.getControlZoneOccupants().indexOf(level.player) >= 0);
  }

  // The sentence is over: the door unlocks and the guards forget
  sentenceEnded() {
    const door = this.cells[currentSentence()?.cell]?.findObject("door");

    if (door) {
      door.locked = false;
      door.opened = true;
    }
    game.unsetVariable(sentenceKey);
    serveSentence({ pardonedFactions: level.script?.faction ? [level.script.faction] : [] });
    game.log({ category: "alert", text: i18n.t("messages.jail-sentence-over") });
  }
}
