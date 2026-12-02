import {TheaterGhoul} from "./ghoul.mjs";

export class Singer extends TheaterGhoul {
  get dialogName() { return "capital/theater/singer"; }
  get refusesToTalkWhenAsleep() { return true; }
  get bedName() { return "singer-room.bed"; }
  get defaultWorkPosition() { return { x: 22, y: 25, z: 0 }; }
}
