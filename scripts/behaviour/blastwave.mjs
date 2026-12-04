export class BlastWave {
  constructor(position) {
    this.position = position;
    this.origin = position;
    this.radius = 0;
  }

  withRadius(radius) { this.radius = radius; return this; }

  trigger() {
    const {x, y, z} = this.position;
    const area = level.getBlastArea(x, y, this.radius, z);

    this.origin = area.origin;
    if (z === level.currentFloor)
      area.positions.forEach(position => this.triggeredOnPosition(position.x, position.y));
    area.objects.forEach(object => this.triggeredOnObject(object));
  }

  triggeredOnPosition(x, y) {
  }

  triggeredOnObject(object) {
  }
}
