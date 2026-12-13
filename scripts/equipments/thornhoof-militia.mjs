export default function militiaInventory() {
  return {
    "slots": {
      "armor": { "hasItem": true, "itemType": "metal-armor" },
      "use-1": { "hasItem": true, "slotType": "any", "itemType": "assault-rifle", "ammo": 10, "quantity": 1, "useMode": "use" },
      "use-2": { "hasItem": true, "slotType": "any", "itemType": "combat-knife", "quantity": 1, "useMode": "use" }
    },
    "items": [
      { "itemType": "5.56-ammo", "quantity": 40 },
      { "itemType": "health-potion", "quantity": 1 }
    ]
  };
}
