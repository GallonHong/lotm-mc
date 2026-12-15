import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,inBounds,onPoint} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
const read=name=>readFileSync(new URL('../sapi_server_bp/scripts/modules/'+name+'.js',import.meta.url),'utf8');
const src=read('pvp'), bots=read('pvp/bots');
const credits=[];
const pay=Function('C','EconomyManager','tell',src.slice(src.indexOf('function payMatchReward'),src.indexOf('function lastReport'))+';return payMatchReward;')(C,{addBalance(p,n){credits.push(n);return n;}},()=>{});
const p={id:'p',typeId:'minecraft:player'};
for(const [team,red,blue,expected] of [['red',4,3,1000],['blue',4,3,200],['red',3,3,600],['blue',3,4,1000]]){
 for(const field of ['kills','assists','rescues','contribution']){
  const row={team},m={players:[],stats:{p:row},score:{red,blue}};
  credits.length=0;pay(m,p);m.players.push('p');pay(m,p);
  row[field]=1;pay(m,{...p,typeId:'apoc:pvp_bot'});m.players=[];pay(m,p);
  assert.deepEqual(credits,[]);m.players.push('p');pay(m,p);pay(m,p);
  assert.deepEqual(credits,[expected]);assert.equal(row.rewardPaid,expected);
 }
}
assert(src.includes("const completed=m.phase==='ACTIVE'&&reason==='比赛结束'"));
assert(src.includes('if(completed)for(const id of m.players)'));
const {dodge,fireStride}=Function('Math','C','inBounds','onPoint',bots.slice(bots.indexOf('function fireStride'),bots.indexOf('function move(b,dest,'))+';return {dodge,fireStride};')(Object.assign(Object.create(Math),{random:()=>.1}),C,inBounds,onPoint);
const point=C.points[2],foe={location:{...point,x:point.x+8}};
let jumps=0,blocked=false,ledge=false,roof=false;
const e={isOnGround:true,location:{...point},dimension:{getBlock:({y})=>({typeId:'minecraft:stone',isAir:y<point.y?ledge:!roof})},
 tryTeleport(q,opt){assert(opt.keepVelocity&&opt.checkForBlocks);if(blocked)return false;this.location=q;return true;},
 applyImpulse(v){assert(v.y>0);jumps++;}};
const b={e,kit:{gun:'test_gun:vector'},firingUntil:200};
assert.equal(fireStride(b,201),.45);
assert(dodge(b,foe,point,0,true));assert.equal(jumps,1);
assert(Math.abs(e.location.z-point.z+.30)<1e-6);
b.kit.gun='test_gun:ump45';e.location={...point};
assert(dodge(b,foe,point,40,true));assert.equal(jumps,1);
assert(Math.abs(e.location.z-point.z-.45)<1e-6);
blocked=true;assert(!dodge(b,foe,point,80,true));blocked=false;
ledge=true;assert(!dodge(b,foe,point,82,true));ledge=false;
roof=true;assert(dodge(b,foe,point,120,true));assert.equal(jumps,1);
b.reload=1;assert(!dodge(b,foe,point,160,true));
console.log('PvP payouts, inactivity, leave, duplicate, side steps, jump cooldown, ground and headroom passed');
