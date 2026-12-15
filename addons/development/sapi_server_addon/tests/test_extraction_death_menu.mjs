import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as access from '../sapi_server_bp/scripts/modules/match_access.js';

const read=name=>readFileSync(new URL('../sapi_server_bp/scripts/'+name,import.meta.url),'utf8');
const callbacks=[],messages=[],audits=[],delayed=[],menus=[],cleared=[],combat=[];
const world={afterEvents:{entityDie:{subscribe:fn=>callbacks.push(fn)}}};
const system={currentTick:100,runTimeout:fn=>delayed.push(fn)};
const env={world,system,...access,Utils:{isValid:()=>true},AuditManager:{log:(...args)=>audits.push(args)}};
const source=read('modules/teleport.js').replace(/^import .*$/gm,'').replaceAll('export ','');
const Teleport=Function(...Object.keys(env),source+';return TeleportManager;')(...Object.values(env));
Teleport.registerEvents();
const main=read('main.js');
const menuEnv={...env,PvPManager:{isParticipant:p=>p.hasTag('pvp:participant')},
 CombatManager:{onPlayerDeath:p=>combat.push(p.id)},Integration:{pendingExtractionRequests:new Map()},
 ServerMenuManager:{openMainMenu:p=>menus.push(p.id),clearPendingMenu:id=>cleared.push(id)}};
const request=Function(...Object.keys(menuEnv),
 main.slice(main.indexOf('const compassMenuTicks'),main.indexOf('// 自定义物品组件'))+
 main.slice(main.indexOf('const playerDie ='),main.indexOf('const playerLeave ='))+
 main.slice(main.indexOf('function requestCompassMenu('),main.indexOf('// 1. 空中单点'))+
 ';return requestCompassMenu;')(...Object.values(menuEnv));
const die=p=>callbacks.forEach(fn=>fn({deadEntity:p,damageSource:{cause:'entityAttack'}}));
const flush=()=>{while(delayed.length)delayed.shift()();system.currentTick+=10;};
const city='apoc_extract:city',overworld='minecraft:overworld';
function makePlayer(id,dimension,tags=[]){
 const state=new Map();
 return {id,typeId:'minecraft:player',dimension:{id:dimension},location:{x:22,y:65,z:33},
  tags:new Set(tags),hasTag(t){return this.tags.has(t);},sendMessage:m=>messages.push(m),
  getDynamicProperty:k=>state.get(k),setDynamicProperty:(k,v)=>state.set(k,v)};
}
const p=makePlayer('tester',overworld);
die(p);
const previous=Teleport.getDeathLocation(p);
assert.equal(previous.dimension,overworld);
assert.equal(Teleport.pendingDeaths.get(p.id).cause,'entityAttack');
Teleport.handlePlayerSpawn(p);
assert.equal(audits.length,1);
assert.equal(Teleport.pendingDeaths.size,0);
// First native death, pull back, then the final timeout after Extraction has
// removed its active tag. Both deaths still belong to the city dimension.
p.dimension.id=city;
p.tags.add('apoc_extraction_active');
die(p);
assert.deepEqual(messages,[],'recording a city death must not emit a compass denial');
assert(!Teleport.pendingDeaths.has(p.id));
p.dimension.id=overworld;
Teleport.handlePlayerSpawn(p);
p.dimension.id=city;
p.tags.clear();p.tags.add('apoc:true_death');
request(p);
menuEnv.Integration.pendingExtractionRequests.set(p.id,123);
die(p);
p.tags.clear();p.dimension.id=overworld;
Teleport.handlePlayerSpawn(p);
flush();assert.deepEqual(menus,[]);
assert(!menuEnv.Integration.pendingExtractionRequests.has(p.id));
assert.deepEqual(Teleport.getDeathLocation(p),previous);
assert.equal(audits.length,1);
assert.deepEqual(messages,[]);
assert.equal(combat.length,3);
assert.equal(cleared.length,2);
// A real click and a deliberate restricted service request still work as before.
p.dimension.id=city;
request(p);flush();assert.deepEqual(menus,[p.id]);
assert.equal(Teleport.returnToDeath(p),false);
assert.equal(messages.length,1);assert.match(messages[0],/摸金都市内禁止使用指南针/);
for(const tag of ['apoc_extraction_active','extract:admission','pvp:participant','weekly:participant']){
 const locked=makePlayer(tag,overworld,[tag]);die(locked);
 assert(!Teleport.pendingDeaths.has(locked.id));
 assert.equal(Teleport.getDeathLocation(locked),null);
}
assert.equal(messages.length,1);
assert(!combat.includes('pvp:participant'));
p.dimension.id=overworld;p.location.x=101;
die(p);Teleport.handlePlayerSpawn(p);
assert.equal(Teleport.getDeathLocation(p).x,101);
assert.equal(audits.length,2);
console.log('City death: passive callbacks silent, queued menus cancelled, real actions and ordinary death return preserved.');
