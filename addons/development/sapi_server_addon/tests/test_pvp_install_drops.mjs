import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ARENA_TILES} from '../sapi_server_bp/scripts/modules/pvp/arena.generated.js';
const src=readFileSync(new URL('../sapi_server_bp/scripts/modules/pvp.js',import.meta.url),'utf8');
import {PVP_CONFIG as C,inBounds} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
const helpers=src.slice(src.indexOf('async function clearTileDrops'),src.indexOf('function byId('));
const methods=src.slice(src.indexOf(' static async sweepCity('),src.indexOf(' static tick(online)'));
const tile=ARENA_TILES[0],low=tile.location,last=ARENA_TILES.at(-1);
const READY_KEY='test:ready',journal='pvp:district_install_v1',props=new Map(),messages=[];
let items=[],structures=0,pauses=0,visits=0,restored=0,vaults=0;
function drop(location){
 const item={location,remove(){assert(!this.removed);this.removed=true;}};
 items.push(item);return item;
}
const d={
 getEntities(q){
  if(q.tags){assert.deepEqual(q.tags,['pvp:decoration']);return [];}
  assert.equal(q.type,'minecraft:item');
  return items.filter(i=>!i.removed);
 },
 getBlock:()=>({typeId:'minecraft:chest',getComponent:()=>({container:{size:27,emptySlotsCount:27}})}),
 runCommand(command){
  const t=ARENA_TILES.find(t=>command.startsWith('structure load '+t.name+' '));
  assert(t,command);structures++;
  drop(t.location);
  if(t===last)drop(low); // Last placement also knocks something loose in an earlier slice.
  return {successCount:1};
 }
};
const env={C,ARENA_TILES,inBounds,READY_KEY,ready:()=>props.get(READY_KEY)===true,
 Utils:{isValid:e=>!e.invalid,isAdmin:()=>true},delay:async n=>{if(n===1)pauses++;},
 world:{getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v)},
 tell:(_,text)=>messages.push(text),LEGACY_ELEVATED_SIGNATURE:'legacy',TRIMMED_SIGNATURE:'trim',
 hasForeignMatch:()=>false,beginInstaller:()=>({finish(){restored++;}}),removeOwnArea(){},
 dimension:()=>d,vaultLocation:()=>low,vaultContainers(){}};
const {Arena,clearTileDrops}=Function(...Object.keys(env),helpers+';class Arena{'+methods+'};return {Arena,clearTileDrops};')(...Object.values(env));
Object.assign(Arena,{queue:new Set(),isParticipant:()=>false,ensureVaultLoaded:async()=>{vaults++;},
 loadedTile:async(t,cb)=>{visits++;await cb(d,t.location,t.size);}});
for(let i=0;i<65;i++)drop(low);
for(const axis of ['x','y','z']){
 drop({...low,[axis]:low[axis]+tile.size[axis]});drop({...low,[axis]:low[axis]-.1});
}
drop(low).invalid=true;
assert.equal(await clearTileDrops(d,tile),65);
assert.equal(items.filter(i=>i.removed).length,65);assert.equal(pauses,2);
items=[];
const admin={id:'admin'},outside=drop({...low,x:low.x-.01}),n=ARENA_TILES.length;
const clean=()=>assert.deepEqual(items.filter(i=>!i.removed),[outside]);
drop(low);await Arena.install(admin);
assert.equal(props.get(READY_KEY),true,messages.join(' '));
assert.equal(visitedPhase(),'DONE');assert.equal(structures,n);assert.equal(visits,2*n);
assert.equal(vaults,1);assert.equal(restored,1);clean();
function visitedPhase(){return JSON.parse(props.get(journal)).phase;}
const snapshot=new Map(props);
drop(last.location);await Arena.install(admin,true);clean();
assert.deepEqual(props,snapshot);assert.equal(structures,n);assert.equal(visits,3*n);
assert.equal(vaults,1);assert.equal(restored,2);
props.set(journal,JSON.stringify({...JSON.parse(props.get(journal)),phase:'FAILED',nextTile:n-1}));
props.set(READY_KEY,false);drop(low);
await Arena.install(admin,true);assert.equal(visits,3*n);assert.equal(visitedPhase(),'FAILED');
await Arena.install(admin);clean();assert.equal(structures,n+1);assert.equal(visitedPhase(),'DONE');
assert.equal(visits,4*n+1);assert.equal(restored,3);assert.equal(Arena.busy,false);
props.delete(journal);drop(low);await Arena.install(admin,true);clean();assert.equal(structures,n+1);
Arena.match={};const during=drop(low);await Arena.install(admin,true);assert(!during.removed);
assert.equal(restored,4);
console.log('PvP drop cleanup passed for boundaries, throttling, new install, cleanup only, resume and live match exclusion.');
