import assert from 'node:assert/strict';
import {legendaryImpact,prepareFeedback,confirmFeedback,observeExecutionDeath} from '../test_guns_bp/scripts/feature/paintingExecution.js';
const events=[],later=[],system={runTimeout:f=>later.push(f)};
const dim={spawnParticle:(id,pos)=>events.push(id),playSound:id=>events.push(id)};
const owner={id:'p',location:{x:0,y:1,z:0}};
const scroll={id:'test_gun:type19_scroll'};
const silver={id:'test_gun:malorian_3516',finale:true};
// Archive tagging alone must qualify even a boss without a vanilla boss component.
for(const [tags,hp,expected] of [
 [['daily_archive_boss'],39,39], [['daily_archive_boss'],40,10],
 [['weekly:boss'],39,10], [['daily_archive_boss','weekly:boss'],20,10],
 [['weekly:boss'],19,19]
]){
 const target={typeId:'apoc:infected_broodmother',hasTag:t=>tags.includes(t),
  getComponent:()=>({currentValue:hp,effectiveMax:100}),matches:()=>false};
 const result={};
 assert.equal(legendaryImpact(target,silver,10,()=>0,result),expected);
 assert.equal(result.kind,expected===10?undefined:'silver');
 assert.equal(legendaryImpact(target,{...silver,finale:false},10),10);
 const proc={};
 const weekly=tags.includes('weekly:boss');
 assert.equal(legendaryImpact(target,scroll,2,()=>0,proc),weekly?2:5);
 assert.equal(proc.kind,weekly?undefined:'break');
 assert.equal(legendaryImpact(target,scroll,2,()=>.05),2);
}
const event=(e,id='p')=>({deadEntity:e,damageSource:{damagingEntity:{id}}});
function run(gun,typeId,hp,amount,{accept=true,roll=0,death=true,early=false}={}){
 events.length=0;
 const health={currentValue:hp,effectiveMax:100};
 const entity={id:'target',typeId,location:{x:1,y:1,z:2},dimension:dim,getComponent:()=>health,hasTag:()=>false,matches:()=>false};
 const result={},round={};
 const damage=legendaryImpact(entity,gun,amount,()=>roll,result);
 const state=prepareFeedback(entity,owner,result.kind,round);
 if(early)observeExecutionDeath(event(entity));
 if(accept&&death)health.currentValue-=damage;
 confirmFeedback(state,accept,entity,system);
 observeExecutionDeath(event(entity));
 return round;
}
const infected='apoc:infected_basic',boss='apoc_boss:mutant_drowned';
for(const opts of [{accept:false},{roll:.05},{death:false},{accept:false,early:true}]){
 run(scroll,infected,99,10,opts);assert.deepEqual(events,[]);
}
run(scroll,infected,5,10);assert.deepEqual(events,[]);
run(scroll,infected,99,10,{early:true});
assert.deepEqual(events,['test_gun:execution_brush','test_gun:ink_splash','test_gun:execution_cut']);
run(scroll,boss,99,2);assert.deepEqual(events,['test_gun:execution_enso','test_gun:execution_break','test_gun.ink_fracture']);
run(scroll,boss,99,2,{accept:false});assert.deepEqual(events,[]);
run(silver,boss,40,10);assert.deepEqual(events,[]);
for(const gun of [silver,{...silver,skillDamage:true}]){
 assert(run(gun,boss,39,10).executed);
 assert.deepEqual(events,['test_gun:execution_torch','test_gun:execution_wings','test_gun:execution_coals']);
}
events.length=0;
const gone={id:'gone',dimension:dim,location:owner.location,getComponent(){throw Error('removed')}};
confirmFeedback(prepareFeedback(gone,owner,'silver',{}),true,gone,system);
observeExecutionDeath(event(gone,'other'));later.shift()();observeExecutionDeath(event(gone));
assert.deepEqual(events,[]);
console.log('Verified proc-specific effects, early death, damage rejection, attribution and expiry.');
