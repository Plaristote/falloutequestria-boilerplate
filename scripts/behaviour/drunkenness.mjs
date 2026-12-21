import {randomCheck} from "./random.mjs";

export const NpcPassOutTicks = 60;

export function getDrunkCharges(target) {
  const buff = target.getBuff("drunk");

  return buff ? buff.getScriptObject().charges : 0;
}

export function isUnconscious(target) {
  return !!target.getBuff("ko");
}

function passOutPlayer(target, duration, defer) {
  const wakeUp = () => {
    game.asyncAdvanceTime(duration, () => {
      const ko = target.getBuff("ko");

      if (ko)
        ko.remove();
    });
  };

  target.addBuff("ko");
  target.getBuff("ko").tasks.removeTask("trigger"); // KO will be manually removed later
  game.appendToConsole(i18n.t("messages.drunk-pass-out"));
  if (typeof defer == "function")
    defer(wakeUp);
  else
    wakeUp();
}

function passOutNpc(target) {
  target.addBuff("ko").getScriptObject().charges = NpcPassOutTicks;
}

export function drinkAlcohol(target, options = {}) {
  const strength = options.strength || 1;
  const wasDrunk = !!target.getBuff("drunk");
  let passedOut = false;

  for (let i = 0 ; i < strength ; ++i)
    target.addBuff("drunk");
  if (!wasDrunk && target === game.player)
    game.appendToConsole(i18n.t("messages.drunk"));
  const script = target.getBuff("drunk").getScriptObject();
  const maxCharge = script.hasTolerance ? 5 : 8;

  if (wasDrunk && script.charges >= maxCharge && !isUnconscious(target)) {
    const knockOut = duration => {
      passedOut = true;
      if (target === game.player)
        passOutPlayer(target, duration, options.defer);
      else
        passOutNpc(target);
    };

    randomCheck(target.statistics.poisonResistance, {
      failure:         knockOut.bind(null, 120),
      criticalFailure: knockOut.bind(null, 720)
    });
  }
  return { passedOut: passedOut };
}
