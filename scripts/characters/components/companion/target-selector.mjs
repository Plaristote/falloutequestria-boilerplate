import {DEFAULT_COMPANION_STRATEGY} from "./strategies.mjs";
import TargetSelector from "../combat/target-selector.mjs";

const INTELLIGENCE_AVERAGE_ESTIMATE   = 4;
const INTELLIGENCE_REALISTIC_ESTIMATE = 6;
const USE_SLOTS = ["use-1", "use-2", "use"];

// Average damage of a weapon, weighted by how well its user handles it
function weaponThreat(character, slot) {
  const script = character.inventory?.getEquippedItem(slot)?.script;

  if (!script?.getDamageRange)
    return 0;
  const [min, max] = script.getDamageRange();
  return (min + max) / 2 * (character.statistics?.[script.skill] ?? 100) / 100;
}

function uniqueArray(array) {
  return [...new Set(array)];
}

export default class extends TargetSelector {
  constructor(script) {
    super(script);
    this.commandBonus = 60;
  }

  get commandCompliance() {
    return 0.1 + (this.model.statistics.perception + this.model.statistics.intelligence) / 20;
  }

  get supportStyle() {
    return this.model.getVariable("companionSupportStyle", DEFAULT_COMPANION_STRATEGY);
  }

  get supportedCharacter() {
    return game.player;
  }

  get threatTable() {
    if (this.supportStyle == "suppressing-fire")
      return this.supportedCharacter.script.threatTable;
    return this.model.script.threatTable;
  }

  getTargetList() {
    const supportedTargets = this.supportedCharacter.fieldOfView.getEnemies()
      .filter(character => !this.excludedTargets.has(character));
    return uniqueArray([...super.getTargetList(), ...supportedTargets]);
  }

  getCommandTarget() {
    switch (this.supportStyle) {
    case "fire-support":
      return this.supportedCharacter.script.lastTarget;
    case "suppressing-fire":
      return this.supportedCharacter.script.lastAttacker;
    }
    return null;
  }

  estimateDamage(target) {
    const slot = this.parent.script.equipment.pickBestUseSlotToUseAgainst(target);
    const script = this.model.inventory.getEquippedItem(slot)?.script;

    if (!script?.getDamageRange)
      return 0;
    const [min, max] = script.getDamageRange();
    const intelligence = this.judgementModel.statistics.intelligence;

    if (intelligence < INTELLIGENCE_AVERAGE_ESTIMATE)
      return max;
    const average = (min + max) / 2;
    if (intelligence < INTELLIGENCE_REALISTIC_ESTIMATE || !script.getDamageType || !target.script?.mitigateDamage)
      return average;
    return target.script.mitigateDamage(average, script.getDamageType(), this.model);
  }

  threatLevel(target) {
    return Math.max(...USE_SLOTS.map(slot => weaponThreat(target, slot)))
      + this.model.script.threatTable.get(target)
      + this.supportedCharacter.script.threatTable.get(target);
  }

  findFinishingTarget() {
    if (this.supportStyle == "finisher") {
      const killable = this.getTargetList().filter(target =>
        target.isAlive() && this.estimateDamage(target) >= target.statistics.hitPoints);
      const reachable = killable.filter(target => this.isTargetInRange(target) && this.model.hasLineOfSight(target));
      let best = null;

      for (const target of reachable.length > 0 ? reachable : killable) {
        if (!best || this.threatLevel(target) > this.threatLevel(best))
          best = target;
      }
      return best;
    }
    return null;
  }

  pickTarget() {
    return this.findFinishingTarget() || super.pickTarget();
  }

  reconsider(currentTarget) {
    return this.findFinishingTarget() || super.reconsider(currentTarget);
  }

  findTarget() {
    const preferred = this.getCommandTarget();
    const complianceActive = preferred && preferred.isAlive() && Math.random() < this.commandCompliance;

    this._commandTarget = complianceActive ? preferred : null;
    return super.findTarget();
  }

  scoreCandidate(candidate) {
    return super.scoreCandidate(candidate) + (candidate == this._commandTarget ? this.commandBonus : 0);
  }
}
