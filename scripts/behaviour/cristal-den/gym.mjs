import {RoutineComponent} from "../routine.mjs";
import {onCatchBibinAttention} from "../../quests/cristal-den/bibins-meeting.mjs";

function onChampionTitleAcquired() {
  onCatchBibinAttention("champion");
  level.script.sendBibinMessenger?.();
  game.player.statistics.togglePerk("boxingChampion", true);
}

const fightPrizes = [150, 250, 400, 800];
const betWinningsToCatchBibinAttention = 2000;
const killsBeforeRingBan = 2;
const betFortuneBuff = "bet-fortune";

export class Gym {
  constructor(model) {
    this.model = model;
    this.routineComponent = new RoutineComponent(this, [
      {hour: "22", minute: "01", callback: "startMatches"},
      {hour: "02", minute: "00", callback: "stopMatches" }
    ]);
    this.routineComponent.refreshInterval = 20180;
  }

  initialize() {
    this.routineComponent.updateRoutine();
  }

  get openForMatches() {
    return this.routineComponent.getCurrentRoutineName() == "startMatches";
  }

  get canPlayerJoinCombat() {
    return !this.combatOngoing
        && !this.playerBannedFromRing
        && this.routineComponent.getCurrentRoutine().callback == "startMatches";
  }

  get ringKills() {
    return this.model.getVariable("ringKills", 0);
  }

  set ringKills(value) {
    this.model.setVariable("ringKills", value);
  }

  get playerBannedFromRing() {
    return this.ringKills >= killsBeforeRingBan
        && !this.model.hasVariable("championTitleAwarded")
        && this.playerCurrentOpponent != null;
  }

  // The opponent of the ongoing (or just ended) player fight. Stored, so that
  // the fight's outcome never depends on the win count changing under our feet.
  get fightOpponent() {
    const path = this.model.getVariable("fightOpponent", "");

    return path ? level.findObject(path) : null;
  }

  set fightOpponent(opponent) {
    if (opponent)
      this.model.setVariable("fightOpponent", opponent.path);
    else
      this.model.unsetVariable("fightOpponent");
  }

  get fightResolved() {
    return this.model.getVariable("fightResolved", 0) == 1;
  }

  isPlayerOpponent(character) {
    return this.combatOngoing && !this.fightResolved && this.fightOpponent == character;
  }

  get ringZone() {
    return level.getTileZone("ring");
  }

  get ringExitZone() {
    return level.getTileZone("ring-exit");
  }

  get referee() {
    return this.model.findObject("boxing-manager");
  }

  get boxers() {
    return this.model.find("boxer-*").filter(function(character) {
      return character.isAlive();
    });
  }

  get trainingAppliances() {
    return this.model.findGroup("training-appliances").objects;
  }

  get inventoryStorage() {
    return this.model.findObject("storage-chest");
  }

  get ringCharacters() {
    const blacklist = [game.player, this.referee];

    return level.getZoneOccupants(this.ringZone).filter(function(character) {
      return character.type == "Character" && blacklist.indexOf(character) < 0;
    });
  }

  get ringFighters() {
    const fighters = this.ringCharacters;

    if (!this.model.tasks.hasTask("npcCombatTick"))
      fighters.push(game.player);
    return fighters;
  }

  labelForRingName(name) {
    return i18n.t(`cristal-den.ring.names.${name}`);
  }

  get ringName() {
    return this.labelForRingName(this.model.getVariable("ringName"));
  }

  set combatOngoing(value) {
    this.model.setVariable("combat", value ? 1 : 0);
  }

  get combatOngoing() {
    return this.model.getVariable("combat", 0) == 1;
  }

  set combatWinner(value) {
    this.model.setVariable("winner", value.path);
  }

  get combatWinner() {
    const path = this.model.getVariable("winner");
    return path === "player" ? game.player : level.findObject(path);
  }

  get playerWinCount() {
    return this.model.getVariable("winCount", 0);
  }

  set playerWinCount(value) {
    this.model.setVariable("winCount", value);
  }

  get boxerCount() {
    return this.model.find("boxer-*").length;
  }

  checkChampionTitle() {
    if (this.model.hasVariable("championTitleAwarded"))
      return ;
    const remaining = this.playerCurrentOpponent; // also skips boxers that are not around anymore

    if (!remaining && this.playerWinCount >= Math.max(1, this.boxerCount)) {
      this.model.setVariable("championTitleAwarded", 1);
      onChampionTitleAcquired();
    }
  }

  prizeForOpponent(opponent) {
    const match = /^boxer-(\d+)$/.exec(opponent ? opponent.objectName : "");
    const index = match ? parseInt(match[1], 10) : this.playerWinCount + 1;

    return fightPrizes[Math.min(Math.max(index, 1), fightPrizes.length) - 1];
  }

  get playerCurrentOpponent() {
    if (this.playerWinCount < 4) {
      const opponent = this.model.findObject(`boxer-${this.playerWinCount + 1}`);

      if (opponent && opponent.isAlive())
        return opponent;
      this.playerWinCount++;
      return this.playerCurrentOpponent;
    }
    return null;
  }

  get nextNpcFighters() {
    return [
      level.findObject(this.model.getVariable("npcFighterA")),
      level.findObject(this.model.getVariable("npcFighterB"))
    ];
  }

  set nextNpcFighters(characters) {
    this.model.setVariable("npcFighterA", characters[0].path);
    this.model.setVariable("npcFighterB", characters[1].path);
  }

  generateCheer() {
    const fighters = this.ringFighters;
    const fighter = fighters[Math.floor(Math.random() * 2)];
    const name = fighter == game.player ? this.ringName : fighter.displayName;
    const cheerIt = Math.floor(Math.random() * 7);

    return [i18n.t(`cristal-den.ring.cheers-${cheerIt}`, {name: name}), 4500, "beige"];
  }

  applyBetInfluence(combattants) {
    const betOn = this.model.getVariable("betOn", "");

    if (this.model.getVariable("betSolved", 1) != 0)
      return ;
    combattants.forEach(combattant => {
      if (combattant.path == betOn)
        combattant.addBuff(betFortuneBuff);
    });
  }

  clearBetInfluence() {
    this.model.find("boxer-*").forEach(boxer => {
      const buff = boxer.getBuff(betFortuneBuff);

      if (buff)
        buff.remove();
    });
  }

  placeBet(fighter, amount) {
    this.model.setVariable("betOn", fighter.path);
    this.model.setVariable("betAmount", amount);
    this.model.setVariable("betSolved", 0);
    this.model.setVariable("betWon", 0);
  }

  startMatches() {
    this.model.tasks.addUniqueTask("scheduleNpcMatch", 30000, 1);
  }

  stopMatches() {
    this.model.tasks.removeTask("scheduleNpcMatch");
  }

  scheduleNpcMatch() {
    let candidates = this.boxers;
    const combattants = [];

    if (this.routineComponent.getCurrentRoutineName() == "stopMatches")
      return ;
    console.log("Start match triggered", this.combatOngoing, candidates.length > 2);
    if (!this.combatOngoing && candidates.length > 2) {
      while (combattants.length < 2) {
        const i = Math.floor(Math.random() * candidates.length);
        combattants.push(candidates[i]);
        candidates.splice(i, 1);
      }
      this.nextNpcFighters = combattants;
      this.model.tasks.addUniqueTask("startNpcCombat", 30000, 1);
    }
    return combattants;
  }

  stashPlayerInventory() {
    game.player.inventory.unequipAllItems();
    game.player.inventory.transferTo(this.inventoryStorage.inventory);
  }

  unstashPlayerInventory() {
    this.inventoryStorage.inventory.transferTo(game.player.inventory);
  }

  startPlayerCombat() {
    if (!this.combatOngoing) {
      const opponent = this.playerCurrentOpponent;

      this.fightOpponent = opponent;
      this.model.setVariable("fightResolved", 0);
      this.model.unsetVariable("fightKilled");
      this.combatOngoing = true;
      game.player.script.invulnerable = true;
      level.moveCharacterToZone(game.player,  "ring-entry-A", 2);
      level.moveCharacterToZone(opponent,     "ring-entry-B", 2);
      level.moveCharacterToZone(this.referee, "ring-entry-C", 2);
      opponent.statistics.hitPoints = opponent.statistics.maxHitPoints;
      this.stashPlayerInventory();
      this.combatPresentation(game.player, opponent);
      this.model.tasks.addTask("triggerPlayerCombat", this.presentationTime, 1);
      this.model.tasks.removeTask("startNpcCombat");
    }
  }

  triggerPlayerCombat() {
    const opponent = this.fightOpponent;

    this.model.unsetVariable("fightPrize");
    opponent.statistics.faction = "";
    opponent.setAsEnemy(game.player);
    this.model.tasks.addUniqueTask("watchPlayerCombat", 1000, 0);
  }

  // There is no hook for fighters falling unconscious: watch for it.
  watchPlayerCombat() {
    const opponent = this.fightOpponent;

    if (!this.combatOngoing || this.fightResolved || !opponent) {
      this.model.tasks.removeTask("watchPlayerCombat");
      return ;
    }
    if (game.player.unconscious)
      this.onPlayerLosesCombat();
    else if (!opponent.isAlive() || opponent.unconscious)
      this.onPlayerWinsCombat();
  }

  // Returns false if the fight was already resolved
  resolvePlayerCombat() {
    if (!this.combatOngoing || this.fightResolved)
      return false;
    this.model.setVariable("fightResolved", 1);
    this.model.tasks.removeTask("watchPlayerCombat");
    return true;
  }

  onPlayerWinsCombat() {
    const opponent = this.fightOpponent;
    const killed = opponent != null && !opponent.isAlive();
    let xpGain;

    if (!this.resolvePlayerCombat())
      return ;
    this.combatWinner = game.player;
    if (killed) {
      this.ringKills++;
      this.model.setVariable("fightKilled", 1);
      this.model.setVariable("killedOpponent", opponent.path);
    }
    game.dataEngine.addReputation("cristal-den", killed ? -5 : 5);
    this.onPlayerCombatEnds();
    xpGain = 100 + this.playerWinCount * 60;
    game.player.statistics.addExperience(xpGain);
    game.appendToConsole(i18n.t("messages.xp-gain", { xp: xpGain }));
  }

  onPlayerLosesCombat() {
    if (!this.resolvePlayerCombat())
      return ;
    this.combatWinner = this.fightOpponent;
    game.dataEngine.addReputation("cristal-den", -5);
    this.onPlayerCombatEnds();
  }

  // The body of a boxer killed in the ring is not carried out of it: it's removed
  removeKilledOpponent() {
    const path = this.model.getVariable("killedOpponent", "");
    const body = path ? level.findObject(path) : null;

    this.model.unsetVariable("killedOpponent");
    if (body)
      level.deleteObject(body);
  }

  endingLines(playerWin, killed) {
    const randomOutroLine = Math.floor(Math.random() * 3);

    if (killed) {
      const kind = this.ringKills > 1 ? "again" : "first";

      return [
        i18n.t(`cristal-den.ring.combat-killed-${kind}-0`),
        i18n.t(`cristal-den.ring.combat-killed-${kind}-1`, {name: this.ringName})
      ];
    }
    return [
      i18n.t(`cristal-den.ring.combat-ending-part-0-${randomOutroLine}`),
      i18n.t(`cristal-den.ring.combat-ending-part-1-${playerWin ? 0 : 1}`, {
        name: playerWin ? this.ringName : this.combatWinner.displayName
      })
    ];
  }

  onPlayerCombatEnds() {
    const opponent = this.fightOpponent;
    const actions = this.referee.actionQueue;
    const self = this;
    const playerWin = this.combatWinner == game.player;
    const killed = this.model.getVariable("fightKilled", 0) == 1;
    const prize = this.prizeForOpponent(opponent);
    const lines = this.endingLines(playerWin, killed);

    this.unstashPlayerInventory();
    game.player.script.invulnerable = false;
    opponent.setAsFriendly(game.player);
    opponent.fieldOfView.reset();
    this.model.setVariable("fightWon", this.combatWinner == game.player);
    if (level.combat)
      level.scheduleCombatEnd();
    actions.pushReach(this.combatWinner);
    actions.pushSpeak(lines[0], 5000, "white");
    actions.pushWait(5);
    actions.pushSpeak(lines[1], 5000, "white");
    actions.pushWait(5);
    actions.pushScript({
      onTrigger: function() {
        if (playerWin) {
          // Fixed now: the prize must not depend on the win count when the manager pays it.
          self.model.setVariable("fightPrize", prize);
          self.playerWinCount++;
          self.checkChampionTitle();
        }
        if (opponent.isAlive()) {
          opponent.statistics.faction = "cristal-den";
          opponent.setAsFriendly(game.player);
        }
        game.player.wakeUp();
        level.moveCharacterToZone(game.player, self.ringExitZone);
        self.finalizeCombat();
      },
      onCancel: function() {
        self.model.tasks.addTask("onPlayerCombatEnds", 1515, 1);
      }
    });
    actions.start();
  }

  startNpcCombat() {
    this.combatOngoing = true;
    if (!this.model.tasks.hasTask("npcCombatTick")) {
      const combattants = this.nextNpcFighters;
      level.moveCharacterToZone(combattants[0], "ring-entry-A", 2);
      level.moveCharacterToZone(combattants[1], "ring-entry-B", 2);
      level.moveCharacterToZone(this.referee,   "ring-entry-C", 2);
      combattants.forEach(combattant => { combattant.statistics.hitPoints = combattant.statistics.maxHitPoints; });
      this.applyBetInfluence(combattants);
      this.combatPresentation(combattants[0], combattants[1]);
      this.model.tasks.addTask("npcCombatTick", this.presentationTime, 1);
    }
  }

  fighterName(character) {
    if (character == game.player)
      return this.ringName;
    return character.displayName;
  }

  combatPresentation(characterA, characterB) {
    const actions = this.referee.actionQueue;
    const self = this;
    const randomIntroLine = Math.floor(Math.random() * 3);

    actions.reset();
    actions.pushSpeak(i18n.t("cristal-den.ring.combat-introduction-1"), 3000, "white");
    actions.pushWait(3);
    actions.pushSpeak(i18n.t(`cristal-den.ring.combat-introduction-2-${randomIntroLine}`, {
      name1: this.fighterName(characterA),
      name2: this.fighterName(characterB)
    }), 4000, "white");
    actions.pushWait(4);
    actions.pushSpeak(i18n.t("cristal-den.ring.combat-introduction-3"), 3500, "white");
    actions.start();
    this.presentationTime = 7000;
  }

  npcCombatTick() {
    const combattants = this.ringCharacters;
    const it = Math.floor(Math.random() * 2);

    if (combattants.length > 1) {
      this.npcCombatAction(combattants[it], it == 0 ? combattants[1] : combattants[0]);
      this.model.tasks.addTask("npcCombatTick", 1840, 1);
    }
  }

  npcCombatAction(character, target) {
    const actions = character.actionQueue;

    actions.reset();
    actions.pushReach(target);
    actions.pushLookAt(target);
    actions.pushAnimation("melee");
    actions.pushScript(this.npcOnCombatAction.bind(this, character, target));
    actions.start();
  }

  npcOnCombatAction(character, target) {
    const hpLeft = target.statistics.hitPoints;

    if (hpLeft > 15) {
      const luck = character.getBuff(betFortuneBuff);
      const factor = luck ? 1 + 0.3 * luck.getVariable("ratio", 0) : 1;
      const damage = (character.statistics.meleeDamage + Math.ceil(Math.random() * 3)) * factor;

      target.takeMitigableDamage(Math.max(1, Math.round(damage)), "blunt", null);
    }
    else {
      target.addBuff("ko");
      this.model.tasks.removeTask("npcCombatTick");
      this.model.tasks.addTask("npcCombatEnd", 1515, 1);
      this.combatWinner = character;
    }
  }

  npcCombatEnd() {
    const actions = this.referee.actionQueue;
    const self = this;
    const randomOutroLine = Math.floor(Math.random() * 3);

    actions.pushReach(this.combatWinner);
    actions.pushSpeak(i18n.t(`cristal-den.ring.combat-ending-part-0-${randomOutroLine}`), 5000, "white");
    actions.pushWait(5);
    actions.pushSpeak(i18n.t("cristal-den.ring.combat-ending-part-1-0", {name: this.combatWinner.displayName}), 5000, "white");
    actions.pushWait(5);
    actions.pushScript({
      onTrigger: this.finalizeCombat.bind(this),
      onCancel: function() { self.model.tasks.addTask("npcCombatEnd", 1515, 1); }
    });
    actions.start();
    if (this.model.getVariable("betSolved", 1) == 0) {
      this.model.setVariable("betWon", this.combatWinner.path == this.model.getVariable("betOn"))
      this.model.setVariable("betSolved", 1);
      this.recordBetResult();
    }
  }

  recordBetResult() {
    const amount = this.model.getVariable("betAmount", 0);
    const total = this.model.getVariable("betNetWinnings", 0)
                + (this.model.getVariable("betWon", 0) == 1 ? amount : -amount);

    this.model.setVariable("betNetWinnings", total);
    if (total > betWinningsToCatchBibinAttention) {
      onCatchBibinAttention("bets");
      level.script.sendBibinMessenger?.();
    }
  }

  finalizeCombat() {
    this.removeKilledOpponent();
    this.clearBetInfluence();
    level.setCharacterPosition(this.referee, 9, 21, 2);
    this.ringCharacters.forEach(character => {
      character.wakeUp();
      level.moveCharacterToZone(character, this.ringExitZone);
    });
    this.combatOngoing = false;
    this.scheduleNpcMatch();
  }
}
