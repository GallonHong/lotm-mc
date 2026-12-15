import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VALLEY_STAGES} from '../daily_events_bp/scripts/dungeons/valleyStory.js';
import {VALLEY_MAP} from '../daily_events_bp/scripts/dungeons/valleyMap.js';
import {getGunById} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/guns.js';
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8');
const daily=n=>read('../daily_events_bp/scripts/dungeons/'+n+'.js').replace(/^import .*$/gm,'').replaceAll('export ','');
const shots=[],tasks=[],system={currentTick:0,runTimeout(fn,t){tasks.push([t,fn]);}};
const {engage,GUIDE_RATE}=Function('system','EntityDamageCause','VALLEY_MAP',daily('valleyGuide')+';return {engage,GUIDE_RATE}')(system,{},VALLEY_MAP);
assert.equal(GUIDE_RATE,getGunById('test_gun:qbz95').fireRate+1);
const actor={location:{x:0,y:0,z:0},getHeadLocation(){return this.location;},isValid:()=>true};
const enemy={...actor,location:{x:2,y:0,z:1},getComponent:()=>({currentValue:1}),applyDamage(n){assert.equal(n,2);shots.push(system.currentTick);return true;}};
const dim={id:'world',getEntities:()=>[enemy],getBlockFromRay:()=>null};
const p={...actor,dimension:dim,hasTag:()=>false};
const i={slot:{dimension:'world'},guide:{token:{}},stageData:{}};
assert(engage(i,p,actor,i.guide,actor.location));
for(const [t,fn] of tasks){system.currentTick=t;fn();}
assert.deepEqual(shots,[0,2,4,6,8]);assert.equal(i.stageData.assists,5);
const {valleyTick,grantKit,workshop}=Function('system','VALLEY_STAGES','ItemStack',daily('valleyRuntime')+';return {valleyTick,grantKit,workshop}')(system,VALLEY_STAGES,class {constructor(typeId,amount){Object.assign(this,{typeId,amount});}getLore(){return [];}});
const slots=[],props=new Map(),bag={size:3,getItem:k=>slots[k],setItem:(k,v)=>slots[k]=v};
const hp={currentValue:18,effectiveMax:20,setCurrentValue(n){this.currentValue=n;}};
p.getComponent=k=>k==='minecraft:inventory'?{container:bag}:hp;
p.getDynamicProperty=k=>props.get(k);p.setDynamicProperty=(k,v)=>props.set(k,v);
assert(!grantKit(p));assert(!slots.length);bag.size=4;assert(grantKit(p));bag.size=36;assert(grantKit(p));assert.equal(slots.length,4);
const recipe=JSON.parse(read('../../test_guns_2d_addon/test_guns_bp/recipes/recipe_ak74u.json'))['minecraft:recipe_shapeless'];
assert.deepEqual(slots.slice(0,4).map(x=>x.typeId).sort(),recipe.ingredients.map(x=>x.item).sort());
const stage=VALLEY_STAGES.find(s=>s.craft);
i.slot.origin={x:0,y:0,z:0};slots[6]={typeId:recipe.result.item,getLore:()=>[]};
assert(!workshop(i,p,VALLEY_MAP.checkpoints[3],()=>0));assert(!i.stageData.crafted);
for(const t of [10,10,20,30]){system.currentTick=t;valleyTick(i,stage,p);}
assert.equal(hp.currentValue,20);
hp.currentValue=1;p.hasTag=k=>k==='apoc:downed';system.currentTick=60;valleyTick(i,stage,p);assert.equal(hp.currentValue,1);
const mobs='../../apocalypse_mobs_addon/apocalypse_mobs_bp/entities/';
for(const [k,n] of Object.entries({basic:10,runner:14,mutant:42,heavy:72,tyrant:1000})){
 const mob=JSON.parse(read(mobs+'infected_'+k+'.json'))['minecraft:entity'];
 const vg=mob.component_groups['apoc:valley_tutorial'];assert.equal(vg['minecraft:health'].max,n);assert.equal(vg['minecraft:attack'].damage,k==='tyrant' ? .4:.5);
 if(k==='tyrant'){
  assert.equal(mob.components['minecraft:health'].max,220);
  assert.equal(vg['minecraft:health'].value,1000);
  assert.equal(vg['minecraft:movement'].value,.1);
  assert.equal(mob.components['minecraft:movement'].value,.2);
  const ai=read(mobs+'../scripts/specialInfectedAI.js').replace(/^import .*$/gm,'').replaceAll('export ','');
  let queries=0;
  const tick=Function(ai+';return tickTyrant')();
  for(let t=0;t<1200;t+=5)tick({hasTag:k=>k==='daily_valley_infected',get id(){queries++;return "valley";}},t);
  assert.equal(queries,0);
 }
 else assert(mob.components['minecraft:health'].max>n);
}
const stand=VALLEY_STAGES.filter(s=>s.gateStand);
assert.equal(stand.length,1);assert.equal(VALLEY_STAGES.indexOf(stand[0]),54);
const radio=VALLEY_STAGES.findIndex(s=>s.search==="radio");
assert(radio>0);
assert.equal(VALLEY_STAGES[radio+1].scene,"tower");
assert.equal(VALLEY_STAGES[radio+2].checkpoint,"gate");
assert.deepEqual(VALLEY_STAGES.filter(s=>s.type==="defend").map(s=>s.waves.length),[4]);
assert.deepEqual(stand[0].waves.map(w=>w.atTicks),[0,240,530,820]);
for(const [key,hp] of Object.entries({basic:40,runner:56,mutant:168,heavy:420})){
 const def=JSON.parse(read(mobs+'infected_'+key+'.json'))['minecraft:entity'];
 const g=def.component_groups['apoc:valley_gate'];
 assert.equal(g['minecraft:health'].max,hp);assert.equal(g['minecraft:attack'].damage,.5);
 assert.deepEqual(def.events['apoc:valley_gate'].add.component_groups,['apoc:valley_gate']);
}
const patrol=JSON.parse(read(mobs+'imperial/patrol.json'))['minecraft:entity'];
for(const n of [25,28,33,43,168])assert(patrol.events['apoc:hp_'+n]);
console.log('Workshop kit, recipe, inventory guard, regeneration, escort cadence and tutorial HP passed.');
