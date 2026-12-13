import HerdBattleLevel from "./components/herdBattle.mjs";
import * as Herd from "../quests/thornhoof/herdState.mjs";

// The Tall Manes: a ridge camp with firing lines in the open, a hall of long rooms, and honor.
const duelRange = 9;
const duelYieldPercentage = 25;

const garrison = [
  [46, 6], [46, 35], [50, 28], [52, 8], [51, 39], [49, 20], [47, 39],  // the firing line along the ridge
  [26, 29], [23, 34], [32, 29], [33, 33],                              // the hall
  [17, 27], [14, 26], [13, 46], [12, 59], [34, 51], [50, 50],          // flanks and tents
  [14, 35], [18, 39]                                                   // Highcrest's guards
];

export default class extends HerdBattleLevel {
  get garrisonPositions() { return garrison; }

  get chief() {
    return {
      name: "highcrest", sheet: "golden-herd/highcrest", script: "golden-herd/highcrest.mjs", position: [15, 36],
      equipment: { armor: "metal-armor", saddle: "saddle", "use-1": "assault-rifle", "use-2": "combat-knife" },
      items: { "5.56-ammo": 60, "health-potion": 3 }
    };
  }

  get isChiefDown() {
    return Herd.isChiefDead("highcrest") || Herd.hasHighcrestYielded();
  }

  get highcrest() {
    return level.findObject("highcrest");
  }

  // The honor duel: offered once, to anyone who has not wronged Varka, when Highcrest is within earshot
  get duelAvailable() {
    return !Herd.isVarkaWronged() && !level.hasVariable("duelOffered") && !this.isChiefDown
        && !!this.highcrest && this.highcrest.isAlive();
  }

  // Offered and not yet answered with a fight: Highcrest can be talked to again if the player changed their mind
  get isDuelOffered() {
    return level.hasVariable("duelOffered") && !this.isDuelRunning && !this.isChiefDown;
  }

  get isDuelRunning() {
    return level.hasVariable("duel");
  }

  onBattleTick() {
    if (this.isDuelRunning)
      this.checkDuel();
    else if (this.duelAvailable && this.distanceToHighcrest() <= duelRange) {
      level.setVariable("duelOffered", 1);
      level.initializeDialog(this.highcrest, "golden-herd/highcrest");
    }
  }

  distanceToHighcrest() {
    const from = game.player.position, to = this.highcrest.position;

    return Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
  }

  // The Herd puts its weapons down for the duration. Only Highcrest and the player are at war.
  beginDuel() {
    level.setVariable("duel", 1);
    game.diplomacy.setAsEnemy(false, "golden-herd", "player");
    if (level.combat)
      level.scheduleCombatEnd();
    game.player.setAsEnemy(this.highcrest);
    this.highcrest.setAsEnemy(game.player);
  }

  checkDuel() {
    const chief = this.highcrest;

    if (!chief || !chief.isAlive())
      return this.endDuel(false);
    if (chief.statistics.hpPercentage < duelYieldPercentage) {
      chief.setAsFriendly(game.player);
      this.endDuel(true);
    }
  }

  // Win or die, the tribe keeps its word: it leaves the field
  endDuel(yielded) {
    level.unsetVariable("duel");
    if (yielded)
      Herd.yieldHighcrest();
    game.appendToConsole(i18n.t(yielded ? "quests.thornhoof/battle.duel-yielded" : "quests.thornhoof/battle.duel-killed"));
    this.removeHerd();
    game.diplomacy.setAsEnemy(true, "golden-herd", "player");
  }
}
