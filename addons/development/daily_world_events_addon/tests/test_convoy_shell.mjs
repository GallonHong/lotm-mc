import assert from "node:assert/strict";
import {earlyTick} from "../daily_events_bp/scripts/dungeons/allianceEarly.js";
const particles=[],pending=[],hits=[];
const armor={location:{x:0,y:1,z:0},isValid:true,getComponent:()=>({currentValue:10})};
const instance={stageData:{},trucks:[],templateId:"convoy_escort",armor};
const player={location:{x:0,y:1,z:40},playSound(){},applyDamage(d){hits.push(d);}};
const ctx={instance,stage:{type:"custom",action:"armor"},players:[player],dimension:{spawnParticle(id,loc){particles.push({id,loc});}},after:(t,f)=>pending.push(f)};
const tick=elapsed=>earlyTick({...ctx,elapsed});
tick(0);
assert.equal(particles.length,20);
for(const {id,loc} of particles){
 assert.equal(id,"daily:convoy_warning");
 assert(Math.abs(Math.hypot(loc.x,loc.z-40)-4)<1e-6);
}
player.location.x=3.6;
tick(10);assert.equal(pending.length,14);pending.splice(0).forEach(f=>f());
const trail=particles.filter(e=>e.id==="test_gun:loiter_trail");
assert.equal(trail.length,45);
assert(trail[22].loc.y>6 && trail[0].loc.z<1 && trail.at(-1).loc.z===40);
tick(40);tick(50);assert.deepEqual(hits,[2]);
tick(110);tick(120);player.location.x+=4.1;
tick(150);assert.deepEqual(hits,[2]);
const count=particles.length;
pending.splice(0).forEach(f=>f());assert.equal(particles.length,count);
console.log("Convoy shell visual, 4-block warning, falloff boundary and stale callbacks passed.");
