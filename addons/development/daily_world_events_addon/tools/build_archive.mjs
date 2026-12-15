// Run after changing mission text, encounters or party scaling. --check is read-only.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {DUNGEON_TEMPLATES,HARBOR_STORY} from '../daily_events_bp/scripts/dungeons/dungeonTemplates.js';
import {archiveHealth} from '../daily_events_bp/scripts/dungeons/archiveBalance.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
const bp=root+'daily_world_events_addon/daily_events_bp/';
const read=p=>fs.readFileSync(p,'utf8');
const check=process.argv.includes('--check');
const bridge=read(bp+'scripts/integration/IntegrationBridge.js');
const ids=Object.fromEntries([...bridge.matchAll(/(\w+): "(apoc(?:_boss)?:\w+)"/g)].map(m=>[m[1],m[2]]));
const scenes=[],health=new Map(),bossProfiles=new Set();
let count=0;
for(const t of [...Object.values(DUNGEON_TEMPLATES),HARBOR_STORY]){
 if(t.oneTimeReward)continue;
 const cp=new Set(t.checkpoints.map(p=>p.id)),sp=new Set(t.spawnPoints.map(p=>p.id));
 for(const tile of t.structures)assert(fs.existsSync(bp+'structures/'+tile.structureId.replace(':','/')+'.mcstructure'),tile.structureId);
 for(const [idx,s] of t.stages.entries()){
  count++;
  const id='case_'+t.id+'_'+idx;
  for(const key of [s.checkpoint,s.optional?.checkpoint,...s.route||[]].filter(Boolean))assert(cp.has(key),id+' '+key);
  for(const [r,key] of [[s,id],[s.optional,id+'_side']]){
   if(t.storyHarbor||!r?.speaker)continue;
   scenes.push({scene_tag:key,npc_name:r.speaker,text:r.text,buttons:[{name:r.reply||'我知道了',commands:['/execute as @initiator run scriptevent daily:archive_read '+key]}]});
  }
  for(const g of [...s.groups||[],...[...s.waves||[],...s.routeWaves||[]].flatMap(w=>w.groups)]){
   const name=ids[g.mobKey||g.bossKey];
   assert(name && sp.has(g.spawnPoint),id+' '+JSON.stringify(g));
   if(g.bossKey)bossProfiles.add(name);
   if(!health.has(name))health.set(name,new Set());
   for(let n=1;n<=4;n++)health.get(name).add(archiveHealth(t.id,g,n));
  }
 }
}
function write(p,obj){
 const text=JSON.stringify(obj,null,2)+'\n';
 if(check)assert.deepEqual(JSON.parse(read(p)),obj,p);else fs.writeFileSync(p,text);
}
write(bp+'dialogue/archive_dialogues.json',{format_version:'1.17','minecraft:npc_dialogue':{scenes}});
const found=new Set();
for(const pack of ['mobs','boss']){
 const base=root+'apocalypse_'+pack+'_addon/apocalypse_'+pack+'_bp/entities/';
 for(const rel of fs.readdirSync(base,{recursive:true})){
  if(!rel.endsWith('.json'))continue;
  const path=base+rel,raw=read(path);
  if(!raw.includes('minecraft:entity'))continue;
  const name=raw.match(/"identifier"\s*:\s*"([^"]+)"/)?.[1];
  if(!health.has(name))continue;
  const obj=JSON.parse(raw),e=obj['minecraft:entity'];
  found.add(name);
  e.component_groups??={};e.events??={};
  for(const obj of [e.component_groups,e.events])for(const k in obj)if(/^apoc:archive_\d+$/.test(k))delete obj[k];
  for(const hp of [...health.get(name)].sort((a,b)=>a-b)){
   const key='apoc:archive_'+hp;
   e.component_groups[key]={'minecraft:health':{value:hp,max:hp},'minecraft:loot':{table:'loot_tables/archives/empty.json'}};
   if(bossProfiles.has(name))e.component_groups[key]['minecraft:knockback_resistance']={value:1};
   e.events[key]={add:{component_groups:[key]}};
  }
  write(path,obj);
  console.log(pack,rel);
 }
}
assert.deepEqual(found,new Set(health.keys()));
console.log(count,'stages,',scenes.length,'dialogues,',found.size,'native profiles');
