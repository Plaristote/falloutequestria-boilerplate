import {MovableObject} from "../../movable-object.mjs"

export class TunnelHatchMoveable extends MovableObject {
  get hatch() {
    return this.model.parent.findObject("hatch");
  }

  pushAside() {
    if (this.moved)
      return ;
    this.moved = true;
    level.setObjectPosition(this.model, 16, 9, 0);
  }

  onMoved() {
    this.hatch.toggleSneaking(false);
  }
}
