import {SceneManager} from "../../behaviour/sceneManager.mjs";

// Seconds a bubble stays up, depending on its length
function readingTime(text) {
  return Math.max(3, Math.ceil(text.length / 14));
}

export class WaterCarrierInterrogationScene extends SceneManager {
  constructor(parent) {
    super(parent, "water-carrier-interrogation");
  }

  // Queues a line split in several short bubbles ("<name>/1", "<name>/2"...), each one up long enough to be read
  pushSpeech(actions, name, parts, color) {
    for (let part = 1 ; part <= parts ; ++part) {
      const line = this.line(`${name}/${part}`);
      const duration = readingTime(line);

      actions.pushSpeak(line, (duration - 0.25) * 1000, color);
      actions.pushWait(duration);
    }
  }

  get waterCarrier() {
    return game.getCharacter("hillburrow/water-carrier");
  }

  get potiokBoss() {
    return level.findObject("boss");
  }

  get guardA() {
    return level.findObject("guards.day-shift.mercenary#3");
  }

  get guardB() {
    return level.findObject("guards.day-shift.mercenary#4");
  }

  get actors() {
    return [
      this.waterCarrier,
      this.potiokBoss,
      this.guardA,
      this.guardB
    ]
  }

  get states() {
    return [
      this.start.bind(this),
      this.introduction.bind(this),
      this.intimidation.bind(this),
      this.interrogation.bind(this),
      this.confession.bind(this),
      this.murder.bind(this),
      this.orderBodyDisposal.bind(this),
      this.disposeOfBody.bind(this)
    ];
  }

  start() {
    const self = this;
    const zone = level.findGroup("house.office").controlZone;

    game.asyncAdvanceTime(5, function() {
      game.uniqueCharacterStorage.loadCharacterToZone("hillburrow/water-carrier", zone);
      // He was popped by the level's own schedule and set off on his rounds before this step: forget about them
      self.waterCarrier.actionQueue.reset();
      [game.player, self.guardA, self.guardB].forEach(character => {
        level.moveCharacterToZone(character, zone);
      });
      self.guardA.script.guardComponent.disable();
      self.guardB.script.guardComponent.disable();
      self.triggerNextStep();
    });
  }

  introduction() {
    const actions = this.potiokBoss.actionQueue;

    this.waterCarrier.lookAt(this.potiokBoss);
    actions.pushWait(1);
    actions.pushLookAt(this.waterCarrier);
    this.pushSpeech(actions, "introduction", 3, "yellow");
    this.playActions(this.potiokBoss);
  }

  intimidation() {
    console.log("INTIMIDATION STEP STARTED");
    const hit = () => {
      if (this.waterCarrier.statistics.hitPoints < 20)
        this.waterCarrier.statistics.hitPoints += 10;
      this.waterCarrier.takeDamage(10, null);
    };

    this.intimidationWith(this.guardA);
    this.guardA.actionQueue.pushScript(hit);
    this.guardA.actionQueue.start();
    // The scene follows the second guard
    this.intimidationWith(this.guardB);
    this.playActions(this.guardB,
      () => { hit(); this.triggerNextStep(); },
      () => this.triggerNextStep());
  }

  intimidationWith(guard) {
    guard.actionQueue.pushReach(this.waterCarrier);
    guard.actionQueue.pushInteraction(this.waterCarrier, "use");
  }

  interrogation() {
    const actions = this.potiokBoss.actionQueue;

    this.waterCarrier.lookAt(this.potiokBoss);
    this.potiokBoss.lookAt(this.waterCarrier);
    actions.pushWait(1);
    this.pushSpeech(actions, "interrogation", 3, "red");
    this.playActions(this.potiokBoss);
  }

  confession() {
    const actions = this.waterCarrier.actionQueue;

    this.waterCarrier.lookAt(this.potiokBoss);
    this.pushSpeech(actions, "confession", 4, "lightgreen");
    this.playActions(this.waterCarrier);
  }

  murder() {
    const actions = this.potiokBoss.actionQueue;

    if (!this.murderLineSaid) {
      this.murderLineSaid = true;
      this.pushSpeech(actions, "murder-A", 2, "white");
    }
    actions.pushReach(this.waterCarrier);
    actions.pushWait(1);
    this.pushSpeech(actions, "murder-B", 1, "red");
    this.playActions(this.potiokBoss, () => {
      this.waterCarrier.takeDamage(this.waterCarrier.statistics.hitPoints + 1, null);
      this.triggerNextStep();
    });
  }

  orderBodyDisposal() {
    const actions = this.potiokBoss.actionQueue;

    actions.pushMovement(24, 32);
    actions.pushLookAt(this.guardA);
    this.pushSpeech(actions, "orderBodyDisposal", 2, "yellow");
    this.playActions(this.potiokBoss);
  }

  disposeOfBody() {
    const self = this;

    game.asyncAdvanceTime(5, function() {
      level.deleteObject(self.waterCarrier);
      level.initializeDialog(self.potiokBoss, "hillburrow/potiok-boss", "sabotage/accusation/water-carrier/about-bibin");
      // Should not be needed if advancing time for NPCs worked correctly
      //level.moveCharacterToZone(self.guardA, "house-front");
      //level.moveCharacterToZone(self.guardB, "house-front");
    });
    self.triggerNextStep();
  }

  onDamageTaken(character, dealer) {
    if (dealer == game.player) {
      this.waterCarrier.setAsEnemy(this.potiokBoss);
      this.potiokBoss.setAsEnemy(game.player);
      this.finalize();
    }
  }

  // As soon as the scene takes hold of him (and again when it resumes from a save), and not when the step that
  // brings him into the room runs: by then his routine has had time to send him on his rounds.
  attachActors() {
    this.waterCarrier?.setVariable("inInterrogation", 1);
    super.attachActors();
  }

  finalize() {
    this.waterCarrier?.unsetVariable("inInterrogation");
    this.guardA.script.guardComponent.enable();
    this.guardB.script.guardComponent.enable();
    super.finalize();
  }
}
