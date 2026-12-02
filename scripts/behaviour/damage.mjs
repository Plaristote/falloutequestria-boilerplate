export function hitPointsLost(target, damage) {
  return Math.max(0, Math.min(Math.trunc(damage), target.statistics.hitPoints));
}

export function dealDamage(target, damage, dealer, report = {}) {
  if (target.isAlive()) {
    game.log(Object.assign({ category: "damage", target: target }, report, {
      amount: hitPointsLost(target, damage)
    }));
    target.takeDamage(damage, dealer);
  }
}

export function reportFall(character) {
  if (character.isAlive() && !character.unconscious)
    game.log({ category: "effect", effect: "fall-prone", target: character });
}

// Should never be useful, but we might not translate all the weapons name. Remove this if we actually manage to.
export function reportableItem(item) {
  const key = `items.${item.itemType}`;

  return i18n.t(key) === key ? null : item;
}

// For when the caller already reports that the target is knocked out
export function knockOutSilently(target) {
  target.setVariable("ko-reported", true);
  target.addBuff("ko");
  target.unsetVariable("ko-reported");
}
