import {shouldSendBibinMessenger} from "../../quests/cristal-den/bibins-meeting.mjs";

const taskName = "bibinMessengerTick";
const dialogName = "cristal-den/bibins/messenger";
const talkingDistance = 3;

export class BibinMessengerComponent {
  constructor(parent) {
    parent[taskName] = this.tick.bind(this);
  }

  load() {
    if (shouldSendBibinMessenger())
      level.tasks.addUniqueTask(taskName, 2000, 0);
  }

  isAvailable(guard) {
    return !!guard && guard.isAlive() && !guard.unconscious && !guard.isEnemy(game.player);
  }

  findGuard() {
    const guards = level.find("hostel.guards.floor-0.*").filter(guard => this.isAvailable(guard));

    guards.sort((a, b) => a.getDistance(game.player) - b.getDistance(game.player));
    return guards[0];
  }

  tick() {
    if (!shouldSendBibinMessenger()) {
      level.tasks.removeTask(taskName);
      return ;
    }
    if (level.combat)
      return ;
    if (!this.isAvailable(this.guard)) {
      this.guard = this.findGuard();
      this.guard?.actionQueue.reset();
    }
    if (!this.guard)
      return ;
    if (this.isCloseEnough(this.guard))
      this.deliver(this.guard);
    else if (this.guard.actionQueue.isEmpty()) {
      this.guard.movementMode = "running";
      this.guard.actionQueue.pushReach(game.player);
      this.guard.actionQueue.start();
    }
  }

  isCloseEnough(guard) {
    return guard.floor === game.player.floor
        && guard.getDistance(game.player) <= talkingDistance;
  }

  deliver(guard) {
    this.guard = null;
    guard.actionQueue.reset();
    guard.movementMode = "walking";
    level.initializeDialog(guard, dialogName);
  }
}
