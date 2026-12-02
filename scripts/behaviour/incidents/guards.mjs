function collectCharacters(group, into = []) {
  if (group) {
    group.objects.forEach(object => {
      if (object.type === "Character")
        into.push(object);
    });
    group.groups.forEach(subgroup => collectCharacters(subgroup, into));
  }
  return into;
}

export function getGuards() {
  const scripted = level.script?.guards;
  let candidates = [];

  if (Array.isArray(scripted))
    candidates = scripted;
  else
    candidates = collectCharacters(level.findGroup("guards"));
  return candidates.filter(guard => guard.isAlive());
}

export function guardsCanBeCalled() {
  return getGuards().some(guard => typeof guard.script?.receiveAlarmSignal === "function");
}

export function getCallableGuards() {
  return getGuards().filter(guard => typeof guard.script?.receiveAlarmSignal === "function" && !guard.unconscious);
}
