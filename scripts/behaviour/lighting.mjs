export const DarknessToHitPenalty = 20;
export const NightStartsAt = 22;
export const NightEndsAt   = 6;

export function isNight(hour = game.timeManager.hour) {
  return hour >= NightStartsAt || hour < NightEndsAt;
}

function isDaylit() {
  return level.useDaylight === true && !isNight();
}

export function isLitAt(x, y, floor = 0) {
  try {
    return level.script?.isAlwaysLit === true || isDaylit() || level.isLit(x, y, floor);
  } catch (err) {
    return true;
  }
}

export function isInLight(object) {
  return isLitAt(Math.round(object.position.x), Math.round(object.position.y), object.floor || 0);
}
