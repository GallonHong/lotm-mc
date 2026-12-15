import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../apocalypse_life_bp/scripts/temperature/ValleyStorm.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
const {valleyStorm:tick,leaveStorm:leave}=Function('WeatherType',source+';return {valleyStorm,leaveStorm}')({Thunder:'Thunder'});
const sky=[],fog=[],hints=[],cold=[];
let weather='Rain',temp=47;
const tags=new Set(['daily_in_dungeon','daily_valley_reserve','daily_valley_rain']);
const props=new Map();
const p={id:'tester',hasTag:t=>tags.has(t),addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),
 getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),
 dimension:{id:'minecraft:overworld',getWeather:()=>weather,setWeather(w){weather=w;sky.push(w);}},
 location:{x:12,y:250,z:40},spawnParticle:id=>fog.push(id),onScreenDisplay:{setActionBar:t=>hints.push(t)}};
const T={getPlayerTemp:()=>temp,setPlayerTemp:(_,n)=>temp=n,handlePhysicalSensations:(_,n)=>cold.push(n)};
for(let n=0;n<20;n++){
 if(n===5)tags.add('daily_valley_sheltered');
 assert(tick(p,T,1,n*20));
 assert(temp>=30);
}
assert.equal(temp,50);assert.equal(weather,'Thunder');assert(cold.includes(30));
assert(hints.some(x=>x.includes('失温'))&&hints.some(x=>x.includes('恢复')));
tags.delete('daily_valley_rain');tick(p,T,1,401);
assert.equal(temp,47);assert.equal(weather,'Rain');assert(!tags.has('daily_valley_cold'));
tags.add('daily_valley_rain');tags.delete('daily_valley_sheltered');
tick(p,T,2,440);assert.equal(sky.length,2);assert(fog.includes('daily:valley_rain'));
leave(p.id);tags.delete('daily_valley_rain');tick(p,T,2,460);assert.equal(temp,47);
tags.add('daily_valley_rain');tick(p,T,1,500);tick(p,T,2,520);assert.equal(weather,'Rain');
leave(p.id);tick(p,T,1,540);weather='Clear';leave(p.id);assert.equal(weather,'Clear');
console.log('Valley thunder: recovery, bounded cold, disconnect, external weather and multiplayer isolation passed.');

const base=new URL("../../daily_world_events_addon/daily_events_bp/scripts/dungeons/",import.meta.url);
const {VALLEY_STAGES}=await import(new URL("valleyStory.js",base));
const runtime=readFileSync(new URL("valleyRuntime.js",base),"utf8").replace(/^import .*$/gm,"").replaceAll("export ","");
const clock={currentTick:0};
const {discover,shelterBeat}=Function("system",runtime+";return {discover,shelterBeat}")(clock);
const storm=VALLEY_STAGES.find(s=>s.type==="disaster"&&s.chapter===10);
assert.equal(storm.durationTicks,100);
const lamp={typeId:"minecraft:sea_lantern",permutation:{id:"minecraft:sea_lantern"},setType(id){this.typeId=id},setPermutation(v){this.typeId=v.id}};
const cues=[],flashes=[],fx=[],saved=[];
const room={slot:{origin:{x:100000,y:250,z:101024}},remember:b=>saved.push(b.typeId),stageData:{found:[]}};
for(const delay of [30,20]){
 room.stageData.inspectAt={};discover(room,{search:"power"});assert.equal(room.stageData.readUntil,delay);
}
room.stageData={};
const listener={dimension:{getBlock:()=>lamp},camera:{fade:o=>flashes.push(o)},playSound:id=>cues.push(id),spawnParticle:id=>fx.push(id)};
for(let t=0;t<=100;t+=10){
 for(let n=0;n<2;n++)shelterBeat(room,storm,listener,t);
 assert.equal(lamp.typeId,t>=20&&t<40?"minecraft:black_concrete":"minecraft:sea_lantern");
}
assert.equal(flashes.length,1);assert.deepEqual(saved,["minecraft:sea_lantern"]);
assert.deepEqual(cues,["ambient.weather.rain","ambient.weather.thunder","xp_backrooms:switches.on","fall.gravel","hit.wood"]);
assert.equal(fx.length,4);assert.match(room.stageData.dialogue,/敲墙/);
console.log("Shelter timing, single flash, lamp restoration, dust and directional cues passed.");
