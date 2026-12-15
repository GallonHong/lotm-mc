import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,inBounds,onPoint} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {route,patrolPath} from '../sapi_server_bp/scripts/modules/pvp/botRoutes.js';
import {detour} from '../sapi_server_bp/scripts/modules/pvp/botDetour.js';

const source=readFileSync(new URL('../sapi_server_bp/scripts/modules/pvp/bots.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace('export class Bots','class Bots');
const env={probeWall:()=>null,C,inBounds,onPoint,route,patrolPath,detour,visible:()=>false};
const {move,advanceSquad,directedGoal}=Function(...Object.keys(env),source+';return {move,advanceSquad,directedGoal};')(...Object.values(env));
const pos=(x,z,y=288)=>({x:6314.5+x,y,z:6374.5+z});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

// Mimic gravity between updates and check the whole 0.6 x 1.8 body. Wrong
// routes must fail even when native movement reports success with no motion.
function fixture(cell){
 let opened=false,reads=0;
 const dim={id:C.dimension,getBlock({x,y,z}){
  ++reads;
  const kind=cell(x-6314,y,z-6374)??(y<288?'stone':'air');
  if(kind==='unknown')throw Error('unloaded');
  return {typeId:'minecraft:'+kind,isAir:kind==='air',isLiquid:kind==='water',
   permutation:{getState:s=>s==='open_bit'?opened:s==='minecraft:vertical_half'?'bottom':false,withState:()=>true},
   setPermutation(){opened=true;}};
 }};
 const e={location:pos(0,0),dimension:dim,isValid:()=>true,hasTag:()=>false,setProperty(){},clearVelocity(){},
  tryTeleport(p,options){
   assert.equal(options.checkForBlocks,true);
   assert(inBounds(p,C.combat));
   assert(Math.hypot(p.x-this.location.x,p.z-this.location.z)<=(Math.abs(p.y-this.location.y)>.84?1.18:.751));
   assert(Math.abs(p.y-this.location.y)<=1.07);
   let floor=0,ladder=false;
   for(let x=Math.floor(p.x-.3);x<=Math.floor(p.x+.3);x++)for(let z=Math.floor(p.z-.3);z<=Math.floor(p.z+.3);z++)
    for(let y=Math.floor(p.y)-2;y<p.y+1.8;y++){
     const id=dim.getBlock({x,y,z}).typeId.slice(10);
     if(id==='ladder'){ladder=true;continue;}
     if(id==='air'||id==='oak_door'&&opened)continue;
     const top=y+(id==='stone_slab'?.5:id==='red_carpet'?.0625:1);
     if(top>p.y+.001)return false;
     floor=Math.max(floor,top);
    }
   if(!ladder&&!floor)return false;
   this.location={...p,y:ladder?p.y:floor};
   return true;
  }};
 return {e,index:0,lane:1,holdUntil:0,get opened(){return opened;},get reads(){return reads;}};
}
const room=(x,y,z)=>{
 if(y<288||y>290)return;
 if(x===2&&z===-3)return y<290?'oak_door':'stone';
 if(x===2||z===-4||z===4||x===-2)return 'stone';
 if(x===1&&z<0&&z>-3)return y===288?'bookshelf':'stone';
};
const target=pos(5,0);
for(const kind of ['support','follow','move','gather','rescue','defend']){
 const b=fixture(room);
 if(kind==='defend')b.post={...target,road:[target]};
 else if(kind!=='rescue')b.order={kind,direct:true,target};
 for(let i=0;i<180;i++){
  if(kind==='rescue')move(b,directedGoal(b,target,i*2));
  else advanceSquad(b,[],C.points[2],i*2,false,null);
  if(b.e.location.x>pos(2,0).x+1)break;
 }
 assert(b.opened&&b.e.location.x>pos(2,0).x+1,kind+' must exit via the door');
}
{
 const b=fixture((x,y,z)=>x===1&&y>=288&&y<291&&z!==8?'stone':undefined);
 let retries=0;
 for(let i=0;i<300&&gap(b.e.location,target)>.2;i++){
  move(b,target);retries=Math.max(retries,b.retries);
 }
 assert(retries>=2&&gap(b.e.location,target)<.2,'widen after a failed short search');
}
{
 const b=fixture((x,y,z)=>x===1&&y>=288?'stone':undefined);
 b.e.tryTeleport=()=>true;
 for(let i=0;i<90;i++){
  const before=b.reads;
  move(b,target);
  assert(b.reads-before<300,'bounded per-update terrain probes');
 }
 assert(b.retries>=2);
 assert.deepEqual(b.e.location,pos(0,0));
}
{
 const b=fixture((x,y)=>y===288?(x===1?'stone_slab':x===2?'red_carpet':undefined):undefined);
 const goal={...pos(3,0),road:[pos(1,0,289),pos(2,0),pos(3,0)]};
 for(let i=0;i<40&&gap(b.e.location,goal)>.2;i++)move(b,goal);
 assert(gap(b.e.location,goal)<.2,'gravity must not pin a bot to a half slab');
}
{
 const b=fixture((x,y,z)=>{
  if(x===0&&z===0&&y>=288&&y<292)return 'ladder';
  if(x===1&&y>=288&&y<292)return 'stone';
 });
 const goal={...pos(1,0,292),road:[288,289,290,291,292].map(y=>({...pos(0,0,y),climb:true})).concat(pos(1,0,292))};
 for(let i=0;i<30&&gap(b.e.location,goal)>.2;i++)move(b,goal);
 assert(gap(b.e.location,goal)<.2,'step off the ladder onto solid ground');
}
{
 const b=fixture((x,y,z)=>x===1?'unknown':undefined);
 const search=detour(b.e.dimension,b.e.location,[target],0,target);
 let step;
 do{step=search.next();}while(!step.done);
 assert.equal(step.value,null,'never route through unloaded cells');
}
console.log('PvP bot recovery: orders, rescue, posts, door, expanded search, no-op, slabs, carpet, ladder and unloaded terrain passed');
