import LevelBase from "./cristal-den.mjs";
import {replaceDeadCaravanLeader} from "../behaviour/cristal-den/caravanLeadership.mjs";
import inventoryGuard from "../equipments/cristal-den-guards.mjs";

function isPatrolEscort(object) {
  return typeof object.hasVariable === "function" && object.hasVariable("patrolEscort");
}

function importCaravaners() {
  const caravanLeader = game.uniqueCharacterStorage.getCharacter("cristal-den/caravan-leader");

  if (game.quests.getQuest("thornhoof/caravan")?.script?.caravanInProgress)
     return ;
  if (caravanLeader && caravanLeader.isAlive())
    game.uniqueCharacterStorage.loadCharacterToCurrentLevel("cristal-den/caravan-leader", 17, 26);
  else
    replaceDeadCaravanLeader();
}

export class CristalDenEntrance extends LevelBase {
  get isCaravanLeaderHome() {
    return true;
  }

  onLoaded() {
    super.onLoaded();
    importCaravaners();
    this.removePatrolGuards();
    this.popPatrolGuards();
  }

  // Coming back from the enforcer patrol: the guards who survived arrive next to the player, and head back into town
  popPatrolGuards() {
    const count = game.getVariable("patrolEscortSurvivors", 0);

    if (count <= 0)
      return ;
    const members = [];
    const zone = "worldmap-entry";

    game.setVariable("patrolEscortSurvivors", 0);
    for (let i = 0 ; i < count ; ++i)
      members.push({ sheet: "cristal-den/guard", inventory: inventoryGuard(i) });
    const group = game.createNpcGroup({ name: "cristal-den-patrol-survivors", members: members, faction: "cristal-den-guard" });

    level.insertPartyIntoZone(group, zone);
    group.list.forEach(guard => guard.setVariable("patrolEscort", 1));
    level.tasks.addTask("sendPatrolGuardsAway", 2500, 1);
  }

  // Same mechanism as the passersby: walk to the exit towards the center of town, and disappear when it is reached
  sendPatrolGuardsAway() {
    const exit = level.findZones(zone => zone.name == "market-place")[0];

    if (!exit) {
      this.removePatrolGuards();
      return ;
    }
    level.find(isPatrolEscort).forEach(guard => {
      const target = level.getClosestPosition(exit, guard.position);
      const actions = guard.actionQueue;

      actions.reset();
      actions.pushMovement(target.x, target.y, exit.floor);
      actions.pushScript({
        onTrigger: () => level.deleteObject(guard),
        onCancel: () => {}
      });
      actions.start();
    });
    // If somepony is blocked on the way, they still do not stay forever
    level.tasks.addUniqueTask("removePatrolGuards", 120000, 1);
  }

  removePatrolGuards() {
    level.find(isPatrolEscort).forEach(guard => level.deleteObject(guard));
  }
}
