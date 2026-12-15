import { ItemStack } from "@minecraft/server";
import { CONFIG } from "./config.js";
import { ZoneRegistry } from "./zones.js";
import { isPvpArea, isPvpExcluded } from "./pvpIsolation.js";
import { isWeeklyArea } from "./weeklyIsolation.js";
import { MOB_ARMOR_PREFIX, MOB_ARMOR_SOURCE_PREFIX } from "./mobArmor.js";

export const PATROL = "apoc:imperial_patrol";
const gunItems = {rifle:"ak47", smg:"bizon", shotgun:"shotgun", marksman:"ak47"};
// Each pair is [overworld, extraction city]. Armor uses the shared Test Guns scale (0..40).
const rifle = {name:"帝国步枪兵", gun:"rifle", hp:[55,65], armor:[14,23]};
const assault = {name:"帝国突击兵", gun:"smg", hp:[50,60], armor:[10,19]};
const guard = {name:"帝国卫兵", gun:"shotgun", hp:[65,75], armor:[18,27]};
const heavy = {name:"帝国重装兵", gun:"rifle", hp:[85,105], armor:[24,34]};
const captains = [
 {name:"帝国突击队长·剃刀", gun:"smg", armor:[25,35], skin:9},
 {name:"帝国驻防队长·瓦格纳", gun:"rifle", armor:[30,40], skin:10},
 {name:"帝国近卫队长·维德拉", gun:"shotgun", armor:[28,38], skin:11},
 {name:"帝国侦察队长·韦德", gun:"marksman", armor:[23,33], skin:12}
];

function equipPatrolGun(entity, gun) {
 entity.runCommand('loot replace entity @s slot.weapon.mainhand 0 loot "imperial/'+gunItems[gun]+'"');
 entity.addTag("apoc_patrol_npc_gun");
}

export function restorePatrolGun({entity}) {
 if (entity.typeId !== PATROL || entity.hasTag("apoc_patrol_npc_gun")) return;
 const gun = entity.getDynamicProperty("apoc:patrol_gun");
 if (!gunItems[gun]) return;
 equipPatrolGun(entity,gun);
}

function equip(entity, role, city, captain, natural) {
 const tier = city ? 1 : 0;
 entity.addTag("apoc_patrol_ready");
 entity.addTag("apoc_hostile");
 if (!entity.hasTag("daily_event_entity")) entity.addTag("apoc_zone_"+(city?"extraction":"outlaw"));
 if (natural) entity.addTag("apoc_director");
 if (city) entity.addTag("apoc_extraction_hostile");
 if (!entity.hasTag("daily_dungeon_enemy")) {
  entity.addTag(MOB_ARMOR_PREFIX+role.armor[tier]);
  entity.addTag(MOB_ARMOR_SOURCE_PREFIX+(city?"city":"outlaw"));
 }
 entity.nameTag=role.name;
 entity.setProperty("apoc:skin",role.skin ?? Math.floor(Math.random()*9));
 entity.triggerEvent(captain?"apoc:leader":"apoc:escort");
 const normalHP=captain ? [240,320][tier] : role.hp[tier];
 const hp=entity.hasTag("daily_valley_patrol") ? Math.round(normalHP*(captain ? .7 : .5)) : normalHP;
 entity.triggerEvent("apoc:hp_"+hp);
 entity.triggerEvent("apoc:"+role.gun);
 equipPatrolGun(entity,role.gun);
 entity.setDynamicProperty("apoc:patrol_gun",role.gun);
 if (captain) entity.addTag("apoc_patrol_captain");
}

// The convoy is transactional. Never let a guard create a second squad.
export function equipConvoyGuard(e,index){
 const role=index===0 ? captains[Math.floor(Math.random()*captains.length)] :
  [null,rifle,assault,guard,rifle,heavy,heavy][index];
 equip(e,role,false,index===0,true);
 e.addTag("apoc_no_rewards");
 e.triggerEvent(index===0?"apoc:convoy_officer":"apoc:convoy_guard");
}

export function assemblePatrol(leader, standingSpot, maxMembers = 6) {
 if (leader.hasTag("apoc_patrol_ready")) return;
 if (leader.hasTag("daily_event_entity")) {
  const captain=leader.hasTag("daily_imperial_captain");
  const roles=captain ? captains : [rifle,assault,guard,heavy];
  leader.addTag("apoc_no_rewards");
  equip(leader,roles[Math.floor(Math.random()*roles.length)],false,captain,false);
  return;
 }
 const dim=leader.dimension, center=leader.location, city=dim.id===CONFIG.extractionDimension;
 const natural=leader.hasTag("apoc_director");
 const allowed=p=> !isPvpArea(dim.id,p) && !isWeeklyArea(dim.id,p) &&
  (!natural || (dim.id === CONFIG.overworld && ZoneRegistry.resolve(dim.id,p).type === "outlaw"));
 if (!allowed(center)) {leader.remove();return;}
 const roles=[rifle,rifle,assault,guard];
 roles.length = Math.min(roles.length, maxMembers - 1);
 if (maxMembers >= 6 && !leader.hasTag("apoc_patrol_limit5") && Math.random()<(city?0.5:0.2)) roles.push(heavy);
 const slots=[];
 for (const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,-2],[2,-2],[-2,2],[3,0],[0,3]]) {
  const x=Math.floor(center.x)+dx, z=Math.floor(center.z)+dz;
  for (const dy of [0,1,-1]) {
   const y=Math.floor(center.y)-1+dy;
   const spot=standingSpot(dim,x,y,z,dim.getBlock({x,y,z}),natural && !city);
   if (spot && allowed(spot)) {slots.push(spot);break;}
  }
  if (slots.length===roles.length) break;
 }
 if (slots.length < Math.min(4, roles.length)) {leader.remove();return;}
 const members=[leader];
 try {
  equip(leader,captains[Math.floor(Math.random()*captains.length)],city,true,natural);
  for (let i=0;i<slots.length;i++) {
   const member=dim.spawnEntity(PATROL,slots[i]);
   members.push(member);
   equip(member,roles[i],city,false,natural);
  }
 } catch (error) {
  for (const member of members) if (member.isValid) member.remove();
  throw error;
 }
}

export function dropPatrolLoot(dead,killer) {
 if (killer?.typeId!=="minecraft:player" || isPvpExcluded(killer) || dead.hasTag("apoc_no_rewards") || dead.hasTag("daily_event_entity")) return;
 const city=dead.hasTag("apoc_zone_extraction"), officer=dead.hasTag("apoc_patrol_captain");
 const gun=dead.getDynamicProperty("apoc:patrol_gun");
 const ammo=gun==="shotgun"?"ammo_shotgun":gun==="smg"?"ammo_45acp":"ammo_rifle";
 const drop=(item,count)=>dead.dimension.spawnItem(new ItemStack("test_gun:"+item,count),dead.location);
 if (officer || Math.random()<0.45) drop(ammo,officer?(city?16:10):2+Math.floor(Math.random()*3));
 if (!officer) {
  // The patrol shotgun model is an M870 (rare). Its common loot counterpart is the M1897.
  const weapon = {rifle:"ak47", smg:"bizon", shotgun:"m1897"}[gun];
  if (weapon && Math.random() < 0.08) {
   const stack = new ItemStack("test_gun:"+weapon, 1);
   const durability = stack.getComponent("minecraft:durability");
   const percent = 10 + Math.floor(Math.random() * 11);
   durability.damage = durability.maxDurability - Math.max(1, Math.round(durability.maxDurability * percent / 100));
   dead.dimension.spawnItem(stack, dead.location);
  }
  return;
 }
 const parts=["part_stock","part_barrel","part_receiver"];
 drop(parts[Math.floor(Math.random()*parts.length)],1);
 if (Math.random()<(city?0.45:0.2)) drop(Math.random()<0.5?"part_ceramic_plate":"part_kevlar_sheet",1);
}
