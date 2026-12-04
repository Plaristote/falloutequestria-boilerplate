import Inn from "../inn.mjs";

export default class extends Inn {
  get freeRoomNumber() {
    return this.model.getVariable("freeRoom", 0);
  }

  getRandomRoom() {
    if (this.freeRoomNumber)
      return this.freeRoomNumber;
    return super.getRandomRoom();
  }

  hostRefugees() {
    if (this.freeRoomNumber == 0 && this.roomCount !== 0) {
      const characterSheets = [1, 2, 3].map(i => `thornhoof/refugees/refugee#${i}`);
      const script = "thornhoof/refugees/refugee";
      const freeRoom = this.rentedRoomNumber || this.roomCount;
      const minPerRoom = 3;
      const maxPerRoom = 5;
      let count = 0;

      for (let number = 1 ; number <= this.roomCount ; ++number) {
        if (number === freeRoom)
          continue ;
        const room = this.getRoomByNumber(number);
        const perRoom = Math.floor(Math.random() * (maxPerRoom - minPerRoom + 1)) + minPerRoom;

        for (let i = 0 ; i < perRoom ; ++i) {
          const sheet = characterSheets[count % characterSheets.length];
          const refugee = room.factory().generateCharacter(`refugee#${i + 1}`, sheet);

          refugee.setScript(script);
          if (!level.moveCharacterToZone(refugee, room.controlZone))
            level.deleteObject(refugee);
          count++;
        }
        this.toggleRoomLock(number, false);
      }
      this.model.setVariable("freeRoom", freeRoom);
    }
  }
}
