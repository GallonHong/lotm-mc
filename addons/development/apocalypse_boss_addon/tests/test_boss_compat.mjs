import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const bp=join(root,'apocalypse_boss_bp'),rp=join(root,'apocalypse_boss_rp');
const json=path=>JSON.parse(readFileSync(path,'utf8'));
// Bedrock reports only the first unknown test in each all_of. Walk every
// nested filter, including component groups, before testing a new world.
const targetingTests=new Set(['has_tag','is_family','is_moving','is_sneaking','in_water_or_rain','has_container_open']);
function checkFilters(value,path){
 if(!value||typeof value!=='object')return;
 if('test' in value)assert(targetingTests.has(value.test),path+' unsupported targeting filter '+value.test);
 for(const [key,child] of Object.entries(value))checkFilters(child,path+'/'+key);
}
for(const file of readdirSync(join(bp,'entities'),{recursive:true})){
 if(!file.endsWith('.json'))continue;
 const entity=json(join(bp,'entities',file))['minecraft:entity'];
 for(const group of [entity.components,...Object.values(entity.component_groups??{})]){
  checkFilters(group?.['minecraft:behavior.nearest_attackable_target'],file);
 }
}
const particles=new Set(['minecraft:basic_smoke_particle','minecraft:basic_flame_particle']);
for(const name of readdirSync(join(rp,'particles'),{recursive:true})){
 if(!name.endsWith('.json'))continue;
 const file=join(rp,'particles',name);
 const id=/"identifier"\s*:\s*"([^"]+)"/.exec(readFileSync(file,'utf8'))?.[1];
 if(!id)continue;
 particles.add(id);
 if(!id.startsWith('apoc_boss:mutant_'))continue;
 const effect=json(file).particle_effect;
 const texture=effect.description.basic_render_parameters.texture;
 assert(existsSync(join(rp,texture+'.png')),texture);
 assert(effect.components['minecraft:emitter_rate_instant'].num_particles<=8);
}
const animations={};
for(const file of ['gojidraw_death_angel','gojidraw_queen_death_angel','throwable_tnt_projectile']){
 Object.assign(animations,json(join(rp,'animations',file+'.animation.json')).animations);
}
for(const name of ['mutant_enderman','mutant_iron_golem','throwable_tnt_projectile']){
 const client=json(join(rp,'entity',name+'.entity.json'))['minecraft:client_entity'].description;
 for(const [alias,id] of Object.entries(client.particle_effects)){
  assert(particles.has(id),name+' '+alias+' missing '+id);
 }
 for(const id of Object.values(client.animations)){
  for(const frame of Object.values(animations[id]?.particle_effects??{})){
   for(const {effect} of [frame].flat())assert(client.particle_effects[effect],id+' missing alias '+effect);
  }
 }
 if(name==='throwable_tnt_projectile')continue;
 const entity=json(join(bp,'entities',name+'.json'))['minecraft:entity'];
 const target=entity.component_groups['minecraft:hostile']['minecraft:behavior.nearest_attackable_target'];
 // Don't turn impossible TNT+creeper or simultaneous monster states into
 // broad targets by deleting the unknown predicates one at a time.
 assert.deepEqual(target.entity_types.map(t=>t.max_dist),[2000,200]);
 assert.equal(target.priority,3);
 assert.equal(target.must_see,false);
 assert.equal(target.within_radius,2000);
 const groups=target.entity_types.map(t=>t.filters.all_of);
 for(const filters of groups){
  assert(filters.some(t=>t.test==='has_tag'&&t.operator==='!='&&t.value==='wool_shoe'));
  assert.deepEqual(filters.find(t=>t.none_of).none_of.map(t=>t.value),
   ['apoc:downed','apoc:downed_pending','pvp:downed','pvp:downed_waiting']);
 }
 assert.deepEqual(groups[0].find(t=>t.any_of).any_of.map(t=>[t.test,t.subject,t.value]),
  [['is_family','other','sound'],['has_tag','other','made_a_noise']]);
 for(const [test,value] of [['is_family','player'],['is_moving',true],['is_sneaking',false],
                             ['in_water_or_rain',false],['has_container_open',true]]){
  assert(groups[1].some(t=>t.test===test&&t.subject==='other'&&t.value===value&&[undefined,'=='].includes(t.operator)));
 }
 if(name==='mutant_iron_golem'){
  for(const group of groups)assert(group.some(t=>t.test==='is_family'&&t.value==='cat'&&t.operator==='not'));
 }
 for(const command of entity.events['on:death'].queue_command.command){
  if(command.startsWith('particle '))assert(particles.has(command.split(' ')[1]),command);
 }
}
console.log('Boss compatibility: guarded targeting, client particle aliases, animation references and death effects passed');
