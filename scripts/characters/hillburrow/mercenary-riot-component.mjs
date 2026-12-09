import * as Quest from "../../quests/hillburrow/slaveRiot.mjs";

export class MercenaryRiotComponent {
  constructor(parent) {
    const onAttacked = parent.onAttacked?.bind(parent);

    this.parent = parent;
    this.model = parent.model;
    ["onSlaveRiot", "slaveRiotTask", "searchForNextCombatTarget"].forEach(method => {
      parent[method] = this[method].bind(this);
    });
    parent.onAttacked = (dealer, damage, flags) => {
      onAttacked?.(dealer, damage, flags);
      this.onAttackedByPlayerParty(dealer);
    };
  }

  get ongoingRiot() {
    return Quest.getState() == Quest.states.Rioting;
  }

  onAttackedByPlayerParty(dealer) {
    if (level.name === "hillburrow-backtown"
        && game.playerParty.containsCharacter(dealer)
        && Quest.getState() < Quest.states.Rioting
        && level.findGroup("slaves").objects.length > 0)
      game.quests.addQuest("hillburrow/slaveRiot").script.startImprovisedRiot();
  }

  goToSlaveRiot() {
    this.model.actionQueue.pushReachNear(27, 19, 0, 4);
    this.model.actionQueue.start();
  }

  onSlaveRiot() {
    this.model.actionQueue.reset();
    this.model.actionQueue.pushWait(8);
    this.goToSlaveRiot();
  }

  slaveRiotTask() {
    if (!this.isBusy) {
      this.model.actionQueue.reset();
      this.goToSlaveRiot();
    }
  }

  searchForNextCombatTarget() {
    if (this.ongoingRiot) {
      const slaves = level.find("slaves.*").filter(slave => slave.isAlive());

      if (slaves.length) {
        const it = Math.floor(Math.random() * slaves.length);
        return slaves[it];
      }
      return game.player;
    }
    return this.parent.defaultCombatTargetLookup();
  }
}
