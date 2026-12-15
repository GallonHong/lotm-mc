// Bake a weekly-only motion track. Keep imported animation timing, bone tracks,
// sounds and transitions intact; the room script owns dust and impact cues.
import {readFileSync,writeFileSync} from 'node:fs';
const rp=new URL('../apocalypse_boss_rp/',import.meta.url);
const read=file=>JSON.parse(readFileSync(new URL(file,rp),'utf8'));
const write=(file,value,indent=0)=>writeFileSync(new URL(file,rp),JSON.stringify(value,null,indent)+'\n');
const entity=read('entity/sandworm.entity.json');
const d=entity['minecraft:client_entity'].description;
const original=read('animations/sandworm.animation.json');
const graph=read('animation_controllers/sandworm.json');
const controller=graph.animation_controllers[d.animations.ac_sandworm];
const animations={};
for(const key of Object.keys(d.animations))if(key.startsWith('weekly_'))delete d.animations[key];
for(const state of Object.values(controller.states)){
 state.animations=state.animations.map(alias=>{
  const source=original.animations[d.animations[alias]];
  if(!source)throw Error('Missing sandworm clip: '+alias);
  if(!source.particle_effects)return alias;
  const {particle_effects,...motion}=source;
  const name='animation.apoc.weekly_sirok.'+alias;
  animations[name]=motion;
  d.animations['weekly_'+alias]=name;
  return 'weekly_'+alias;
 });
}
const id='controller.animation.apoc.weekly_sirok';
d.animations.weekly_controller=id;
const flag="q.property('apoc_boss:weekly_instance')";
d.scripts.animate=[{ac_sandworm:'!'+flag},{weekly_controller:flag}];
write('animations/weekly_sirok.animation.json',{format_version:original.format_version,animations});
write('animation_controllers/weekly_sirok.json',{format_version:graph.format_version,animation_controllers:{[id]:controller}},2);
write('entity/sandworm.entity.json',entity,1);
