// Both ends of the passage: the hatch inside the OSI walls and the ladder in the tunnels
export default class {
  constructor(model) {
    this.model = model;
  }

  getAvailableInteractions() {
    return ["use", "look"];
  }

  onUse(user) {
    if (user !== game.player)
      return false;
    if (level.combat)
      game.appendToConsole(i18n.t("messages.not-available-in-combat"));
    else if (level.name === "capital-tunnels")
      game.switchToLevel("capital-obsidian", "from-tunnels");
    else
      game.switchToLevel("capital-tunnels", "from-obsidian");
    return true;
  }
}
