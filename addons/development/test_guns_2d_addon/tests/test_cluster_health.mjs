import assert from 'node:assert/strict';
import {legendaryImpact,prepareFeedback,confirmFeedback} from '../test_guns_bp/scripts/feature/paintingExecution.js';
import * as shieldRules from '../test_guns_bp/scripts/feature/utils/shieldRules.js';
import {readFileSync} from 'node:fs';
import {deployBarrier,intercept} from '../test_guns_bp/scripts/feature/baizhanBarrier.js';
import {getArmorHealthProfile} from '../test_guns_bp/scripts/data/armorHealth.js';
import {readGeneCombatAttributes} from '../test_guns_bp/scripts/feature/utils/geneCombatBuff.js';
import {MathUtils} from '../test_guns_bp/scripts/feature/utils/mathUtils.js';
import {getGunById} from '../test_guns_bp/scripts/data/guns.js';
const src=file=>readFileSync(new URL('../test_guns_bp/scripts/feature/'+file+'.js',import.meta.url),'utf8');
const noop=()=>{};
const env={legendaryImpact,prepareFeedback,confirmFeedback,system:{},isCombatDowned:()=>false,...shieldRules,MathUtils,readGeneCombatAttributes,getArmorHealthProfile,EquipmentSlot:{Head:'Head',Chest:'Chest',Legs:'Legs',Feet:'Feet',Offhand:'Offhand'},JETPACK_COMBAT:{armorPoints:0},isEntityValid:()=>true,isProtectedTeammate:()=>false,
 EpicGunPassives:{prepareHit:noop,applyHit:(x,f)=>f()},getEquipmentCombatBonuses:()=>({damageBonus:0,critBonus:0}),readDroneCombatBuff:()=>({damage:0,critRate:0}),Heavy:{armor:()=>1},intrinsicArmorPoints:()=>0,getInnateArmorPoints:()=>null,ArmorEngine:{getKnockbackResistance:()=>0},EntityDamageCause:{override:'override'}};
import * as pvp from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
import {isProtectedTeammate} from '../test_guns_bp/scripts/feature/utils/teamRules.js';
import {resolveBlockRaycastHit} from '../test_guns_bp/scripts/feature/utils/raycastUtils.js';
const gun=getGunById('test_gun:javelin');
const load=(file,name)=>Function(...Object.keys(env),src(file).replace(/^import .*$/gm,'').replace(/^export \{.*$/gm,'').replaceAll('export ','')+';return '+name)(...Object.values(env));
const system={currentTick:0,runTimeout(fn,t){jobs.push([this.currentTick+t,fn])}};
let jobs=[],pool=[],ammo=1,blocks=0,rays=0,split=false;
const dim={id:'minecraft:overworld',heightRange:{min:-64},spawnParticle(){},playSound(){},
 getEntities:({location,maxDistance})=>pool.filter(e=>MathUtils.distance(e.location,location)<=maxDistance),
 getEntitiesFromRay(a,d,o){rays++;return split&&d.y<-.99&&a.y>12&&a.y-12<o.maxDistance&&Math.abs(a.x)<.1&&Math.abs(a.z)<.1?[{entity:pool[0],distance:a.y-12}]:[]},
 getBlockFromRay(a,d,o){
  blocks++;
  if(o.maxDistance>33)throw Error('oversized query');
  if(d.y>=0||a.y+d.y*o.maxDistance>0)return;
  return {block:{location:{x:Math.floor(a.x),y:-1,z:Math.floor(a.z)}},face:'Up',faceLocation:{x:a.x-Math.floor(a.x),y:1,z:a.z-Math.floor(a.z)}};
 }};
function actor(id,typeId,tags=[],y=0){
 const set=new Set(tags),hp={currentValue:100};
 return {id,typeId,isValid:true,dimension:dim,location:{x:0,y,z:0},hp,
  getComponent:k=>k==='minecraft:health'?hp:undefined,
  hasComponent:k=>k==='minecraft:health',getTags:()=>[...set],hasTag:t=>set.has(t),addTag:t=>!!set.add(t),removeTag:t=>set.delete(t),
  matches:q=>q.families.includes('monster'),getHeadLocation:()=>({x:0,y:y+1.6,z:0}),
  getRotation:()=>({x:0,y:0}),getViewDirection:()=>({x:0,y:0,z:1}),
  applyDamage(n,o){assert.equal(o.damagingEntity.id,'p');hp.currentValue-=n;this.hits=(this.hits||0)+1;return true;}};
}
const player=actor('p','minecraft:player');
Object.assign(player,{camera:{clear:noop,setCamera:noop},playSound:noop,selectedSlotIndex:1,getHeadLocation:()=>({x:0,y:52,z:0})});
const held={gun,item:{typeId:gun.id,getLore:()=>pvp.pvpMatch(player)?['PVP_MATCH:demo']:[]}};
Object.assign(env,pvp,{isProtectedTeammate,system,DamageIndicator:{markCritical:noop},tracerStyle:()=>({}),drawTracerSegment:noop,
 Math:Object.assign(Object.create(Math),{random:()=>.9}),getHeldGun:()=>held,getCurrentAmmo:()=>ammo,setCurrentAmmo:(_,g,n)=>ammo=n,
 SkillManager:{isOverdriveActive:()=>false,javelinLocks:new Map()},ReloadManager:{isReloading:()=>false},
 ShootManager:{playerCooldowns:new Map(),setTriggerState:noop,deductDurability:noop},GunVisuals:{fire:noop},updateActionBar:noop});
env.EquipmentWear=load('equipmentWear','EquipmentWear');
env.DamageHandler=load('damageHandler','DamageHandler');
env.clipSegment=Function('resolveBlockRaycastHit','distance',src('utils/muzzleUtils').split('export function clipSegment')[1].split('\n}')[0].replace(/^/,'return function clipSegment')+'\n}')(resolveBlockRaycastHit,MathUtils.distance);
env.LegendaryGunSkills=load('legendaryGunSkills','LegendaryGunSkills');
const show=load('loiterShow','LoiterShow');
function run(){
 ammo=1;blocks=rays=0;env.ShootManager.playerCooldowns.clear();system.currentTick+=10;
 show.begin(player,gun);assert(show.active(player));assert(show.use(player));
 for(let i=0;i<165;i++){
  system.currentTick++;const due=jobs.filter(([t])=>t<=system.currentTick);
  jobs=jobs.filter(([t])=>t>system.currentTick);for(const [,fn]of due)fn();
 }
 assert(!jobs.length);assert(rays<=21);assert(blocks<45);
}
pool=[actor('z','apoc:infected_basic')];run();assert.equal(pool[0].hits,1);assert(pool[0].hp.currentValue>=68 && pool[0].hp.currentValue<70);
split=true;pool=[actor('air','apoc:infected_basic',[],11)];run();assert.equal(pool[0].hits,1);
const team=['pvp:participant','pvp:active','pvp:guns_ready','pvp:match:demo'];
for(const tag of [...team,'pvp:team:red'])player.addTag(tag);
split=false;
pool=[actor('blue','apoc:pvp_bot',[...team,'pvp:bot','pvp:team:blue']),actor('red','minecraft:player',[...team,'pvp:team:red']),actor('protected','minecraft:player',[...team,'pvp:team:blue','pvp:protected']),actor('blue2','minecraft:player',[...team,'pvp:team:blue'])];
run();assert.deepEqual(pool.map(e=>e.hits||0),[1,0,0,1]);assert.equal(pool[0].hp.currentValue,pool[3].hp.currentValue);
assert(pool[0].hp.currentValue<70);
assert.equal(getGunById('test_gun:m79').stats.damage,60);
assert.equal(getGunById('test_gun:m79').stats.heSplashDamage,62.5);
console.log('Cluster health after simulation',pool.map(e=>e.hp.currentValue));
