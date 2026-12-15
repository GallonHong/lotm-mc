import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,onPoint,actorPoint,freshFronts} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
const source=readFileSync(new URL('../sapi_server_bp/scripts/modules/pvp/hud.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
const particles=[];
const dimension={spawnParticle:(id,pos,vars)=>particles.push({id,pos,vars})};
const world={getDimension:()=>dimension};
class MolangVariableMap{
 setFloat(k,v){this[k]=v;}
 setColorRGB(k,v){this[k]=v;}
}
const {PvPHud,hudRows,drawObjective}=Function('C','onPoint','actorPoint','RESCUE_RULES','world','MolangVariableMap',source+';return {PvPHud,hudRows,drawObjective};')(C,onPoint,actorPoint,{rescueTicks:100},world,MolangVariableMap);
const match={id:'m',players:['a','b','c'],stats:{a:{team:'red',name:'苹果'},b:{team:'red',name:'木瓜'},c:{team:'blue',name:'蓝方玩家'}},
 score:{red:42,blue:53},remaining:460,points:freshFronts(),botStats:{},downed:{b:{bleedTicks:377,botTicks:0}}};
const player=(id,x,held)=>({id,location:{x,y:288,z:6345},hasTag:()=>false,titles:[],reads:0,selectedSlotIndex:0,
 getComponent(type){
  if(type==='minecraft:inventory')return {container:{getItem:()=>({typeId:held})}};
  this.reads++;return {currentValue:10,effectiveMax:20};
 },
 get onScreenDisplay(){return {setTitle:(title,options)=>this.titles.push({title,...options})};}});
const a=player('a',6388),b=player('b',6392),c=player('c',6394);
const drone=player('a',6388,'ab_dr:drone_fire_control');
const bots=[{id:'r1',team:'red',name:'精英·红1·盾卫',health:21,maxHealth:30},
 {id:'r2',team:'red',name:'精英·红2·支援',dead:true},
 {id:'b1',team:'blue',name:'敌方机器人',health:5,maxHealth:30}];
PvPHud.matchId=match.id;
PvPHud.update(match,null,bots,[a,b,c]);
assert.equal(a.reads+b.reads+c.reads,3);
const panel=a.titles[0];
assert.match(panel.title,/^【争夺战】.*42.*\(2\).*07:40.*53.*\(2\)\n.*C[12].*中立/);
assert.match(panel.subtitle,/^【小队】.*木瓜.*倒地19秒 4格/);
assert.match(panel.subtitle,/盾卫.*70%/);
assert.match(panel.subtitle,/支援.*复活中/);
assert.match(panel.subtitle,/C[12]点 .*直线[0-9]+格/);
assert.doesNotMatch(panel.subtitle,/敌方机器人|蓝方玩家/);
assert.doesNotMatch(c.titles[0].subtitle,/盾卫|支援|木瓜|苹果/);
assert.equal(panel.stayDuration+panel.fadeOutDuration,25);
assert.match(b.titles[0].subtitle,/你 .*倒地19秒/);
match.downed.b.botTicks=45;
PvPHud.update(match,null,bots,[a,b,drone]);
assert.match(a.titles[1].subtitle,/救援45%/);
assert.equal(drone.titles.length,0);
match.remaining=0;match.overtime={elapsed:9,chasing:'red'};
assert.match(hudRows(match)[0].banner,/00:00.*\n.*C[12]/);
// One full simulated 4v4: a single health snapshot and one HUD write per player per second.
const full=Array.from({length:8},(_,i)=>player('p'+i,6384+i));
match.players=full.map(p=>p.id);match.downed={};match.overtime=null;match.phase='ACTIVE';
match.stats=Object.fromEntries(full.map((p,i)=>[p.id,{team:i<4?'red':'blue',name:'队员'+i}]));
for(let t=C.durationSeconds;t>0;t--){
 match.remaining=t;match.points=freshFronts();
 particles.length=0;
 PvPHud.update(match,null,[],full);
 assert.deepEqual(particles.map(p=>p.id),['sapi:objective_pin','sapi:objective_zone']);
 const [pin,zone]=particles,point=match.points[0];
 assert.equal(pin.vars['variable.marker_u'],64*'ABC'.indexOf(point.id[0]));
 assert.equal(pin.pos.x,point.x);assert.equal(pin.pos.z,point.z);
 assert.ok(pin.pos.y>point.y+3&&pin.pos.y<point.y+3.3);
 assert.deepEqual(zone.pos,{x:point.x,y:point.y+.065,z:point.z});
 assert.equal(zone.vars['variable.zone_size']*120/128,C.captureRadius);
}
for(const p of full){
 assert.equal(p.reads,C.durationSeconds);
 assert.equal(p.titles.length,C.durationSeconds);
 assert.ok(p.titles.every(x=>x.subtitle.split('\n').length===4));
}
for(const [point,row] of [[{},0],[{owner:'red'},1],[{owner:'red',capturing:'blue'},2],[{contested:true,capturing:'red'},3]]){
 particles.length=0;drawObjective(dimension,{...C.points[0],...point});
 assert.equal(particles[0].vars['variable.marker_v'],row*64);
}
particles.length=0;
PvPHud.update(match,10,[],full);
match.phase='FINISHING';PvPHud.update(match,null,[],full);
assert.equal(particles.length,0);
for(const key of ['pin','zone']){
 const root=new URL('../sapi_server_rp/',import.meta.url);
 const effect=JSON.parse(readFileSync(new URL('particles/objective_'+key+'.json',root),'utf8')).particle_effect;
 assert.equal(effect.description.identifier,'sapi:objective_'+key);
 assert.equal(effect.components['minecraft:emitter_rate_instant'].num_particles,1);
 assert.equal(effect.components['minecraft:particle_lifetime_expression'].max_lifetime,1.1);
 const png=readFileSync(new URL(effect.description.basic_render_parameters.texture+'.png',root));
 assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);
}
console.log('PvP HUD: 600s × 8 players, shared markers, radius, team colors, squad privacy and navigation passed');
