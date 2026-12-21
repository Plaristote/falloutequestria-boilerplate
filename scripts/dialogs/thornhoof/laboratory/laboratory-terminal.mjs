import {skillCheck} from "../../../cmap/helpers/checks.mjs";
import {requireQuest, QuestFlags} from "../../../quests/helpers.mjs";
import {SentinelOutcome} from "../../../characters/rathian/flags.mjs";
import {States as RathianStates} from "../../../characters/rathian/thornhoof-laboratory-quest.mjs";
import * as Lore from "../../../quests/stable-103/sentinelLore.mjs";

class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  // Never created from here: the terminal can be used long before the Rathian quest, or without it ever starting
  get sentinelQuest() {
    return Lore.getRathianQuest();
  }

  get labQuest() {
    return requireQuest("thornhoof/scrollQuest", QuestFlags.HiddenQuest);
  }

  get labQuestScrollConfessed() {
    return this.labQuest.getVariable("confessedInIntro", 0) == 1;
  }

  get sentinelTerminal() {
    return this.dialog.npc;
  }

  // BEGIN SENTINEL
  // Rathian's tale of the laboratory, or the files found by searching the terminal
  get knowsAboutLaboratory() {
    return !!this.sentinelQuest?.hasVariable("knowsAboutLaboratory") || this.dialog.npc.hasVariable("foundAboutSentinel");
  }

  canLookUpSentinel() {
    return Lore.knowsAboutSentinel() && this.knowsAboutLaboratory
        && !Lore.isSentinelResolved() && !this.dialog.npc.script.sentinelResolved;
  }

  canStumbleUponSentinel() {
    return Lore.knowsAboutSentinel() && !this.dialog.npc.hasVariable("foundAboutSentinel");
  }

  onSentinelFilesFound() {
    this.dialog.npc.setVariable("foundAboutSentinel", 1);
  }

  rathianAccompanying() {
    return game.playerParty.containsCharacter(game.getCharacter("rathian"));
  }

  rathianConvinced() {
    return Lore.isRathianConvinced();
  }

  rathianOpposes(action) {
    if (!this.rathianAccompanying()) return false;
    if (this.rathianConvinced()) return action === "imprint-player";
    return true;
  }

  // Unless he was talked out of it, Rathian takes Sentinel for himself
  onRathianIntervenes() {
    if (!this.rathianConvinced())
      game.getCharacter("rathian").script.state = RathianStates.ClaimSentinel;
  }

  attemptSelfImprint() {
    if (this.rathianOpposes("imprint-player")) {
      this.onRathianIntervenes();
      return "sentinel-lookup/rathian-intervenes";
    }

    const success = skillCheck(game.player, "science", { target: 130 })
      || skillCheck(game.player, "spellcasting", { target: 130 })
      || skillCheck(game.player, "luck", { target: 160 });

    if (!success)
      return "sentinel-lookup/imprint-failure";

    this.sentinelTerminal.script.sentinelResolved = true;
    Lore.setSentinelOutcome(SentinelOutcome.AppliedToPlayer);
    this.onSentinelDealtWith();
    return "sentinel-lookup/imprint-success";
  }

  // Without the Rathian quest (it starts after the Celestial Device, and never does if the Herd falls first) there is nothing to close
  onSentinelDealtWith() {
    const quest = this.sentinelQuest;

    if (!quest)
      return ;
    if (this.rathianAccompanying())
      quest.setVariable("rathianConsented", 1);
    if (Lore.isRathianQuestStarted())
      quest.completeObjective("dealWithRathian");
  }

  attemptDestroySentinel() {
    if (this.rathianOpposes("destroy")) {
      this.onRathianIntervenes();
      return "sentinel-lookup/rathian-intervenes";
    }

    this.sentinelTerminal.script.sentinelResolved = true;
    Lore.setSentinelOutcome(SentinelOutcome.Destroyed);
    this.onSentinelDealtWith();
    return "sentinel-lookup/destroyed";
  }

  // BEGIN SCROLL LOGS
  foundScrollLogs() {
    return this.labQuest.hasVariable("foundScrollLogs");
  }

  canFindScrollLogs() {
    return !this.foundScrollLogs() && !this.labQuest.isObjectiveCompleted("holodisk");
  }

  canOpenScrollLogs() {
    return this.foundScrollLogs() && !this.labQuest.isObjectiveCompleted("holodisk");
  }

  searchComputer() {
    const time = 10 + Math.ceil(Math.random() * 90);

    game.asyncAdvanceTime(time);
    if (this.canStumbleUponSentinel()) {
      const success = skillCheck(game.player, "science", { target: 110 });
      if (success)
        return "sentinel-lookup/searched";
    } else if (this.canFindScrollLogs()) {
      const success = skillCheck(game.player, "science", {
        target: 160,
        bonus: this.labQuestScrollConfessed ? 50 : 0
      });
      if (success) {
        this.labQuest.setVariable("foundScrollLogs", 1);
        return "scroll-logs/searched";
      }
    } else {
      return "search-over";
    }
    return "search-failure";
  }

  // Reading the four entries is recorded: readScrollLogs is set once all of them have been read
  onScrollLogRead(entry) {
    this.labQuest.setVariable(`readScrollLog${entry}`, 1);
    if ([1, 2, 3, 4].every(i => this.labQuest.hasVariable(`readScrollLog${i}`)))
      this.labQuest.setVariable("readScrollLogs", 1);
  }

  readScrollLog1() { this.onScrollLogRead(1); }
  readScrollLog2() { this.onScrollLogRead(2); }
  readScrollLog3() { this.onScrollLogRead(3); }
  readScrollLog4() { this.onScrollLogRead(4); }

  get scrollHolodisk() {
    return game.player.inventory.getItemOfType("thornhoof-lab-quest-holodisk");
  }

  canUseScrollHolodisk() {
    return this.scrollHolodisk != null && !this.labQuest.isObjectiveCompleted("holodisk");
  }

  useScrollHolodisk() {
    this.labQuest.completeObjective("holodisk");
  }
}

export function create(dialog) {
  return new Dialog(dialog);
}
