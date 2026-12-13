export const paladinEquipment = { armor: "power-armor", saddle: "power-saddle", "use-1": "plasma-rifle" };
export const paladinItems     = { "energy-cell": 60, "health-potion": 2 };

export function paladinInventory() {
  return {
    "slots": {
      "armor":  { "hasItem": true, "itemType": "power-armor" },
      "saddle": { "hasItem": true, "slotType": "saddle", "itemType": "power-saddle" },
      "use-1":  { "hasItem": true, "slotType": "any", "itemType": "plasma-rifle", "ammo": 10, "quantity": 1, "useMode": "use" },
      "use-2":  { "hasItem": true, "slotType": "any", "itemType": "combat-knife", "quantity": 1, "useMode": "use" }
    },
    "items": [
      { "itemType": "energy-cell", "quantity": 60 },
      { "itemType": "health-potion", "quantity": 2 }
    ]
  };
}
