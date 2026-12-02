import {TheaterGhoul} from "./ghoul.mjs";

export default class extends TheaterGhoul {
  get dialogName() { return "capital/theater/mercenary"; }
  get refusesToTalkWhenAsleep() { return true; }
  get bedName() { return "mercenary-room.bed"; }
  get defaultWorkPosition() { return { x: 14, y: 36, z: 0 }; }
  get sleepingBubbleColor() { return "red"; }
}
