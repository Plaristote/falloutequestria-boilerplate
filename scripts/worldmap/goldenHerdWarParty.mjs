import {generateGear} from "../equipments/golden-herd.mjs";

export default function goldenHerdWarParty(count, zone = "encounter-zone-1") {
  const members = [];

  for (let i = 0 ; i < count ; ++i) {
    const inventory = { slots: { armor: { hasItem: true, itemType: "metal-armor" } }, items: [] };

    generateGear(inventory, 50);
    members.push({
      "sheet": `golden-herd/warrior#${(i % 5) + 1}`,
      "script": "golden-herd/scout.mjs",
      "inventory": inventory
    });
  }
  return {
    "name": "Golden Herd War Party",
    "zone": zone,
    "avoidRoll": 80,
    "members": members
  };
}
