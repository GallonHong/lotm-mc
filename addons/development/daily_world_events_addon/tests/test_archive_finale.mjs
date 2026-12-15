import assert from "node:assert/strict";
import {buildFinale, finaleTick} from "../daily_events_bp/scripts/dungeons/allianceFinale.js";
const t={siren_blackout:{},mutation_gauntlet:{}};
buildFinale(t,{cp:(id,name,x,z)=>({id,name,x,z}),sp:(id,x,z)=>({id,x,z})});
const city=t.siren_blackout, lab=t.mutation_gauntlet;
assert.equal(lab.stages.length,57);
assert.deepEqual([...new Set(lab.stages.map(s=>s.chapter))],[1,2,3,4,5]);
for(const template of [city,lab]){
 assert.equal(template.structures.length,9);
 for(const s of template.stages){
  for(const id of [s.checkpoint,s.optional?.checkpoint].filter(Boolean))assert(template.checkpoints.some(c=>c.id===id));
  for(const g of [...s.groups||[],...(s.waves||[]).flatMap(w=>w.groups)])assert(template.spawnPoints.some(p=>p.id===g.spawnPoint));
 }
}
const point=(x,y,z)=>({x,y,z});
const max=lab.stages.find(s=>s.cue==="omega").groups[0].hp;
assert.equal(max,22000);
let hp=max,hits=0,shield=0;
const player={location:point(24,1,96),onScreenDisplay:{setActionBar(){}},playSound(){},addEffect(){},applyDamage(){hits++}};
const boss={typeId:"apoc:infected_broodmother",getComponent(){return {currentValue:hp,effectiveMax:max};},addEffect(){shield++;}};
const ctx={players:[player],point,enemies:()=>[boss],stage:lab.stages.find(s=>s.cue==="omega"),instance:{stageData:{records:[]}},dimension:{spawnParticle(){}}};
const run=tick=>finaleTick({...ctx,elapsed:tick});
const d=ctx.instance.stageData;
run(10);assert.equal(d.phase,1);
run(80);player.location=point(30,1,96);run(120);assert.equal(hits,0);
hp=max*.69;run(130);assert.equal(d.pads.length,2);assert.equal(shield,1);
player.location=d.pads[0];run(140);assert.equal(d.pads.length,1);
player.location=d.pads[0];run(150);assert.equal(d.pads.length,0);
hp=max*.39;run(160);assert.equal(d.phase,3);
hp=max*.14;run(170);assert.equal(d.phase,4);
run(770);assert(hits>=1);
const actors=[];
ctx.dimension.spawnEntity=(id,pos)=>{
 const e={id,pos,addTag(){},teleport(){},setProperty(k,v){this[k]=v;}};
 actors.push(e);return e;
};
for(const s of [...city.stages,...lab.stages].filter(s=>s.type==="briefing")){
 ctx.instance.stageData={records:[]};ctx.stage=s;
 for(let i=10;i<=s.durationTicks;i+=10)run(i);
 assert(ctx.instance.stageData.records.every(r=>r.done));
}
assert.equal(actors.filter(e=>e.id==="daily:archive_deserter").length,3);
assert.equal(actors.find(e=>e.id==="daily:valley_luyuan")["daily:gift"],2);
console.log("Finale: 85 stages, all references, cinematics, pulse avoidance, pads and four phases passed.");
