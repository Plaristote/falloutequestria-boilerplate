import {randomCheck} from "./random.mjs";
import {dealDamage, reportFall} from "./damage.mjs";
import * as incidents from "./incidents/index.mjs";

function makeExplosionAnimationAt(x, y) {
  const ground = level.tilemap.getLayer("ground");
  const tile   = ground ? ground.getTile(x, y) : null;

  if (tile) {
    return {
      "type": "Sprite",
      "name": "effects",
      "animation": "explosion",
      "fromX": tile.renderPosition.x,
      "fromY": tile.renderPosition.y
    };
  }
  return {};
}

export class BlastWave {
  constructor(position) {
    this.position = position;
    this.radius = 0;
  }

  withRadius(radius) { this.radius = radius; return this; }

  trigger() {
    const fromPos  = [this.position.x - this.radius, this.position.y - this.radius];
    const toPos    = [this.position.x + this.radius, this.position.y + this.radius];

    for (var x = fromPos[0] ; x <= toPos[0] ; ++x) {
      for (var y = fromPos[1] ; y <= toPos[1] ; ++y) {
        const objects = level.getDynamicObjectsAt(x, y, this.position.z);

        if (this.position.z === level.currentFloor)
          this.triggeredOnPosition(x, y);
        objects.forEach(this.triggeredOnObject.bind(this));
      }
    }
  }

  triggeredOnPosition(x, y) {
  }

  triggeredOnObject(object) {
  }
};

export class Explosion extends BlastWave {
  constructor(position) {
    super(position);
    this.damage = 10;
    this.damageType = "explosion";
    this.sound = "explosion";
  }

  withWearer(wearer) { this.wearer = wearer; return this; }
  withSound(sound)   { this.sound  = sound;  return this; }
  withDamage(damage) { this.damage = damage; return this; }
  withDamageType(t)  { this.damageType = t;  return this;}
  withDamageDealer(damageDealer) { this.damageDealer = damageDealer; return this; }

  trigger() {
    this.victims = [];
    this.propertyDamaged = false;
    super.trigger();
    game.sounds.play(this.sound);
    if (this.damageDealer)
      incidents.onExplosion(this.damageDealer, this.victims, this.propertyDamaged, this.position);
  }

  triggeredOnPosition(x, y) {
    level.addAnimationSequence({ steps: [makeExplosionAnimationAt(x, y)] });
  }

  triggeredOnObject(object) {
    switch (object.getObjectType()) {
    case "Character":
      this.applyDamageOnCharacter(object);
      break ;
    case "Doorway":
      this.applyDamageOnDoorway(object);
      break ;
    case "DynamicObject":
    case "StorageObject":
    case "InventoryItem":
      this.applyDamageOnDestructible(object);
      break ;
    }
  }

  applyDamageOnCharacter(character) {
    const wasNotHostile = this.victims && this.victims.indexOf(character) < 0 && !(this.damageDealer && character.isEnemy(this.damageDealer));
    if (wasNotHostile)
      this.victims.push(character);
    let resistance = (character.statistics.strength * 2 + character.statistics.endurance + character.statistics.agility);
    let damage = this.damage;

    if (character === this.wearer)
      damage *= 2;
    if (typeof character.script?.mitigateDamage == "function")
      damage = character.script.mitigateDamage(damage, this.damageType, this.damageDealer);
    dealDamage(character, damage, this.damageDealer, { actor: this.damageDealer });
    console.log("Running resistance check for", character.statistics.name, "with threshold", resistance);
    randomCheck(resistance, {
      failure: this.onFailedResistCheck.bind(this, character, damage),
      criticalFailure: this.onCriticallyFailedResistCheck.bind(this, character, damage)
    });
  }

  onFailedResistCheck(character, damage) {
    const slideDistance = Math.max(1, damage / 10);

    console.log("- resistance check failed");
    reportFall(character);
    character.fallAwayFrom(this.position.x, this.position.y, slideDistance);
  }

  onCriticallyFailedResistCheck(character, damage) {
    this.onFailedResistCheck(character, damage);
    console.log("TODO: implement critical failure to explosion resistance");
    character.addBuff("ko");
  }

  applyDamageOnDoorway(object) {
    if (object.destructible) {
      this.propertyDamaged = true;
      object.bustOpen(this.damage);
    }
  }

  applyDamageOnDestructible(object) {
    if (object.destructible) {
      this.propertyDamaged = true;
      level.deleteObject(object);
    }
    else if (typeof object.script?.onDamaged == "function")
      object.script.onDamaged();
  }
}


export function explode(position, radius, damage, wearer, damageDealer) {
  const explosion = new Explosion(position);

  explosion.withWearer(wearer)
           .withDamage(damage)
           .withRadius(radius)
           .withDamageDealer(damageDealer)
           .trigger();
}
