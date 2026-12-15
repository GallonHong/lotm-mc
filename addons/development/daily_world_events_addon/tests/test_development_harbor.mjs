import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dungeonTemplate, DUNGEON_TEMPLATES} from '../daily_events_bp/scripts/dungeons/dungeonTemplates.js';
import {archiveHealth} from '../daily_events_bp/scripts/dungeons/archiveBalance.js';
const read=name=>readFileSync(new URL('../daily_events_bp/scripts/'+name+'.js',import.meta.url),'utf8');
const text=read('main'),f=text.slice(text.indexOf('function harborDesk('));
const real=dungeonTemplate('outpost_defense'),story=dungeonTemplate('outpost_defense',true);
assert.notEqual(story,real);
assert.equal(story.storyHarbor,true);
assert.equal(real,DUNGEON_TEMPLATES.outpost_defense);
assert.deepEqual([story,real].map(t=>t.minimumContribution),[6,12]);
assert.deepEqual([story,real].map(t=>t.armorMax),[4,10]);
assert.equal(story.structures,real.structures);
assert.deepEqual(story.stages.map(s=>s.type),real.stages.map(s=>s.type));
const stage=(t,type)=>t.stages.find(s=>s.type===type);
assert.deepEqual(stage(story,'eliminate').groups.map(g=>g.count),[2,3]);
assert.deepEqual(stage(story,'defend').waves.map(w=>w.groups.map(g=>[g.mobKey,g.count])),
 [[["basic",4]],[["runner",2],["basic",2]],[["heavy",1],["basic",2]]]);
assert.equal(stage(real,"defend").waves[1].groups[1].mobKey,"spitter");
assert.equal(stage(real,'boss').groups.length,2);
assert.equal(stage(story,'boss').groups.length,1);
assert.equal(stage(real,'boss').groups[0].hp,750);
const data=JSON.parse(readFileSync(new URL('../../apocalypse_mobs_addon/apocalypse_mobs_bp/entities/infected_tyrant.json',import.meta.url),'utf8'))['minecraft:entity'];
for(const [i,h] of [380,456,532,608].entries()){
 const hp=archiveHealth(real.id,stage(story,'boss').groups[0],i+1);
 assert.equal(hp,h);
 const id='apoc:archive_'+hp;
 assert.deepEqual(data.events[id].add.component_groups,[id]);
 assert.deepEqual(data.component_groups[id]['minecraft:health'],{value:h,max:h});
 assert.equal(data.component_groups[id]['minecraft:loot'].table,'loot_tables/archives/empty.json');
}
const events=[],notes=[];
const desk=new Function("isPvpPlayer","DungeonManager","DungeonMenu","dungeonTemplate",f+"\nreturn harborDesk;")(
 p=>p.pvp,{hasHarborRecord:p=>p.clear},{confirmStart:(p,t)=>events.push(t)},dungeonTemplate);
const tags=new Set();
const p={typeId:"minecraft:player",location:{x:2366,y:29,z:1240},dimension:{id:"minecraft:overworld"},hasTag:k=>tags.has(k),addTag:k=>tags.add(k),runCommand:m=>events.push(m),sendMessage:t=>notes.push(t)};
desk(p,"solo");assert(!events.length);
tags.add("hope_harbor_intro");
desk(p,"solo");assert.equal(events.pop(),story);
desk(p,"history");assert(!tags.has("hope_harbor_clear"));assert.match(notes.pop(),/6.*12/);
p.clear=true;desk(p,"history");assert(tags.has("hope_harbor_clear"));assert.equal(events.pop(),"scriptevent hope:district cleared");
p.pvp=true;desk(p,"solo");p.pvp=false;
p.location.z=1190;desk(p,"solo");assert(!events.length);
p.location.z=1240;desk(p,"grant2");desk(p,"grant1");assert(!events.length,"rewards belong exclusively to the journal, not the public command");
const menu=read("ui/DungeonMenu");
assert.match(menu,/confirmTeamStart\(player,dungeonTemplate\(payload\.district,true\)/);
assert.match(menu,/startGroup\(session\.leader, validPlayers, session\.template.id, !!session\.template\.storyHarbor\)/);
console.log("Gray Harbor story and daily variants, actual native health, party start, record and terminal checks passed.");

