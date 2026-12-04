import {SceneManager} from "../../behaviour/sceneManager.mjs";

const turns = [
  { line: "#1-scroll",      parts: 3, speaker: "thornhoof-scroll", towards: { x: 38, y: 5 } },
  { line: "#2-silvertide",  parts: 3, speaker: "silvertide",       target: "thornhoof-scroll" },
  { line: "#3-hoarfrost",   parts: 3, speaker: "hoarfrost",        target: "silvertide", color: "lightgreen" },
  { line: "#4-beryl",       parts: 2, speaker: "thornhoof-beryl",  target: "hoarfrost", color: "beige" },
  { line: "#5-leaf",        parts: 2, speaker: "thornhoof-leaf",   target: "thornhoof-beryl", color: "beige" },
  { line: "#6-varka",       parts: 4, speaker: "thornhoof-varka",  towards: { x: 36, y: 6 }, color: "lightgreen" },
  { line: "#7-scroll",      parts: 2, speaker: "thornhoof-scroll", target: "thornhoof-varka" },
  { line: "#8-varka",       parts: 2, speaker: "thornhoof-varka",  target: "thornhoof-scroll", color: "lightgreen" },
  { line: "#9-hoarfrost",   parts: 3, speaker: "hoarfrost",        target: "thornhoof-scroll", color: "beige" },
  { line: "#10-beryl",      parts: 2, speaker: "thornhoof-beryl",  target: "hoarfrost", color: "yellow" },
  { line: "#11-leaf",       parts: 2, speaker: "thornhoof-leaf",   target: "thornhoof-beryl", color: "yellow" },
  { line: "#12-silvertide", parts: 2, speaker: "silvertide",       target: "thornhoof-leaf", color: "red" },
  { line: "#13-scroll",     parts: 2, speaker: "thornhoof-scroll", towards: { x: 38, y: 5 } },
];

// Seconds a bubble stays up, depending on its length
function readingTime(text) {
  return Math.max(3, Math.ceil(text.length / 14));
}

export default class CouncilMeeting extends SceneManager {
  constructor(parent) {
    super(parent, "council-meeting");
  }

  get actors() {
    return [
      level.findObject("thornhoof-beryl"),
      level.findObject("thornhoof-leaf"),
      level.findObject("thornhoof-scroll"),
      level.findObject("thornhoof-varka"),
      level.findObject("hoarfrost"),
      level.findObject("silvertide")
    ];
  }

  get states() {
    const array = [];

    turns.forEach(turn => {
      for (let part = 1 ; part <= turn.parts ; ++part)
        array.push(this.speak.bind(this, turn, part));
    });
    array.push(this.waitForPlayerInteraction.bind(this));
    return array;
  };

  initialize() {
    if (game.uniqueCharacterStorage.loadCharacterToCurrentLevel("thornhoof/silvertide", 37, 8, 0)) {
      level.findObject("silvertide").lookTo(38, 5);
    }
    super.initialize();
  }

  // Beryl stands in when Silvertide isn't there to be addressed
  findAddressee(name) {
    return level.findObject(name) || (name === "silvertide" ? level.findObject("thornhoof-beryl") : null);
  }

  dialogLineStep(options) {
    this.actors.forEach(actor => actor?.lookAt(options.speaker));
    return super.dialogLineStep(options);
  }

  speak(turn, part) {
    // Silvertide's first reply falls back on Beryl, and her closing outburst is skipped without her
    const speaker = turn.line === "#2-silvertide"
      ? this.findAddressee(turn.speaker)
      : level.findObject(turn.speaker);
    const target = turn.target ? this.findAddressee(turn.target) : null;
    const line = this.line(`${turn.line}/${part}`, { target: target?.statistics.name });
    const duration = readingTime(line);

    return this.dialogLineStep({
      speaker: speaker,
      line: line,
      duration: duration,
      bubbleDuration: duration - 0.25,
      target: target,
      towards: turn.towards,
      color: turn.color
    });
  }

  get waitingForInteraction() {
    return level.hasVariable("councilMeetingInteractionWait");
  }

  waitForPlayerInteraction() {
    if (level.hasVariable("councilMeetingInteractedWith"))
      this.triggerNextStep();
    else
      level.setVariable("councilMeetingInteractionWait", 1);
  }
}
