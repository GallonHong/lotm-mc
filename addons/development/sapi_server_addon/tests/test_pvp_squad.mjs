import * as deployment from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import * as rules from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,onPoint,inBounds} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {patrolPath,route} from '../sapi_server_bp/scripts/modules/pvp/botRoutes.js';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const code=read('../sapi_server_bp/scripts/modules/pvp/bots.js').replace(/^import .*$/gm,'').replace('export class Bots','class Bots');
const env={teamPoint:rules.teamPoint,C,onPoint,inBounds,route,patrolPath};
const {assignPosts,planPushes}=Function(...Object.keys(env),code+';return {assignPosts,planPushes};')(...Object.values(env));
const mock=location=>({location,isValid:()=>true,dimension:{id:C.dimension},hasTag:t=>t==='pvp:active'});
for(const p of C.points){
 const team='red',point={...p,owner:team};
 const bots=[0,1,2,3].map(index=>({e:mock(p),id:index,index,team,rest:0}));
 const squad={bots,waves:{}},attack={...p,owner:'blue'};
 bots.forEach((b,i)=>b.e.location={...p,x:p.x+9+i*4});
 const plan=(s,q,assigned,now)=>{
  s.m={points:[q]};
  for(const b of bots)b.objective=q;
  return planPushes(s,assigned,now);
 };
 const first=plan(squad,attack,new Map(),10);
 assert.equal(first.get(bots[0]),'wait');
 assert.equal(first.get(bots[3]),'push');
 assert(bots.every(b=>b.wave===squad.waves.red && [-1,0,1,2].includes(b.lane)));
 assert.equal(plan(squad,attack,new Map(),48).get(bots[0]),'wait');
 assert.deepEqual([...plan(squad,attack,new Map(),50).values()],Array(4).fill('push'));
 assert.equal(plan(squad,point,new Map(),52).size,0);
 bots[2].e.location=bots[1].e.location;
 const joined=plan(squad,attack,new Map([[3,null]]),54);
 assert.deepEqual([...joined.values()],['push','push','push']);
 bots.forEach(b=>b.e.location=p);
 for(const start of [C.red,C.blue,...C.points.filter(q=>q!==p)]){
  for(const lane of [-1,0,1,2]){
   const path=route(start,p,lane);assert(path.length>5);
   for(let i=1;i<path.length;i++)assert(Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y,path[i].z-path[i-1].z)<1.6);
  }
 }
 assignPosts(bots,point,new Map(),1);
 assert.equal(bots.filter(b=>!b.post).length,1);
 assert.equal(new Set(bots.slice(1).map(b=>b.post.index)).size,3);
 for(const b of bots.slice(1)){
  assert(!onPoint(b.post,p));b.e.location=b.post;
  b.focus=mock({...b.post,x:b.post.x+7});b.focusUntil=100;
 }
 assignPosts(bots,point,new Map(),2);
 assert.equal(bots.filter(b=>b.chase).length,1);
 point.contested=true;assignPosts(bots,point,new Map(),3);
 assert(bots.every(b=>!b.post&&!b.chase));assert.equal(bots.filter(b=>b.recall).length,3);
}
console.log('168 paths, anchor, three posts, chase limit and contested recall OK');
