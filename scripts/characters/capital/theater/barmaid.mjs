import {TheaterGhoul} from "./ghoul.mjs";

export class Barmaid extends TheaterGhoul {
  get dialogName() { return "capital/theater/barmaid"; }
  get refusesToTalkWhenAsleep() { return true; }
  get bedName() { return "barmaid-room.bed"; }
  get defaultWorkPosition() { return { x: 31, y: 34, z: 0 }; }
}
