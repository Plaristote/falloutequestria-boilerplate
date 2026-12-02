const spritePreviewName = "sprite-preview";

export function updateEquipmentBonus(user, slotName, on, modify) {
  if (user.objectName == spritePreviewName)
    return;
  const flag = `equipmentBonus-${slotName}`;
  const applied = user.getVariable(flag, 0) == 1;

  if (on && !applied) {
    modify(user, 1);
    user.setVariable(flag, 1);
  }
  else if (!on && applied) {
    modify(user, -1);
    user.setVariable(flag, 0);
  }
}
