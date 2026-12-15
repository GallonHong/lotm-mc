import assert from 'node:assert/strict';
import {PVP_CONFIG as C,advanceFronts,freshFronts,canEditArena,actorPoint,onPoint} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {ARENA_TILES} from '../sapi_server_bp/scripts/modules/pvp/arena.generated.js';
import {deploy,setDuty,mayDirect} from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
for(let bits=0;bits<32;bits++)assert.equal(canEditArena(...[1,2,4,8,16].map(i=>Boolean(i&bits))),bits===3);
assert.equal(ARENA_TILES.length,4);
assert.equal(ARENA_TILES.reduce((n,t)=>n+t.size.x*t.size.z,0),96*80);
for(const tile of ARENA_TILES){
 assert.equal(tile.location.y,280);assert.equal(tile.size.y,30);
}
const match=n=>{
 const m={remaining:C.durationSeconds,players:[],points:freshFronts(),stats:{},botStats:{},score:{red:0,blue:0}};
 for(let i=0;i<4;i++){
  if(i<n){m.players.push('p'+i);m.stats['p'+i]={team:'red'};}
  else m.botStats['b'+i]={team:'red'};
  m.botStats['op'+i]={team:'blue'};
 }
 deploy(m,'red');deploy(m,'blue');return m;
};
for(const n of [0,1,2,3,4]){
 const m=match(n);
 assert.equal(m.points.length,1);
 for(const id of [...m.players,...Object.keys(m.botStats)])assert.equal(actorPoint(m,id),m.points[0]);
}
const m=match(1);
m.points[0]={...C.points[1],seconds:90};
deploy(m,'red');
assert.equal(Object.values(m.botStats).filter(b=>b.team==='red'&&b.duty==='vertical').length,1);
assert(setDuty(m,'p0','b1','vertical'));
assert(!setDuty(m,'p0','b2','vertical'));
assert(!setDuty(m,'p0','op1','attack'));
assert(!setDuty(m,'p0','b1','rotate'));
assert(!mayDirect(match(2),'p0','b3'));
for(let i=0;i<20;i++){
 const run=match(2),seen=new Set();let swaps=0,previews=0;
 for(let t=0;t<600;t++){
  const pt=run.points[0];seen.add(pt.id);assert(!onPoint({...pt,y:pt.y+6},pt));
  assert(!pt.label.includes('基地'));
  const step=advanceFronts(run,[{red:1,blue:1}]);
  if(step.changes.some(x=>x.preview)){assert.equal(step.points[0].seconds,15);previews++;}
  if(step.changes.some(x=>x.rotate)){assert.equal(step.points[0].id,pt.upcoming.id);swaps++;}
  Object.assign(run,step);assert.equal(run.finished,t===599);
 }
 assert.equal(seen.size,6);assert.equal(swaps,6);assert.equal(previews,6);
}
console.log('Shared objectives, six rotations, mirrored pair scheduling and support duties passed.');

const emergency=match(1);
emergency.points[0]={...C.points[0],capturing:'blue',progress:75};
deploy(emergency,'red');
assert(!Object.values(emergency.botStats).some(b=>b.team==='red'&&b.duty==='vertical'));
assert(setDuty(emergency,'p0','b1','vertical'));
assert.equal(emergency.botStats.b1.duty,'vertical');
