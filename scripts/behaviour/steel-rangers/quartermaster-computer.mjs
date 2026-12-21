import * as incidents from "../incidents/index.mjs";
import {getHeat} from "../incidents/heat.mjs";
import {HeatTiers} from "../incidents/config.mjs";
import * as Council from "./council.mjs";

const dialogName = "steel-rangers/quartermaster-computer";
const faction = "steel-rangers";
const quartermasterPath = "storage-room.quartermaster";

export default class {
  constructor(model) {
    this.model = model;
  }

  get quartermaster() {
    return level.findObject(quartermasterPath);
  }

  get enabled() {
    return this.quartermaster && this.quartermaster.script.isWorking;
  }

  get ownerFaction() {
    return faction;
  }

  get interactionIsCrime() {
    const warned = getHeat(faction) >= HeatTiers.watch;

    return warned ? { severity: HeatTiers.hunt, reputation: -50 } : { severity: HeatTiers.watch + 10 };
  }

  getAvailableInteractions() {
    return this.enabled ? ["use", "look"] : ["look"];
  }

  onUse(user) {
    if (user !== level.player)
      return true;
    if (level.combat)
      game.appendToConsole(i18n.t("messages.not-available-in-combat"));
    else if (!this.enabled || !Council.isRangerMember())
      game.appendToConsole(i18n.t("messages.nothing-happens"));
    else {
      incidents.onForbidden(user, this.model);
      level.initializeDialog(this.model, dialogName);
    }
    return true;
  }
}
