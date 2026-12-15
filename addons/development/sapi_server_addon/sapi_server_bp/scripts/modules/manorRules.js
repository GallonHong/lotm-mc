import {materialInfo} from "../data/industry.js";
import {rewardNames} from "./rewardNames.js";

export const DAY=86400000;
export const OVER="minecraft:overworld";
export const upgrades=[
 null,
 {price:5000,parts:{mechanical:8,plastic:8,nylon:4,tape:4}},
 {price:15000,parts:{circuit:5,coating:4}},
 {price:40000,parts:{tech_data:4,mech_chip:3}},
 {price:80000,parts:{nano:3,superalloy:3}},
 {price:150000,parts:{dark_crystal:3,superalloy:4}}
];
export const policies=[[1,2000],[7,10000],[30,35000]];
export const policyPrice=(site,index)=>policies[index][1]*(site.estate ? 0.8 : 1);
export const strength=(site,level)=>Math.round([0,100,130,160,200,250,300][level]*(site.estate?1.3:1));
export const capacity=(site,level)=>site.city?8:level+(site.estate?2:0);
export const dayStamp=now=>Math.floor((now+28800000)/DAY);
export const keyOf=p=>[p.x,p.y,p.z].map(Math.floor).join(",");
export const inside=(site,p)=>site.boxes.some(([x,y,z,X,Y,Z])=>p.x>=x&&p.x<X+1&&p.y>=y&&p.y<Y+1&&p.z>=z&&p.z<Z+1);
export const blockAt=key=>{const [x,y,z]=key.split(",").map(Number);return {x,y,z};};
export const containers=new Set(["minecraft:chest","minecraft:trapped_chest","minecraft:barrel"]);
// Ordinary construction is the default inside a raid. Never reconstruct block
// entities, machinery, fluids or plants from a permutation alone.
const protectedIds=new Set([
 "air","cave_air","void_air","bedrock","barrier","invisible_bedrock","allow","deny","border_block",
 "structure_block","structure_void","jigsaw","light_block","portal","nether_portal","end_portal",
 "end_portal_frame","end_gateway","reinforced_deepslate","mob_spawner","spawner","trial_spawner","vault",
 "water","flowing_water","lava","flowing_lava","bubble_column","fire","soul_fire","powder_snow",
 "tnt","primed_tnt","pistonarmcollision","stickypistonarmcollision","movingblock","moving_block",
 "hopper","dispenser","dropper","brewing_stand","smoker","lit_smoker","lectern","crafter",
 "chiseled_bookshelf","decorated_pot","flower_pot","beacon","conduit","jukebox","noteblock",
 "note_block","enchanting_table","ender_chest","bee_nest","beehive","lodestone","spore_blossom",
 "sculk_catalyst","sculk_shrieker","suspicious_gravel","suspicious_sand","brushable_block",
 "creaking_heart","end_gateway_block","chalkboard","camera","lodestone_block","item_frame",
 "respawn_anchor","dragon_egg","tripwire","trip_wire","tripwire_hook","lever","observer","target",
 "redstone_wire","daylight_detector","daylight_detector_inverted","redstone_lamp","lit_redstone_lamp",
 "scaffolding","ladder","bell","grindstone","comparator","repeater","bamboo","cactus","reeds",
 "kelp","seagrass","wheat","potatoes","carrots","beetroot","vine","pointed_dripstone",
 "waterlily","double_plant","tallgrass","short_grass","tall_grass","grass_path","farmland",
 "nether_wart","snow_layer","frog_spawn","frogspawn","turtle_egg","chorus_plant","chorus_flower"
]);
const specialSuffix=/(^|_)(?:command_block|piston|piston_arm_collision|shulker_box|furnace|campfire|cauldron|skull|head|bed|banner|sign|frame|shelf|rail|torch|button|pressure_plate|repeater|comparator|sculk_sensor|light_block_[0-9]+|sapling|crop|stem|vines|flower|bush|fern|candle|cake|leaves|leaves2|anvil|carpet|lantern|coral_fan)$/;
const hpByType=new Map();
function classify(type){
 if(containers.has(type))return 300;
 // Only non-interactive add-on construction pieces are round-trippable here.
 if(!type.startsWith("minecraft:"))return /^vol_arcade:(?:[a-z_]+_neon_(?:block|rod)|step)$/.test(type)?150:0;
 const id=type.slice(10);
 if(protectedIds.has(id)||specialSuffix.test(id)||id.startsWith("potted_"))return 0;
 if(/(^|_)(glass|glass_pane)$/.test(id))return 50;
 if(id==="iron_block"||id==="iron_door"||id==="iron_trapdoor"||id==="iron_bars")return 700;
 if(id==="obsidian"||id==="crying_obsidian")return 900;
 if(/(^|_)(concrete|copper_door|copper_trapdoor)$/.test(id))return 500;
 if(/(^|_)(planks|log2?|wood|fence|fence_gate|door|trapdoor|wool|wooden_slab)$/.test(id))return 150;
 if(/^(?:pale_oak|dark_oak|oak|birch|spruce|jungle|acacia|mangrove|cherry|bamboo|crimson|warped)_(?:stairs|slab|hyphae)$/.test(id))return 150;
 if(/(^|_)(?:stonebrick|bricks|brick_block|quartz_block|terracotta|hardened_clay)$/.test(id))return 400;
 return 300;
}
export function baseHp(type){
 if(!hpByType.has(type))hpByType.set(type,classify(type));
 return hpByType.get(type);
}
export function hitPower(tool){
 const m=/^minecraft:(wooden|stone|golden|iron|diamond|netherite)_(?:pickaxe|axe)$/.exec(tool||"");
 return m?({wooden:8,stone:12,golden:12,iron:20,diamond:30,netherite:40})[m[1]]:0;
}
// Unknown, locked, quest, named and nested items are never inferred to be common.
export function eligibleItem(item){
 if(!item||item.keepOnDeath||(item.lockMode&&item.lockMode!=="none")||item.nameTag||
    item.getDynamicPropertyIds?.().length||item.getLore?.().length)return false;
 const id=item.typeId;
 if(/blueprint|bundle|container|shulker|ticket|spawner|_key|deployer|quest|compass|drone_fire_control/.test(id))return false;
 const grade=materialInfo[id]?.rarity;
 if(grade)return ["common","uncommon","rare"].includes(grade);
 if(id.startsWith("minecraft:")){
  return /^(?:(?:[a-z_]+_)?(?:log|planks|wool|stone|ore|ingot)|log2|cobblestone|gravel|dirt|clay_ball|sand|stick|coal|charcoal|raw_iron|raw_gold|raw_copper|iron_nugget|gold_nugget|leather|string|paper|bone|rotten_flesh|bread|apple|potato|carrot|wheat|glass|glass_bottle|diamond|emerald|redstone|lapis_lazuli|quartz|flint|feather|cooked_beef|cooked_chicken|cooked_porkchop)$/.test(id.slice(10));
 }
 const tier=rewardNames[id]?.[1];
 return /^(test_gun|ab_ve|ab_dr|survival_vehicle):/.test(id)&&Number.isInteger(tier)&&tier>=0&&tier<3;
}
export function lootRows(inv,rng=Math.random){
 const types=new Map(),chosen=[];
 for(let i=0;i<inv.size;i++){
  const item=inv.getItem(i);
  if(!eligibleItem(item))continue;
  const prev=types.get(item.typeId);
  if(!prev||item.amount>prev.item.amount)types.set(item.typeId,{i,item});
 }
 const pool=[...types.values()],limit=1+Math.floor(rng()*3);
 while(pool.length&&chosen.length<limit){
  const [row]=pool.splice(Math.floor(rng()*pool.length),1);
  const count=row.item.amount;
  if(count<7 && rng()>=.1)continue;
  row.n=Math.max(1,Math.floor(count*(.05+.10*rng())));
  chosen.push(row);
 }
 return chosen;
}
export function priceText(level){
 const spec=upgrades[level];
 return spec?spec.price.toLocaleString()+" 金币\n"+Object.entries(spec.parts).map(([k,n])=>materialInfo["test_gun:part_"+k].name+" ×"+n).join("　"):"已达到最高等级";
}
