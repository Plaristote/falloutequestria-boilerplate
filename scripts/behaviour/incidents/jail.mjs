export function getJail() {
  try {
    if (level.script?.jail)
      return level.script.jail;
    const group = level.findGroup("jail");

    return group?.getScriptObject ? group.getScriptObject() : null;
  } catch (err) {
    return null;
  }
}

export function canArrest() {
  return getJail() != null;
}
