export default class Dialog {
  constructor(dialog) {
    this.dialog = dialog;
  }

  entryText() {
    if (level.hasVariable("osiDeviceSearched"))
      return { textKey: "entry-after", mood: "neutral" };
  }

  onSearched() {
    level.setVariable("osiDeviceSearched", 1);
  }
}
