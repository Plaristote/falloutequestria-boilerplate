import {LevelBase} from "./base.mjs";
import {spawnCharacter} from "../behaviour/spawn.mjs";
import * as incidents from "../behaviour/incidents/index.mjs";

// The only characters spawned by code: the two Shadow Ponies of the ambush
// Placed alive in the editor: the Shadow Ponies got them long before the player arrives
const rangerBodies = [1, 2, 3].map(n => `floor#4.signal-hall.bos-corpses.bos-corpse#${n}`);
// The OSI terminals, placed in the editor
export const terminalPaths = ["floor#2.accounting.terminal", "floor#5.office.terminal", "floor#5.lab.terminal"];
const ambushPositions = [[25, 19, 3], [19, 25, 3]];

export default class extends LevelBase {
  get interiorAmbiance() {
    return "dirty-room";
  }

  get exteriorAmbiance() {
    return "town-ruins";
  }

  onLoaded() {
    super.onLoaded();
    this.killRangers();
    this.updateTerminals();
  }

  updateTerminals() {
    terminalPaths.forEach(path => level.findObject(path)?.script?.updateSprite());
  }

  killRangers() {
    if (level.hasVariable("rangersKilled"))
      return ;
    level.setVariable("rangersKilled", 1);
    // No incident, no reputation change, no death cry
    incidents.suppress(() => rangerBodies.forEach(path => {
      const ranger = level.findObject(path);

      if (!ranger || !ranger.isAlive())
        return ;
      const script = ranger.script;
      if (script) script.playReactionSound = () => {};
      ranger.takeDamage(ranger.statistics.hitPoints, null);
      if (script) delete script.playReactionSound;
    }));
  }

  onZoneEntered(zoneName, character) {
    if (zoneName === "rangers-ambush" && character === game.player)
      this.triggerAmbush();
  }

  triggerAmbush() {
    if (level.hasVariable("ambushTriggered"))
      return ;
    level.setVariable("ambushTriggered", 1);
    ambushPositions.forEach((position, i) => {
      spawnCharacter({
        name: `ambush-pony#${i + 1}`,
        sheet: "capital/shadow-pony",
        script: "capital/shadow-pony.mjs",
        position
      });
    });
  }
}
