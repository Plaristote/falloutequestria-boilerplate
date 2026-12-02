import {TheaterGhoul} from "./ghoul.mjs";

export class Journalist extends TheaterGhoul {
  get dialogName() { return "capital/theater/journalist"; }
  get bedName() { return "journalist-room.bed"; }
  get defaultWorkPosition() { return { x: 7, y: 46, z: 0 }; }

  get speakOnDetection() {
    return super.speakOnDetection && !this.model.hasVariable("met");
  }
}
