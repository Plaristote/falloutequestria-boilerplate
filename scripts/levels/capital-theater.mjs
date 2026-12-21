import {LevelBase} from "./base.mjs";
import {isSleepTime} from "../characters/capital/theater/ghoul.mjs";
import LoveScene from "../scenes/capital/ghouls-love.mjs";

const lightLayers = ["hall", "bar"];
const ghoulFighters = ["founder", "engineer", "journalist", "mercenary"];

export default class extends LevelBase {
  get faction() {
    return "ash-aven";
  }

  get interiorAmbiance() {
    return "dirty-room";
  }

  get exteriorAmbiance() {
    return "town-ruins";
  }

  onLoaded() {
    super.onLoaded();
    this.updateLights();
    level.tasks.addUniqueTask("updateLights", 30000, 0);
    this.loveScene = new LoveScene(this, "ghouls-love");
    if (this.isLoveScenePending && !this.loveScene.active)
      level.tasks.addUniqueTask("startLoveScene", 1500, 1);
    if (game.hasVariable("capitalTheaterFromTunnels")) {
      game.unsetVariable("capitalTheaterFromTunnels");
      this.onArrivedFromTunnels();
    }
  }

  updateLights() {
    const lit = !isSleepTime();

    lightLayers.forEach(name => {
      const layer = level.tilemap.getLightLayer(name);

      if (layer && layer.visible !== lit)
        layer.visible = lit;
    });
  }

  get loveSceneGhouls() {
    return [level.findObject("singer"), level.findObject("barmaid")];
  }

  get isLoveScenePending() {
    const quest = game.quests.getQuest("capital/ghouls-love");

    return !!quest && quest.inProgress
        && quest.isObjectiveCompleted("mediate") && !quest.isObjectiveCompleted("confession")
        && this.loveSceneGhouls.every(ghoul => ghoul && ghoul.isAlive() && !ghoul.unconscious);
  }

  get canStartLoveScene() {
    return this.isLoveScenePending && !this.loveSceneGhouls.some(ghoul => ghoul.script.isAsleep());
  }

  onLoveMediated() {
    const quest = game.quests.getQuest("capital/ghouls-love");
    const delay = quest.hasVariable("slowBurn") ? 90 * 60 * 1000 : 1500;

    level.tasks.addUniqueTask("startLoveScene", delay, 1);
  }

  startLoveScene() {
    if (this.loveScene.active || !this.isLoveScenePending)
      return ;
    if (level.combat || !this.canStartLoveScene)
      level.tasks.addUniqueTask("startLoveScene", 10 * 60 * 1000, 1);
    else
      this.loveScene.initialize();
  }

  continueLoveScene() {
    if (this.loveScene.active)
      this.loveScene.reallyTriggerNextStep();
  }

  get founder() {
    return level.findObject("founder");
  }

  onArrivedFromTunnels() {
    const shelf = level.findObject("founder-room.shelf");

    if (shelf && !shelf.script.moved) {
      shelf.script.pushAside();
      game.appendToConsole(i18n.t("messages.tunnel-hatch-pushed"));
    }
    if (this.shouldFounderBeSurprised)
      level.tasks.addUniqueTask("startFounderSurprise", 1500, 1);
  }

  get shouldFounderBeSurprised() {
    const founder = this.founder;

    return founder && founder.isAlive()
        && !founder.hasVariable("talkedTo")
        && !founder.hasVariable("openTunnel")
        && !founder.hasVariable("tunnelArrivalDone")
        && !founder.hasVariable("notTalking");
  }

  startFounderSurprise() {
    const founder = this.founder;

    if (!this.shouldFounderBeSurprised || level.combat)
      return ;
    founder.setVariable("tunnelArrivalDone", 1);
    founder.actionQueue.reset();
    founder.lookAt(game.player);
    level.cameraFocusRequired(founder);
    level.initializeDialog(founder, "capital/theater/founder", "tunnel-surprise");
  }

  onFounderCalledForHelp() {
    game.dataEngine.addReputation("ash-aven", -30);
    level.tasks.addUniqueTask("ghoulsAttackPlayer", 500, 1);
  }

  ghoulsAttackPlayer() {
    ghoulFighters.map(name => level.findObject(name)).filter(ghoul => ghoul && ghoul.isAlive()).forEach(ghoul => {
      ghoul.actionQueue.reset();
      ghoul.setAsEnemy(game.player);
      ghoul.fieldOfView.setEnemyDetected(game.player);
      level.joinCombat(ghoul);
    });
  }
}
