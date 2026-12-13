// The one spell Beryl poured into the battery, released during the battle
const sentries = 6;

function allies() {
  const found = level.find(object => object.objectName.indexOf("battle-allies") == 0);

  game.playerParty.list.concat([game.player]).forEach(member => {
    if (found.indexOf(member) < 0)
      found.push(member);
  });
  return found.filter(ally => ally.isAlive());
}

function announce(spell) {
  game.appendToConsole(i18n.t(`quests.thornhoof/batteryCharge.release-${spell}`));
}

export function releaseOnAssault(spell, warriors) {
  if (spell == "frost") {
    allies().forEach(ally => {
      const buff = ally.getBuff("frost-armor") || ally.addBuff("frost-armor");

      buff.tasks.removeTask("wearOff");
      buff.tasks.addTask("wearOff", 10 * 60 * 1000, 1);
    });
    announce(spell);
  } else if (spell == "lullaby") {
    const from = game.player.position;
    const distance = target => Math.abs(target.position.x - from.x) + Math.abs(target.position.y - from.y);

    warriors.filter(warrior => warrior.objectName != "stormhide")
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, sentries)
      .forEach(warrior => { warrior.addBuff("ko").script.charges = 12; });
    announce(spell);
  }
}

// Field mend waits until someone on our side is badly hurt
export function releaseWhenHurt(spell) {
  if (spell != "mend" || level.hasVariable("mendReleased"))
    return ;
  const team = allies();

  if (team.some(ally => ally.statistics.hitPoints < ally.statistics.maxHitPoints * 0.4)) {
    team.forEach(ally => { ally.statistics.hitPoints = ally.statistics.maxHitPoints; });
    level.setVariable("mendReleased", 1);
    announce(spell);
  }
}
