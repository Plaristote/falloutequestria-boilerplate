import {CharacterBehaviour} from "../character.mjs";
import SeekAndDestroyComponent from "../components/seekAndDestroy.mjs";
import {SquadFighterComponent} from "../components/squadFighter.mjs";
import {isBattleRunning} from "../../behaviour/thornhoof/battle.mjs";

export default class extends CharacterBehaviour {
  constructor(model) {
    super(model);
    this.squadFighter = new SquadFighterComponent(this);
    this.seekAndDestroy = new SeekAndDestroyComponent(this, this.findNextTarget.bind(this));
  }

  onLoaded() {
    this.seekAndDestroy.onLoaded();
  }

  initialize() {
    this.seekAndDestroy.enable();
  }

  get squad() {
    return level.find(object => object.objectName.indexOf("battle-allies") == 0);
  }

  // The closest warrior, so that the column doesn't walk past one camp to reach another
  findNextTarget() {
    if (!isBattleRunning() || level.hasVariable("duel"))
      return null;
    const from = this.model.position;
    const distance = target => Math.abs(target.position.x - from.x) + Math.abs(target.position.y - from.y);

    return level.script.warriors.sort((a, b) => distance(a) - distance(b))[0] || null;
  }
}
