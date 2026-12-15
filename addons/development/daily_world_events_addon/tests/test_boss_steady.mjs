import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DUNGEON_TEMPLATES} from '../daily_events_bp/scripts/dungeons/dungeonTemplates.js';
import {archiveHealth} from '../daily_events_bp/scripts/dungeons/archiveBalance.js';
import {legendaryImpact} from '../../test_guns_2d_addon/test_guns_bp/scripts/feature/paintingExecution.js';
import {applyKnockback2D} from '../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/mathUtils.js';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'))['minecraft:entity'];
let total=0;
for(const t of Object.values(DUNGEON_TEMPLATES)){
 for(const s of t.stages.filter(s=>s.type==='boss')){
  for(const g of s.groups.filter(g=>g.bossKey)){
   const id=['tyrant','broodmother'].includes(g.bossKey)?'infected_'+g.bossKey:g.bossKey;
   const e=read('../../apocalypse_mobs_addon/apocalypse_mobs_bp/entities/'+id+'.json');
   for(let size=1;size<=4;size++){
    const key=t.oneTimeReward?'apoc:regional_knockback_immune':'apoc:archive_'+archiveHealth(t.id,g,size);
    assert(e.events[key].add.component_groups.includes(key));
    assert.equal(e.component_groups[key]['minecraft:knockback_resistance'].value,1);
    total++;
   }
  }
 }
}
for(const file of ['sandworm','abomination'])assert.equal(read('../../apocalypse_boss_addon/apocalypse_boss_bp/entities/'+file+'.json').components['minecraft:knockback_resistance'].value,1);
assert.equal(read('../daily_events_bp/entities/school_btr4e.json').components['minecraft:knockback_resistance'].value,1);
let kicks=0;
const target={typeId:'apoc:infected_basic',isValid:true,hasTag:k=>k==='daily:boss_steady',applyKnockback(){kicks++},getComponent:()=>({currentValue:25,effectiveMax:100}),matches:()=>false};
applyKnockback2D(target,1,0,1,1);assert.equal(kicks,0);
target.hasTag=()=>false;applyKnockback2D(target,1,0,1,1);assert.equal(kicks,1);
const scroll={id:'test_gun:type19_scroll'}, silver={id:'test_gun:malorian_3516',finale:true};
assert.equal(legendaryImpact(target,scroll,3,()=>.049),25);
assert.equal(legendaryImpact(target,scroll,3,()=>.05),3);
assert.equal(legendaryImpact(target,silver,3),25);
target.typeId='apoc:imperial_patrol';
const result={};
assert.equal(legendaryImpact(target,scroll,3,()=>.049,result),25);
assert.equal(result.kind,'cut');
assert.equal(legendaryImpact(target,scroll,3,()=>.05),3);
assert.equal(legendaryImpact(target,silver,3),25);
assert.equal(legendaryImpact(target,{...silver,finale:false},3),3);
console.log(total,'boss profiles, weekly bosses, armored vehicle, scripted resistance and minion procs passed');
