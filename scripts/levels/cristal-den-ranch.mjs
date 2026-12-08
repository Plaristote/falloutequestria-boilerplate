import {LevelBase} from "./base.mjs";

export const RanchAccess = {
  None: 0,
  Entrance: 1,
  Bunker: 2,
  MatriarchOffice: 3
};

const BunkerFloor = 2;

export default class extends LevelBase {
  get faction() {
    return "potioks";
  }

  get interiorAmbiance() {
    return "crafty-interior";
  }

  dialogAmbiance(npc, roof) {
    return npc.floor === BunkerFloor ? "potiok-bunker" : super.dialogAmbiance(npc, roof);
  }

  get guards() {
    const guards = [];
    const doorGuard = level.findObject("ranch.door-guard");
    const bunkerGuard = level.findObject("bunker.guard#1");

    if (doorGuard) guards.push(doorGuard);
    if (bunkerGuard) guards.push(bunkerGuard);
    return guards;
  }

  get ranchAccess() {
    return level.getVariable("access", RanchAccess.None);
  }

  hasAccess(value) {
    return this.ranchAccess >= value;
  }

  grantAccess(value) {
    if (this.ranchAccess < value)
      level.setVariable("access", value);
  }

  onZoneEntered(zoneName, character) {
    if (character == game.player) {
      switch (zoneName) {
        case "elevator-top-entrance":
        case "elevator-bottom-entrance":
          this.onElevatorEntered();
          break ;
      }
    }
  }

  onElevatorEntered() {
    game.openPrompt(i18n.t("elevator-prompt"), [
      { label: "L", callback: this.useElevator.bind(this, "bottom") },
      { label: "G", callback: this.useElevator.bind(this, "top") },
    ])
  }

  useElevator(zoneLocation) {
    level.insertPartyIntoZone(game.playerParty, `elevator-${zoneLocation}-exit`);
  }
}
