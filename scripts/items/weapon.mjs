import {ItemBehaviour} from "./item.mjs";
import {getValueFromRange, randomCheck, randomCheckByOutcomes} from "../behaviour/random.mjs";
import {areInContact} from "../behaviour/pathfinding.mjs";
import {rollCriticalSuccess, rollCriticalFailure} from "./critical-effects.mjs";
import {dealDamage, reportableItem} from "../behaviour/damage.mjs";
import * as incidents from "../behaviour/incidents/index.mjs";
import {NoiseRanges} from "../behaviour/incidents/config.mjs";
import {isInLight, DarknessToHitPenalty} from "../behaviour/lighting.mjs";

function weaponDescription(model) {
  let html = "<table>";
  const damageRange = model.script.getDamageRange();
  const damageType = model.script.getDamageType();
  const range = model.script.getRange();

  html += `<tr><th>${i18n.t("damage")}</th><td>${damageRange[0]} - ${damageRange[1]}</td></tr>`;
  html += `<tr><th>${i18n.t("damageType")}</th><td>${i18n.t("damageTypes." + damageType)}</td></tr>`;
  html += `<tr><th>${i18n.t("range")}</th><td>${range}</td></tr>`;
  return html + "</table>";
}

function getDistancePenalty(weapon, target) {
  let penalty = weapon.distancePenaltyMultiplier ?? 1;

  if (target && !isInLight(target))
    return penalty + (DarknessToHitPenalty * 0.01);
  return penalty;
}

export function weaponSuccessRate(weapon, target, position, defenderArmorClass) {
  const attackerWeaponSkill = weapon.getUserSkillValue();
  let   baseToHit           = 10 + attackerWeaponSkill - defenderArmorClass;

  if (weapon.isRangedWeapon()) {
    const distance          = target.getDistance(position.x, position.y);
    const distancePenalty   = getDistancePenalty(weapon, target);
    const aggravatingFactor = (12 - weapon.getUserPerception()) * distancePenalty;
    const vision            = level.getVisionQuality(target.position.x, target.position.y, position.x, position.y);

    baseToHit -= aggravatingFactor * Math.max(0, distance - 1);
    baseToHit *= (vision / 100);
  } else if (target && target.unconscious) {
    baseToHit = Math.max(100, attackerWeaponSkill) - defenderArmorClass / 2;
  }
  return Math.max(0, Math.min(baseToHit, 95));
}

export class WeaponBehaviour extends ItemBehaviour {
  constructor(model) {
    super(model);
    if (this.triggersCombat == undefined)
      this.triggersCombat = true;
    if (this.skill == undefined)
      this.skill = "unarmed";
    if (this.hitSound == undefined)
      this.hitSound = "hoof2hoof/punch";
  }

  getDescription() {
    return i18n.t("item-descriptions." + this.model.itemType)
         + "<br><br>"
         + weaponDescription(this.model);
  }

  isValidTarget(object) {
    return object.getObjectType() === "Character" && object !== this.user && object.isAlive();
  }

  isRangedWeapon() {
    return this.skill != "unarmed" && this.skill != "meleeWeapons";
  }

  isInRange(target) {
    if (this.isRangedWeapon())
      return null; // uses the engine default isInRange
    return areInContact(this.user.position, target.position);
  }

  getUserSkillValue() {
    return this.user.statistics[this.skill];
  }

  getUserPerception() {
   return this.user.statistics.perception;
  }

  getTargetArmorClass(target) {
    return target ? target.statistics.armorClass : 0;
  }

  getRange() {
    return 1.6;
  }

  get noiseRange() {
    return this.isRangedWeapon() ? NoiseRanges.firearm : NoiseRanges.other;
  }

  isSneakAttackOn(target) {
    return target.fieldOfView != null
      && target.isAlive()
      && game.playerParty.containsCharacter(this.user)
      && !target.fieldOfView.isDetected(this.user);
  }

  triggerUseOn(target) {
    const sneakAttack = this.isSneakAttackOn(target);
    const successRate = this.getUseSuccessRate(target);
    const missRate = this.getMissThreshold(target);
    const outcomes = {};

    outcomes[missRate] = this.triggerDodgeUse.bind(this, target);
    outcomes[successRate] = super.triggerUseOn.bind(this, target, false);
    this.user.script.lastTarget = target;
    if (this.fireSound)
      game.sounds.play(this.fireSound);
    incidents.reportNoise(this.user, this.user.position, this.noiseRange);
    if (this.isStealthy != true && this.user.sneaking)
      this.user.sneaking = false;
    if (sneakAttack)
      return super.triggerUseOn(target, true);
    return randomCheckByOutcomes({
      failure:         this.triggerMissUse.bind(this, target),
      criticalFailure: this.triggerCriticalFailure.bind(this, target),
      criticalSuccess: super.triggerUseOn.bind(this, target, true),
      outcomes
    }, this.user);
  }

  triggerMissUse(target) {
    return {
      steps: this.getAnimationSteps(target),
      callback: this.onMissed.bind(this, target)
    }
  }

  triggerDodgeUse(target) {
    return {
      steps: [
        ...this.getAnimationSteps(target),
        {
          type: "Animation",
          animation: "dodge",
          object: target
        }
      ],
      callback: this.onDodged.bind(this, target)
    }
  }

  triggerCriticalFailure(target) {
    return {
      steps: this.getAnimationSteps(target),
      callback: () => {
        // A fumbled attack is loud whatever the sneak skill of the one who fumbled it
        incidents.reportNoise(this.user, this.user.position, this.noiseRange, { ignoreSkill: true });
        const result = rollCriticalFailure(target, this.model);

        if (result == null)
          return this.onMissed(target, "critical-failure");
        if (result.type == "damage-self") {
          dealDamage(this.user, result.damage, null,
            this.getAttackReport(this.user, "critical-failure", { category: "damage" }));
        } else {
          game.log(this.getAttackReport(target, "critical-failure", { effect: result }));
        }
        // After the report, which must come before the combat this may start
        target.attackedBy(this.user);
        return true;
      }
    };
  }

  // game.log options describing an attack with this weapon
  getAttackReport(target, outcome, options = {}) {
    return Object.assign({
      category: "attack",
      outcome:  outcome,
      actor:    this.user,
      target:   target,
      item:     reportableItem(this.model)
    }, options);
  }

  onMissed(target, outcome = "miss") {
    game.log(this.getAttackReport(target, outcome));
    target.attackedBy(this.user);
    this.playMissSound(target);
    return true;
  }

  onDodged(target) {
    game.log(this.getAttackReport(target, "dodge"));
    target.attackedBy(this.user);
    this.playDodgeSound(target);
    return true;
  }

  useOn(target, criticalSuccess) {
    let damage = getValueFromRange(...this.getDamageRange(), this.user);
    let effect = null;

    if (this.getDamageType && typeof target.script?.mitigateDamage == "function")
      damage = target.script.mitigateDamage(damage, this.getDamageType(), this.user);
    if (criticalSuccess)
      ({damage, effect} = this.onCriticalHit(target, damage));
    // damage already mitigated
    dealDamage(target, damage, this.user,
      this.getAttackReport(target, criticalSuccess ? "critical-hit" : "hit", { effect }));
    this.playHitSound(target, damage);
    this._lastDamage = damage;
    return true;
  }

  onCriticalHit(target, damage) {
    const result = rollCriticalSuccess(target, this.model);
    let effect = null;

    damage = Math.max(damage + 1, damage * 2);
    if (result != null) {
      if (result.type == "critical-damage")
        damage += result.damage;
      else
        effect = result;
    }
    return { damage, effect };
  }

  playMissSound(target) {
  }

  playDodgeSound(target) {
    this.playMissSound(target);
    if (target?.script?.playReactionSound)
      target.script.playReactionSound("dodged");
  }

  playHitSound(target) {
    game.sounds.play(target, this.hitSound);
  }

  getUseSuccessRateAt(target, position) {
    const defenderArmorClass  = this.getTargetArmorClass(target);
    return weaponSuccessRate(this, target, position, defenderArmorClass);
  }

  getUseSuccessRate(target) {
    return this.getUseSuccessRateAt(target, this.user.position);
  }

  getUseAtSuccessRate(x, y) {
    const attackerWeaponSkill = this.getUserSkillValue();
    const distance = this.user.getDistance(x, y);
    var baseToHit = attackerWeaponSkill;

    baseToHit -= 25;
    baseToHit += 8 * Math.max(0, this.getUserPerception() - 2);
    baseToHit -= Math.max(0, distance - 1) * 7;
    return Math.max(0, Math.min(baseToHit, 95));
  }

  getMissThresholdAt(target, position) {
    return weaponSuccessRate(this, target, position, 0);
  }

  getMissThreshold(target) {
    return this.getMissThresholdAt(target, this.user.position);
  }
}

export const Weapon = WeaponBehaviour;
