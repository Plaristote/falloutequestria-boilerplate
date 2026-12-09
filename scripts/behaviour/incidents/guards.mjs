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
  const groups = level.script?.guardGroups;
  let candidates = [];

  if (Array.isArray(scripted))
    candidates = scripted;
  else
    (Array.isArray(groups) ? groups : ["guards"]).forEach(path => collectCharacters(level.findGroup(path), candidates));
  return candidates.filter(guard => guard.isAlive());
}

export function guardsCanBeCalled() {
  return getGuards().some(guard => typeof guard.script?.receiveAlarmSignal === "function");
}

export function getCallableGuards() {
  return getGuards().filter(guard => typeof guard.script?.receiveAlarmSignal === "function" && !guard.unconscious);
}
