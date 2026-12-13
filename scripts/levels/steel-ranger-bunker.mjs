import {LevelBase} from "./base.mjs";
import * as Council from "../behaviour/steel-rangers/council.mjs";
import {spawnCharacter} from "../behaviour/spawn.mjs";
import {paladinEquipment, paladinItems} from "../equipments/steel-paladins.mjs";

const councilFloor = 2;

export default class extends LevelBase {
  get exteriorAmbiance() {
    return "bos";
  }

  onLoaded() {
    super.onLoaded();
    this.setupCouncil();
    this.setupQuartermaster();
    level.tasks.addUniqueTask("watchTrespassers", 1000, 0);
  }

  setupQuartermaster() {
    if (!level.hasVariable("quartermaster") && !level.findObject("quartermaster")) {
      spawnCharacter({
        name: "quartermaster", sheet: "steel-rangers/quartermaster", script: "steel-rangers/quartermaster.mjs",
        position: [12, 33, 0]
      });
      level.setVariable("quartermaster", 1);
    }
  }

  setupCouncil() {
    if (Council.isElderAlive() && !level.findObject("elder")) {
      spawnCharacter({
        name: "elder", sheet: "steel-rangers/elder", script: "steel-rangers/elder.mjs",
        position: [25, 34, councilFloor]
      });
    }
    if (!level.hasVariable("councilGuards")) {
      [[23, 33], [27, 33]].forEach((position, i) => {
        spawnCharacter({
          name: `council-guard#${i + 1}`, sheet: "steel-rangers/paladin", script: "steel-rangers/council-guard.mjs",
          position: [position[0], position[1], councilFloor],
          equipment: paladinEquipment, items: paladinItems
        });
      });
      level.setVariable("councilGuards", 1);
    }
  }

  receiveGuest() {
    level.insertPartyIntoZone(game.playerParty, "council-room-guests");
    level.tasks.addUniqueTask("receiveGuestTask", 1000, 1);
  }

  receiveGuestTask() {
    const elder = level.findObject("elder");
    const actions = elder.actionQueue;

    if (actions.isEmpty()) {
      actions.pushMovement(23, 21, 3);
      if (!actions.start())
        actions.pushReachCase(23, 21, 3, 3);
      actions.pushScript({
        onTrigger: () => { level.initializeDialog(elder, "steel-rangers/elder"); },
        onCancel:  () => { level.tasks.addUniqueTask("receiveGuestTask", 1000, 1); }
      });
      actions.start();
    }
  }

  watchTrespassers() { // TODO not good, this need rewriting
    if (Council.areRangersHostile()) {
      Council.cancelReinforcements();
      return ;
    }
    if (Council.isRangerMember())
      return ;
    const zone = level.getTileZone("council-room");

    if (Council.partyMembers().some(member => !level.isInsideZone(zone, member)))
      Council.turnRangersHostile();
  }

  onZoneEntered(zoneName, character) {
    if (zoneName === "scribe-lab" && character === game.player)
      this.onScribeLabEntered();
    const elevatorsZones = ["elevator-1", "elevator-2", "elevator-3"];
    if (character == game.player && elevatorsZones.indexOf(zoneName) >= 0) {
      this.onElevatorEntered();
      return true;
    }
  }

  // The scribes notice the OSI device on their own, the player cannot present it
  onScribeLabEntered() {
    const scribe = level.findObject("scribe-lab.scribe");

    if (level.hasVariable("osiDeviceSearched") || level.combat || Council.areRangersHostile()
        || !scribe || !scribe.isAlive() || !game.player.inventory.count("osi-strange-device"))
      return ;
    level.initializeDialog(scribe, "steel-rangers/osi-scribe", "alarm");
  }

  onElevatorEntered() {
    game.openPrompt(i18n.t("elevator-prompt"), [
      { label: "1", callback: this.useElevator.bind(this, 1) },
      { label: "2", callback: this.useElevator.bind(this, 2) },
      { label: "3", callback: this.useElevator.bind(this, 3) }
    ])
  }

  useElevator(floorNumber) {
    level.insertPartyIntoZone(game.playerParty, `elevator-${floorNumber}-entry`);
  }
}
