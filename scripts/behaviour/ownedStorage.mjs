import {stealCheck} from "../cmap/helpers/checks.mjs";
import {canGuardPreventInteraction, canPreventSteal} from "./watchObject.mjs";
import * as incidents from "./incidents/index.mjs";

const forbidTextBubbles = [
  { content: i18n.t("bubbles.forbid-rummaging-1"), duration: 2950 },
  { content: i18n.t("bubbles.forbid-rummaging-2"), duration: 2950 },
  { content: i18n.t("bubbles.forbid-rummaging-3"), duration: 2950 }
];

export class OwnedStorage {
  constructor(model) {
    this.model = model;
  }

  get storageOwners() {
    return this.model.parent.find(object => {
      return object.type === "Character" && !game.playerParty.containsCharacter(object);
    });
  }

  get ownerFaction() {
    const owner = this.storageOwners[0];
    return owner ? owner.getFactionName() : "";
  }

  get withRestrictedAccess() {
    return true;
  }

  findMonitoringOwner(user, checkCallback = canGuardPreventInteraction) {
    const guards = this.storageOwners;
    for (let i = 0 ; i < guards.length ; ++i) {
      if (checkCallback(guards[i], user)) {
        return guards[i];
      }
    }
    return null;
  }

  onUse(user) {
    incidents.onForbidden(user, this.model);
    if (this.withRestrictedAccess) {
      const guard = this.findMonitoringOwner(user);

      if (guard) {
        guard.script.displayRandomTextBubble(
          forbidTextBubbles
        );
        return true;
      }
    }
    return false;
  }

  onTakeItem(user, item, quantity) {
    return this.guardedAccess(user, item, quantity, true);
  }

  onPutItem(user, item, quantity) {
    return this.guardedAccess(user, item, quantity, false);
  }

  // TODO: putting items is not a crime, but putting trapped items should probably be a crime.
  guardedAccess(user, item, quantity, isTaking) {
    const guard = this.findMonitoringOwner(user, canPreventSteal);

    if (isTaking && incidents.onForbidden(user, this.model))
      return true;
    if (this.withRestrictedAccess && guard) {
      const allowed = stealCheck(user, guard, item, quantity, {
        failure:         this.onStealFailure.bind(this, guard, user, false, item, isTaking),
        criticalFailure: this.onStealFailure.bind(this, guard, user, true, item, isTaking)
      });

      if (allowed && isTaking)
        incidents.onTheft(user, this.model, "success", guard);
      return allowed;
    }
    if (isTaking)
      incidents.onTheft(user, this.model, "success");
    return true;
  }

  onStealFailure(guard, user, critical, item, isTaking = true) {
    if (isTaking)
      incidents.onTheft(user, this.model, critical ? "criticalFailure" : "failure", guard);
    guard.fieldOfView.setCharacterDetected(user);
  }
}

export function create(model) {
  return new OwnedStorage(model);
}
