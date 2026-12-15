import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {earlyTick} from '../daily_events_bp/scripts/dungeons/allianceEarly.js';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const native=JSON.parse(read('../../apocalypse_mobs_addon/apocalypse_mobs_bp/entities/imperial/patrol.json'))['minecraft:entity'];
const props=native.component_groups.convoy_raider['minecraft:behavior.nearest_attackable_target'];
assert(props.must_see && JSON.stringify(props).includes('daily_convoy_focus'));
function actor(typeId,x){
 const tags=new Set(['daily_dng_x']);
 const health={currentValue:350,effectiveMax:350,setCurrentValue(v){this.currentValue=v;}};
 return {typeId,health,location:{x,y:1,z:0},dimension:{spawnParticle(){}},isValid:true,getComponent:()=>health,addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),hasTag:t=>tags.has(t),getTags:()=>[...tags],triggerEvent(k){assert(native.events[k]);this.event=k;},teleport(){}};
}
const trucks=[1,2,3].map(n=>actor('ab_ve:truck',n));
trucks.forEach(e=>e.addTag('daily_convoy_cargo'));
const squad=[1,2,3,4,5,6].map(n=>actor('apoc:imperial_patrol',n));
const ctx={instance:{templateId:'convoy_escort',trucks,road:0,stageData:{}},stage:{type:'eliminate'},elapsed:20,players:[{location:{x:90,z:90}}],enemies:()=>squad,point:(x,y,z)=>({x,y,z})};
earlyTick(ctx);
assert(trucks[0].hasTag('daily_convoy_focus'));assert.equal(squad.filter(e=>e.event==='apoc:convoy_attack').length,2);
const source=read('../../test_guns_2d_addon/test_guns_bp/scripts/main.js');
const hit=Function('target','shooter','gun','event',source.slice(source.indexOf("   if(target.typeId==='ab_ve:truck' && target.hasTag('daily_convoy_cargo')"),source.indexOf("   const tutorial=target.typeId===")));
const fire=()=>hit(trucks[0],squad[0],{stats:{damage:5}},{});
fire();assert.equal(trucks[0].health.currentValue,350);
squad[0].addTag('daily_dungeon_enemy');fire();assert.equal(trucks[0].health.currentValue,345);
trucks[0].health.currentValue=3;fire();earlyTick(ctx);
assert.equal(trucks[0].health.currentValue,1);assert.equal(ctx.instance.convoySurvivors,2);
assert(!trucks[0].hasTag('daily_convoy_focus'));assert(trucks[1].hasTag('daily_convoy_focus'));
console.log("Convoy focus, same-instance impact and next truck passed");
