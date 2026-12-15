import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const js=name=>read('apocalypse_life_bp/scripts/seasons/'+name+'.js').replace(/^import .*$/gm,'').replaceAll('export ','');
const rp='apocalypse_life_rp/';
const sources=js('Habitat')+'\n'+js('LivingSeasons');
assert(!/getViewDirection|getEntities\(|runInterval\(/.test(sources+js('SeasonalEnvironment')));
const assets=new Map();
const sounds=JSON.parse(read(rp+'sounds/sound_definitions.json')).sound_definitions;
for(const file of readdirSync(new URL('../'+rp+'particles/field/',import.meta.url))){
 const raw=read(rp+'particles/field/'+file),e=JSON.parse(raw).particle_effect,c=e.components;
 const key=file.split('.')[0],texture=e.description.basic_render_parameters.texture;
 assert.equal(e.description.identifier,'apoc_life:field_'+key);
 if(texture!=='textures/particle/particles')assert(read(rp+texture+'.png'));
 assert(c['minecraft:emitter_lifetime_once'] && c['minecraft:emitter_rate_instant']);
 assert(!c['minecraft:particle_motion_collision']&&!c['minecraft:emitter_lifetime_looping']&&!e.events);
 assert(!(c['minecraft:particle_motion_dynamic']&&c['minecraft:particle_motion_parametric']));
 assets.set(key,new Set([...raw.matchAll(/(?:v|variable)\.((?:br|sr)_\w+)/g)].map(m=>m[1])));
}
for(const [k,v] of Object.entries(sounds))if(k.startsWith('apoc_life.field.')){
 assert.equal(v.sounds.length,3);
 for(const f of v.sounds)assert.equal(read(rp+f+'.ogg').slice(0,4),'OggS');
}
const seasons={SPRING:'spring',SUMMER:'summer',FALL:'fall',WINTER:'winter'};
let seed=43;
const rng=Object.create(Math);
rng.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
class Vars{setFloat(k,v){this[k]=v;}}
let current='spring',time=6000,zone='秋日森林',surface,roster=[],reads=0,tops=0;
const fx=[],audio=[],seen=new Set(),events={},queue=[];
const hook=key=>({subscribe:fn=>events[key]=fn});
const system={currentTick:0,run(fn){queue.push(fn);return queue.length;},
 runTimeout(fn,d){assert.equal(d,10);return this.run(fn);},afterEvents:{scriptEventReceive:hook('signal')}};
const dim={id:'minecraft:overworld',
 spawnParticle(id,p,v){fx.push({key:id.split('field_')[1],p,v:v||{},t:system.currentTick});},
 getTopmostBlock({x,z}){tops++;seen.add(Math.floor(x/64));const [y,id]=surface(x,z);
 return {x,y,z,typeId:'minecraft:'+id,isValid:true};},
 getBlock({x,y,z}){reads++;const [top,id]=surface(x,z);
 return {typeId:'minecraft:'+(y>top?'air':y===top?id:'stone'),isAir:y>top};}};
const world={getTimeOfDay:()=>time,getDimension:()=>dim,getDynamicProperty(){},setDynamicProperty(){},
 afterEvents:{weatherChange:hook('weather'),playerSpawn:hook('spawn'),playerLeave:hook('leave')}};
const temp={resolvePlayerZone:()=>({name:zone}),resolvePlayerZoneType:()=>'law',isInsideEnclosedVehicle:()=>false};
const season={getSeasonInfo:()=>({id:current,dayInSeason:2})};
const sim=Function('Math','world','system','onlinePlayers','SeasonManager','TemperatureManager','MolangVariableMap',
 sources+';return {advance,LivingSeasons,changeWeather,signal,windAt,map,limits,observers}')(
 rng,world,system,()=>roster,season,temp,Vars);
const terrain=Function('LivingSeasons','onlinePlayers','SeasonManager','TemperatureManager','SEASONS','world',
 js('SeasonalEnvironment')+';return SeasonalEnvironment')(sim.LivingSeasons,()=>roster,season,temp,seasons,world);
const player=i=>({id:'p'+i,isValid:true,dimension:dim,location:{x:2,y:65,z:2},hasTag:()=>false,
 playSound(k,opt){audio.push({k,opt});},getViewDirection(){throw Error('No camera anchors');}});
const crowd=Array.from({length:32},(_,i)=>player(i));
const p=crowd[0],has=k=>fx.some(a=>a.key===k);
let mode='normal';
function reset(fn,id='spring',name='秋日森林'){
 sim.advance([]);surface=fn;current=id;zone=name;time=6000;
 p.location={x:2,y:65,z:2};roster=[p];fx.length=audio.length=0;seen.clear();
 sim.changeWeather('Clear');system.currentTick+=800;
}
function step(n=1){
 const b=sim.limits[mode];
 while(n--){
  system.currentTick+=10;reads=tops=0;
  const f=fx.length,g=audio.length;
  sim.advance(roster);
  assert(tops<=b.tops && reads<=b.reads && fx.length-f<=b.fx && audio.length-g<=b.sounds);
  for(const ev of fx.slice(f)){
   assert(assets.has(ev.key),ev.key);
   for(const k of assets.get(ev.key))assert(Number.isFinite(ev.v[k]),ev.key+' '+k);
   assert(Object.values(ev.p).every(Number.isFinite));
  }
  for(const a of audio.slice(g))assert(sounds[a.k],a.k);
 }
}
const grass=()=>[64,'grass_block'];
reset(grass);roster=crowd;step();assert(tops<=4);assert(fx.length>0 && fx.length<=3);
reads=tops=0;terrain.updateEnvironment();assert.equal(tops,3);
reset(grass);roster=crowd;crowd.forEach((p,i)=>p.location={x:64*i+32,y:65,z:32});
step(12);assert.equal(seen.size,32);
for(const p of crowd)p.hasTag=t=>t==='pvp:participant';
fx.length=0;step(4);assert.equal(fx.length+tops+reads,0);
for(const p of crowd)p.hasTag=()=>false;
reset(()=>[70,'stone'],'winter');step(10);assert.equal(fx.length,0);
reset(grass);step(24);assert(has('pollen') && has('butterfly'));assert(fx.every(a=>a.p.x%1!==0));
reset(grass,'summer');step(30);assert(has('heat'));time=15000;step(40);assert(has('flies'));
reset(grass,'fall');step(72);assert(has('litter') && has('wisp'));
reset(()=>[64,'snow'],'winter');step(22);assert(has('snow') && has('breath'));
p.location={x:4,y:65,z:2};step();assert(has('print'));
reset((x,z)=>[(x%3===0?69:64),x%3===0?'oak_leaves':'grass_block']);step(70);assert(has('petal'));
for(const a of fx.filter(x=>x.key==='petal'))assert.notEqual(Math.floor(a.p.x)%3,0);
reset(grass,'summer');sim.changeWeather('Rain');step(30);assert(has('splash') && !has('heat'));
const beach=(x,z)=>[64,x<0?'water':'sand'];
for(mode of ['low','normal','high']){
 sim.signal({id:'apoc_life:atmosphere',message:mode});reset(beach,'summer','离岛');sim.changeWeather('Thunder');step(80);
 assert(has('crest')&&has('wash')&&has('spray'),mode);
 const crests=new Set();
 for(const {key,p,v,t} of fx.filter(e=>e.key==='crest')){
  assert.equal(p.x,-.5);assert.equal(v.br_nx,1);assert.equal(v.br_nz,0);
  const unique=[p.x,p.z,t].join(':');assert(!crests.has(unique));crests.add(unique);
 }
 assert(audio.some(a=>a.k.endsWith('.crash')));
 reset((x,z)=>[64,x<0&&x>-6?'water':'sand'],'summer','离岛');step(80);
 assert(!has('crest') && has('ripple'));
}
// A beach should work in the same regions as the real world, including
// stepped edges that block one side of every single shoreline column.
for(mode of ['low','normal','high']){
 sim.signal({id:'apoc_life:atmosphere',message:mode});
 for(const area of ['秋日森林','茅斯沼泽','私人营地','离岛']){
  reset((x,z)=>x<z ? [64,(x+z)%2?'seagrass':'kelp']:[64+Math.min(2,x-z),'sand'],'spring',area);
  step(35);assert(has('crest') && has('wash') && has('fringe'),area+' '+mode);
  assert(!has('sand') && !has('mist'));
 }
 reset((x,z)=>[64,'gravel']);time=900;step(65);
 assert(!has('fog')&&!has('mist')&&!has('sand'));
 reset((x,z)=>[64,'dirt']);time=900;step(65);
 assert(!has('fog')&&!has('mist')&&!has('sand'));
 reset(()=>[64,'mud'],'spring','茅斯沼泽');time=700;step(75);
 assert(has('fog'));
 const veils=fx.filter(x=>x.key==='fog');
 assert(veils.every(a=>a.p.y<65.25 && a.v.br_alpha<=.055 && (a.p.x-2)**2+(a.p.z-2)**2>=36));
 for(let i=1;i<veils.length;i++)assert(veils[i].t-veils[i-1].t>=120);
 reset((x,z)=>[64,x<0&&x>-6?'water':'grass_block'],'spring','秋日森林');step(40);
 assert(!has('crest') && !has('fringe'));
 reset(beach,'spring','秋日森林');
 const top=dim.getTopmostBlock;
 dim.getTopmostBlock=({x,z})=>x<0 ? {y:60,typeId:'minecraft:sand',isValid:true}:top({x,z});
 step(25);dim.getTopmostBlock=top;assert(has('crest')&&has('wash'),'probe from sand');
}
// When a height query returns the bed, random land samples must still
// discover several distinct parts of a curved shore without moving the player.
for(mode of ['low','normal','high']){
 sim.signal({id:'apoc_life:atmosphere',message:mode});
 const top=dim.getTopmostBlock;
 const bank=z=>2623+Math.floor(2*Math.sin((z-3717)/5));
 const ground=(x,z)=>x<bank(z)?[20,(x+z)%2?'flowing_water':'water']:[20,'stained_hardened_clay'];
 reset(ground,'spring','私人营地');time=17500;p.location={x:2624,y:21,z:3717};
 dim.getTopmostBlock=({x,z})=>x<bank(z)?{y:16,typeId:'minecraft:stone',isValid:true}:top({x,z});
 step(30);dim.getTopmostBlock=top;
 const waves=fx.filter(e=>e.key==='crest');
 const segments=new Set(waves.map(e=>Math.floor(e.p.z/4)));
 assert(segments.size>=3,mode+' repeated one patch');
 assert(has('wash')&&has('fringe'));
 for(const {p:pos,v}of waves){
  const x=Math.floor(pos.x),z=Math.floor(pos.z);
  assert(x<bank(z) && x+v.br_nx>=bank(z+v.br_nz));
 }
 reset((x,z)=>[64,x<0&&x>=-6?'water':'stone'],'spring','私人营地');step(42);assert(!has('crest'));
}
reset(beach,'summer','离岛');roster=crowd;
for(const q of crowd)q.location={x:2,y:65,z:2};
step(80);const waves=fx.filter(a=>a.key==='crest');
assert(waves.length && new Set(waves.map(a=>[a.p.x,a.p.z,a.t].join())).size===waves.length);
p.location={x:-4,y:65,z:2};p.getComponent=()=>({entityRidingOn:{typeId:'minecraft:oak_boat'}});
roster=[p];step();p.location={x:-7,y:65,z:2};step();assert(has('wake'));
reset(beach,'summer','离岛');p.getComponent=()=>undefined;
step(24);assert(sim.map.shore.size>0);
surface=()=>[64,'ice'];fx.length=0;step(20);assert(!has('crest')&&!has('wash'));
reset(grass);roster=crowd.slice(0,20);
roster.forEach((q,i)=>q.location={x:64*i+32,y:65,z:32});
for(mode of ['low','normal','high']){
 seen.clear();sim.signal({id:'apoc_life:atmosphere',message:mode});step(20);
 assert.equal(seen.size,20,mode+' skips players at exact roster multiples');
}
reset(grass);p.location={x:2,y:65,z:2};
for(let i=0;i<220;i++){p.location={x:40*i,y:65,z:0};step();}
assert(sim.map.tiles.size<=768 && sim.map.shore.size<=112);
const calm=sim.windAt(100,100,1000,'summer',0),storm=sim.windAt(100,100,1000,'summer',2);
assert(storm.strength>calm.strength);
assert(Math.abs(calm.strength-sim.windAt(101,100,1000,'summer',0).strength)<.1);
reset(grass);roster=[];terrain.init();terrain.init();assert.equal(queue.length,1);
queue.shift()();assert.equal(queue.length,0);assert.equal(sim.map.tiles.size+sim.map.shore.size+sim.observers.size,0);
events.spawn();events.spawn();assert.equal(queue.length,1);roster=[p];queue.shift()();assert.equal(queue.length,1);
roster=[];queue.shift()();assert.equal(queue.length,0);
console.log('Seasonal environment, four seasons, shore, wakes, weather, budgets, idle, 32 players and '+assets.size+' particle assets OK.');
