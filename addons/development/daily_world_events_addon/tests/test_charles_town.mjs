import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../daily_events_bp/scripts/rewards/'+n+'.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
const crates=[],guards=[],messages=[];
let safe=false,fail=false;
const dim={id:'minecraft:overworld',getEntities:o=>o.tags.includes('daily_random_crate')?crates:[],
 getTopmostBlock:()=>({typeId:'minecraft:stone',location:{y:22}}),
 getBlock:()=>({typeId:'minecraft:air'}),
 spawnEntity(typeId,location){
  const arr=typeId.startsWith('daily:')?crates:guards;
  if(fail&&arr===guards)throw Error('blocked');
  const tags=new Set(),obj={typeId,location,addTag(t){tags.add(t);return true;},hasTag:t=>tags.has(t),triggerEvent(){},remove(){arr.splice(arr.indexOf(obj),1);}};
  arr.push(obj);return obj;
 }};
const player={id:'a',dimension:dim,location:{x:2470,y:23,z:4346},sendMessage:m=>messages.push(m)};
const world={getDimension:()=>dim,getAllPlayers:()=>[player]};
const {manager,resolveSite,hashChunk}=new Function('world','IntegrationBridge',
 'const CONFIG={entityCrateScanRadiusChunks:2,entityCrateMaxLoaded:64,entityCrateSpawnsPerScan:4,entityCrateMinSpawnDistance:12,entityCrateCooldownLimit:600}, ENTITY_LOOT_CRATE_POOLS={advanced:{entries:[],label:"advanced"},common:{label:"common"}}, isPvpArea=()=>false,isPvpExcluded=()=>false,dungeonCrateOnly=()=>false;'+
 read('regionalCrateLoot')+read('EntityLootCrateManager')+';return {manager:EntityLootCrateManager,resolveSite,hashChunk}')(world,{resolveZone:()=>({type:safe?'safe':'severe'})});
const insured=()=>crates.filter(c=>manager.tier(c)==='insured');
let previous=0,kept=0;
for(let x=-256;x<256;x++)for(let z=-256;z<256;z++){
 const was=hashChunk(x,z,0x1a54e)%28===0 && hashChunk(x,z,0x46b1d)%100<85;
 const now=manager.selectedTier(x,z,'severe',{insured:true})==='insured';
 if(was)previous++;
 if(now){assert(was);kept++;}
}
assert(kept/previous>.31 && kept/previous<.35);
console.log('Insured crate candidate sample',previous,kept);
const severe={type:'severe'};
const island=resolveSite(severe,{x:340,z:3775});
assert.equal(island.name,'圣托帕尼');
const points=[];
for(let x=11;x<=27;x++)for(let z=227;z<=243;z++){
 const pos=manager.findSurface(dim,x,z);
 const site=resolveSite(severe,pos);
 if(manager.selectedTier(x,z,'severe',site)==='insured')points.push(pos);
}
assert.equal(points.length,2);
assert(Math.hypot(points[0].x-points[1].x,points[0].z-points[1].z)>160);
console.log('Island insured sites on flat terrain',points);
assert(!resolveSite(severe,{x:306,z:3775}).insured);
assert(!resolveSite(severe,{x:3040,z:4240}).insured);
assert(!resolveSite({type:'outlaw',name:'密斯卡大学'},{x:2705,z:3688}).insured);
for(const [x,z] of [[2470,4346],[2024,4160],[1196,3705],[1680,4080],[2050,4660],[2630,3970]]){
 const site=resolveSite(severe,{x,z});
 assert.equal(site.name,x===1196?'夏尔镇码头':'夏尔镇');assert(site.insured);
 let first,count=0;
 for(let i=(x>>4)-6;i<=(x>>4)+6;i++)for(let j=(z>>4)-6;j<=(z>>4)+6;j++){
  const tier=manager.selectedTier(i,j,'severe',site);
  assert.equal(tier,manager.selectedTier(i,j,'severe',island));
  if(tier==='insured'){count++;first??={x:i*16+8,y:23,z:j*16+8};}
 }
 assert(count>0);
 player.location={...first,x:first.x+23};
 crates.length=guards.length=0;
 safe=true;manager.scanAndSpawn();assert.equal(crates.length,0);safe=false;
 fail=true;manager.scanAndSpawn();assert.equal(insured().length,0);fail=false;crates.length=0;
 manager.cooldowns.set('site:charles_town:WN',Date.now()+7200000);
 for(let n=0;n<4;n++)manager.scanAndSpawn();
 assert(insured().length>0);assert.equal(guards.length,insured().length);
 const c=insured()[0],key=p=>Math.floor(p.x/16)+':'+Math.floor(p.z/16);
 manager.cooldowns.set(key(c.location),Date.now()+7200000);c.remove();
 manager.scanAndSpawn();assert(!insured().some(o=>key(o.location)===key(c.location)));
 manager.cooldowns.clear();
}
assert.equal(messages.length,1);
console.log('Town, dock, plant and outskirts passed island parity, guard rollback, cooldown and hint tests.');
