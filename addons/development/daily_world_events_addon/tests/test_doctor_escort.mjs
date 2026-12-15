import assert from 'node:assert/strict';
import {advanceDoctor} from '../daily_events_bp/scripts/dungeons/doctorEscort.js';
import {DUNGEON_TEMPLATES} from '../daily_events_bp/scripts/dungeons/dungeonTemplates.js';
const t=DUNGEON_TEMPLATES.storm_rescue;
const doc={id:'doc',location:{x:32.5,y:1,z:22.5},teleport(pos,options){
 assert.equal(options.rotation.y,0);assert(pos.z>=this.location.z);this.location=pos;
},getProperty(){return this.walk},setProperty(k,v){this.walk=v}};
const i={stageData:{},state:'active',escortEntityId:'doc'};
const jobs=[],queue=fn=>jobs.push(fn);
function tick(z,playerZ){
 const arrived=advanceDoctor(i,doc,{x:32,y:1,z},[{location:{x:32,y:1,z:playerZ}}],queue);
 while(jobs.length)jobs.shift()();
 return arrived;
}
const routes=t.stages.filter(s=>s.escortEntity);
assert.equal(routes[1].escortSpawnPoint,'shelter');
for(const stage of routes){
 i.stageData={};
 for(const id of stage.route){
  const z=t.checkpoints.find(c=>c.id===id).offset.z;
  for(let j=0;j<30 && !tick(z,z);j++){}
  assert.equal(doc.location.z,z+.5);assert.equal(doc.walk,false);
 }
 if(!stage.reuseEscort){
  assert.equal(doc.location.z,48.5);
  tick(61,27);assert.equal(doc.location.z,48.5);assert(i.stageData.doctorWaiting);
 }
}
advanceDoctor(i,doc,{x:32,y:1,z:80},[{location:doc.location}],queue);
const pos=doc.location;i.stageData={};jobs.forEach(fn=>fn());assert.deepEqual(doc.location,pos);
console.log('Doctor southbound checkpoints, shelter, waiting and stale move cancellation passed');
