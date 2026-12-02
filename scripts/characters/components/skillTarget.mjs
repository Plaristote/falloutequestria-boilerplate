import {DialogComponent} from "./dialog.mjs";
import {getValueFromRange} from "../../behaviour/random.mjs";
import {skillCheck, stealCheck} from "../../cmap/helpers/checks.mjs";
import {dealDamage} from "../../behaviour/damage.mjs";
import * as incidents from "../../behaviour/incidents/index.mjs";

const medicineInterval    = 21600000;
const medicineMaxUseCount = 2;

export class SkillTargetComponent extends DialogComponent {
  constructor(model) {
    super(model);
  }

  onUseMedicine(user) {
    const useCount = this.model.hasVariable("medicineUses") ? this.model.getVariable("medicineUses") : 0;
    const useCountBonus = Math.floor(Math.max(0, user.statistics.medicine - 50) / 20);
    const maxUseCount = medicineMaxUseCount + useCountBonus;

    if (!this.model.isAlive())
      game.appendToConsole(i18n.t("messages.invalid-target"));
    else if (level.isInCombat(user))
      game.appendToConsole(i18n.t("medicine-skill.in-combat"));
    else if (useCount + 1 > maxUseCount)
      game.appendToConsole(i18n.t("medicine-skill.max-use-reached", {target: this.model.displayName}));
    else {
      const target   = this.model;
      const stats    = target.statistics;
      const maxHeal  = stats.maxHitPoints - stats.hitPoints;
      let   healed   = 0;
      let   duration = getValueFromRange(0, 30) + 10;

      skillCheck(user, "medicine", {
        success: function() {
          console.log("SUCCESS CALLBACK CALLED");
          healed = getValueFromRange(0, 10, user) * Math.min(100, user.statistics.medicine) / 100
                 + user.statistics.medicine / 30;
        },
        criticalFailure: function() {
          healed = -getValueFromRange(1, 11, user);
        }
      });


      healed = Math.ceil(healed);
      healed = Math.min(healed, maxHeal);
      game.asyncAdvanceTime(duration, function() {
        const vars = {
          user:   user.displayName,
          target: stats.name,
          hp:     Math.abs(healed)
        }

        if (target.isAlive() && healed > 0) {
          stats.hitPoints += healed;
          game.log({
            category: "heal",
            actor:    user,
            target:   target,
            amount:   healed,
            key:      "medicine-skill.used-on",
            params:   vars
          });
          if (game.playerParty.containsCharacter(user)) {
            game.playerParty.addExperience(25);
            game.appendToConsole(i18n.t("messages.xp-gain", {xp: 25}));
          }
        } else if (!target.isAlive()) {
          game.appendToConsole(i18n.t("medicine-skill.target-died", vars));
        } else if (healed < 0) {
          const lethal = -healed >= stats.hitPoints;

          // A clumsy treatment doesn't turn the patient hostile, killing them does count
          dealDamage(target, -healed, lethal ? user : null, {
            outcome: "critical-failure",
            actor:   user,
            key:     lethal
              ? "medicine-skill.target-killed"
              : "medicine-skill.critical-fail",
            params:  vars
          });
        } else {
          game.appendToConsole(i18n.t("medicine-skill.failure", vars));
        }
      });
      target.setVariable("medicineUses", useCount + 1);
      console.log("Target medicine uses: ", target.getVariable("medicineUses"));
      target.tasks.addTask("medicineSkillWearOff", medicineInterval);
    }
    return true;
  }

  medicineSkillWearOff() {
    const useCount = this.model.getVariable("medicineUses");
    if (useCount > 1) { this.model.setVariable("medicineUses", useCount - 1); }
    else              { this.model.unsetVariable("medicineUses"); }
  }

  onTakeItem(user, item, quantity) {
    if (!this.model.isAlive())
      return true;
    if (this.model.unconscious) {
      incidents.onTheft(user, this.model, "success", this.model);
      return true;
    }
    const allowed = stealCheck(user, this.model, item, quantity, {
      failure:         this.onStealFailure.bind(this, user, false, item),
      criticalFailure: this.onStealFailure.bind(this, user, true, item)
    });

    if (allowed)
      incidents.onTheft(user, this.model, "success", this.model);
    return allowed;
  }

  // Putting something in a pocket is no theft, but TODO should probably check for trapped items 
  onPutItem(user, item, quantity) {
    if (!this.model.isAlive() || this.model.unconscious)
      return true;
    return stealCheck(user, this.model, item, quantity, {});
  }

  onStealFailure(character, critical, item) {
    incidents.onTheft(character, this.model, critical ? "criticalFailure" : "failure", this.model);
  }
}
