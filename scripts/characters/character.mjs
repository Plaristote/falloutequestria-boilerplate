import {SceneActorComponent} from "./components/sceneActor.mjs";
import {awarenessHint} from "../cmap/perks/awareness.mjs";
import {criticalSkillContest} from "../cmap/helpers/checks.mjs";
import {reportFall} from "../behaviour/damage.mjs";
import * as Finesse from "../cmap/traits/finesse.mjs";
import * as incidents from "../behaviour/incidents/index.mjs";
import * as awareness from "../behaviour/incidents/awareness.mjs";
import {isInPlayerParty} from "../behaviour/incidents/witness.mjs";
import {DefaultLawfulness, DefaultCourage} from "../behaviour/incidents/config.mjs";
import {applyHook} from "../cmap/helpers/perkHooks.mjs";

// Which variations of each reaction exist in assets/audio.json ("category/gender/sound-#")
const reactionSounds = {
  ponies: {
    female: { damaged: [1, 2, 3, 4, 5], fall: [1, 2], dead: ["death", [1, 2]], dodged: ["dodge", [1]] },
    male:   { damaged: [1, 3],          fall: [1, 2], dead: ["death", [1, 2]], dodged: ["dodge", [1, 2]] }
  },
  ghoul: {
    female: { damaged: [1, 2], fall: [1, 2], dodged: ["dodge", [1]] },
    male:   { damaged: [1, 2], fall: [1, 2], dodged: ["dodge", [1]] }
  }
};

function fallProne(character) {
  reportFall(character);
  character.actionPoints = Math.max(0, character.actionPoints - 2);
  character.fall(0, character.orientation);
}

export class CharacterBehaviour extends SceneActorComponent {
  constructor(model) {
    super(model);
    if (this.xpBaseValue == undefined)
      this.xpBaseValue = 25;
    this.canPush = true;
    this.canPushInCombat = true;
  }

  get lawfulness() { return DefaultLawfulness; }

  get courage() { return DefaultCourage; }

  get reportsCrimes() { return true; }

  get deathAttribution() { return "anonymous"; } // How obvious assassination is: anonymous/suspected/obvious

  onAttacked(dealer, damage, flags) {
    incidents.onAttacked(this.model, dealer, damage, flags);
  }

  incidentTick() {
    incidents.tick();
  }

  investigationEnded() {
    awareness.finish(this.model);
  }

  investigationTimeout() {
    awareness.finish(this.model);
  }

  get isBusy() {
    return level.isInCombat(this.model) || !this.model.actionQueue.isEmpty();
  }

  get xpValue() {
    return this.xpBaseValue * this.model.statistics.level;
  }

  get castCount() {
    return this.model.hasVariable("spell-casted") ? this.model.getVariable("spell-casted") : 0;
  }

  set castCount(value) {
    if (value > 0)
      this.model.setVariable("spell-casted", value);
    else
      this.model.unsetVariable("spell-casted");
  }

  delayedRemoval(delay = 2500) {
    this.model.tasks.addUniqueTask("triggerDelayedRemoval", delay);
  }

  triggerDelayedRemoval() {
    level.deleteObject(this.model);
  }

  reduceSpellExhaustion() {
    if (this.castCount > 0) {
      this.castCount--;
      if (this.isResting) {
        this.castCount -= this.model.statistics.healingRate;
        this.model.tasks.decreaseIterationsFor("reduceSpellExhaustion", this.model.statistics.healingRate);
      }
    }
  }

  getHint() {
    if (game.player.statistics.perks.indexOf("awareness") >= 0)
      return awarenessHint(this.model);
    return this.model.displayName;
  }

  getAvailableInteractions() {
    if (this.model.isAlive()) {
      const interactions = ["look", "use-object", "use-skill"];

      if (!level.combat) {
        if (this.canPush)
          interactions.unshift("push");
        if (this.canTalk())
          interactions.unshift("talk-to");
      }
      if (game.player.statistics.race == "unicorn")
        interactions.push("use-spell");
      return interactions;
    }
    return ["use", "look"];
  }

  characterStateInspectionText() {
    let message = "";
    const hpPercentage = this.model.statistics.hpPercentage;
    const gender = this.model.statistics.gender;
    const states = {
      "max":    function (value) { return value >= 100; },
      "fine":   function (value) { return value >= 50; },
      "middle": function (value) { return value >= 25; },
      "low":    function (value) { return value >= 10; },
      "min":    function (value) { return value >= 0; }
    }

    if (this.model.isAlive()) {
      for (var key in states) {
        if (states[key](hpPercentage)) {
          message += i18n.t(`inspection.character-state-${gender}`, {state: i18n.t(`inspection.character-states.${key}`)});
          break ;
        }
      }
    }
    else
      message += i18n.t(`inspection.character-dead-${gender}`);
    return message;
  }

  onLook() {
    let message = i18n.t("inspection.character", {target: this.model.displayName});

    message += ' ' + this.characterStateInspectionText();
    game.appendToConsole(message);
    return true;
  }

  onPush(pusher = game.player) {
    const pushed = this.model.getPushedBy(pusher);

    if (pushed && this.fallsFromPush)
      fallProne(this.model);
    this.fallsFromPush = false;
  }

  resistsPush(pusher) {
    const { winner, critical } = criticalSkillContest(pusher, this.model, "strength", 3);
    const resisted = winner !== pusher;

    this.fallsFromPush = critical && !resisted;
    if (critical && resisted)
      fallProne(pusher);
    if (resisted && (pusher === game.player || this.model === game.player))
      game.appendToConsole(i18n.t("messages.push-resisted", { character: pusher.displayName, target: this.model.displayName }));
    if (isInPlayerParty(pusher))
      this.model.attackedBy(pusher);
    return resisted;
  }

  onDestinationReached() {
    console.log(this.model, "reached destination", this.model.position.x, this.model.position.y);
  }

  onCharacterDetected(character) {
    if (character === game.player && this.dialogDetectionHook())
      return ;
  }

  // The character that dealt the killing blow, if any (also passed as an argument to onDied by the engine,
  // but overrides rarely forward it)
  get lastKiller() {
    return this.model.getLastKiller();
  }

  onDied() {
    const decayDurationInSeconds = this.bodyDecayDuration == null ? 15768000 : this.bodyDecayDuration;
    this.playReactionSound("dead");
    this.model.tasks.addTask("bodyDecayTask", decayDurationInSeconds * 1000, 1);
    super.onDied();
  }

  bodyDecayTask() {
    const ponies = [
      "earth-pony", "unicorn", "pegasus", "ghoul-earth-pony", "ghoul-unicorn"
    ];
    if (ponies.indexOf(this.model.statistics.race) >= 0) {
      this.model.setVariable("spriteOverride", "pony-skeleton");
      this.model.spriteName = "pony-skeleton";
      this.model.setAnimation("idle");
    } else {
      level.deleteObject(this.model);
    }
  }

  get reactionSoundCategory() {
    const race = this.model.statistics.race;

    if (["earth-pony", "pegasus", "unicorn"].indexOf(race) >= 0)
      return "ponies";
    // ghoul, ghoul-earth-pony, ghoul-unicorn...
    if (race.startsWith("ghoul"))
      return "ghoul";
    return null;
  }

  playReactionSound(reaction) {
    const category = this.reactionSoundCategory;
    const sounds   = reactionSounds[category]?.[this.model.statistics.gender]?.[reaction];

    if (!sounds)
      return ;
    // Either a list of variations, or [name in the audio library, list of variations]
    const name       = Array.isArray(sounds) ? reaction : sounds[0];
    const variations = Array.isArray(sounds) ? sounds : sounds[1];
    const variation  = variations[Math.floor(Math.random() * variations.length)];

    game.sounds.play(this.model, `${category}/${this.model.statistics.gender}/${name}-${variation}`);
  }

  getEndTurnArmorClassBonus(actionPoints) {
    return applyHook(this.model, "modifyArmorClassBonus", actionPoints, actionPoints);
  }

  modifySneakAbility(ability) {
    return applyHook(this.model, "modifySneakAbility", ability);
  }

  mitigateDamage(damage, type, dealer) {
    const armor = this.model.inventory.getEquippedItem("armor");
    const resistance = Finesse.modifyDamageResistance(this.model.statistics.damageResistance, dealer);

    if (armor?.script?.mitigateDamage)
      damage = armor.script.mitigateDamage(damage, type);
    damage -= Math.ceil(damage * resistance / 100);
    return Math.max(0, damage);
  }

  get hasWeaponsLayers() {
    return true;
  }

  getSpriteSheetLayers() {
    let layers = [];
    if (this.hasWeaponsLayers) {
      const saddle = this.model.inventory.getEquippedItem("saddle");
      const use1   = this.model.inventory.getEquippedItem("use-1");
      const use2   = this.model.inventory.getEquippedItem("use-2");
      const saddleSpriteSheet = saddle?.script?.spriteSheet;
      const use1Layers = use1?.script?.getSpriteSheetLayers;
      const use2Layers = use2?.script?.getSpriteSheetLayers;

      if (saddleSpriteSheet)
        layers.push(saddleSpriteSheet);
      if (use1Layers && use2Layers) {
        const layers1 = use1Layers(1);
        const layers2 = use2Layers(2);
        if (layers1[0])
          layers.push(layers1[0]);
        if (layers2[0])
          layers.push(layers2[0]);
        if (layers1[1])
          layers.push(layers1[1]);
        if (layers2[1])
          layers.push(layers2[1]);
      } else if (use1Layers) {
        layers = layers.concat(use1Layers(1));
      } else if (use2Layers) {
        layers = layers.concat(use2Layers(2));
      }
    }
    return layers.join('+');
  }
}

export function create(model) {
  return new CharacterBehaviour(model);
}
