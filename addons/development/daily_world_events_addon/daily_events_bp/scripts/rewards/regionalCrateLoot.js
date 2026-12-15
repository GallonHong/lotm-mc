const regionalRewards = {
 "离岛": ["test_gun:part_fabric_rag", "armor"],
 "私人营地": ["test_gun:part_receiver", "weapon"],
 "茅斯沼泽": ["test_gun:part_fabric_rag", "armor"],
 "秋日森林": ["test_gun:part_stock", "weapon"],
 "沙石堡": ["test_gun:part_heavy_barrel", "weapon"],
 "茅斯沼泽深腹": ["test_gun:part_kevlar_sheet", "armor"],
 "密斯卡大学": ["test_gun:part_tech_data", "drone"],
 "远星城": ["test_gun:part_military_fcu", "weapon"],
 "多贝雪山": ["test_gun:part_tungsten_bolt", "weapon"],
 "白树高地": ["test_gun:part_ceramic_plate", "armor"]
};

// The southwest mainland lies south of the marsh and west of Farstar.
// resolveSite still requires the precise zone check (including university and safe areas).
export function inCharlesTown({x,z}) {
 return x>=960 && x<2757 && z>=3320 && z<4864;
}
const CHARLES_TOWN_SITE = {
 name: "夏尔镇", x: 2470, z: 4346, material: "test_gun:part_military_fcu", specialty: "weapon"
};

const severeLandmarks = [
 { name: "圣托帕尼", x: 306, z: 3775, material: "test_gun:part_plasma_core", specialty: "armor" },
 { name: "夏尔镇码头", x: 1196, z: 3705, material: "test_gun:part_mech_chip", specialty: "drone" }
];

export function resolveSite(zone, location) {
 if (zone.type === "severe") {
  for (const landmark of severeLandmarks) {
   const distance = Math.hypot(location.x - landmark.x, location.z - landmark.z);
   if (distance <= 128) return { ...landmark, insured: inCharlesTown(location) || distance >= 32 };
  }
  if (inCharlesTown(location)) return { ...CHARLES_TOWN_SITE, insured: true };
  return { name: "", material: "test_gun:part_military_fcu" };
 }
 const [material, specialty] = regionalRewards[zone.name] || ["test_gun:part_receiver"];
 return { name: zone.name, material, specialty, commonMaterial: zone.type === "law" ? material : undefined };
}

const drones = [
 "ab_dr:blueprint_guardian_angel", "ab_dr:blueprint_destroyer", "ab_dr:blueprint_reaper"
];
const armor = [
 "apoc_island:diving_helmet", "apoc_island:diving_chestplate",
 "apoc_island:diving_leggings", "apoc_island:diving_boots"
];

export function rareReward(tier, site) {
 const insured = tier === "insured";
 const weapons = insured ? ["test_gun:mp5k_relay", "test_gun:ump45"] : ["test_gun:blueprint_mp5k_relay"];
 const categories = { weapon: weapons, armor: insured ? armor : ["apoc_island:diving_suit_blueprint"], drone: drones };
 const specialty = site?.specialty;
 const pool = specialty && Math.random() < 0.6
  ? categories[specialty]
  : Object.values(categories)[Math.floor(Math.random() * 3)];
 return { id: pool[Math.floor(Math.random() * pool.length)], amount: 1 };
}
