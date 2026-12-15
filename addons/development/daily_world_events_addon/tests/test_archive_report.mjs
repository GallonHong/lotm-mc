import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const ui=JSON.parse(read('../../apocalypse_ui_addon/apocalypse_ui_rp/ui/server_form.json'));
const panel=ui.archive_report,forms=ui.long_form.controls;
assert(forms.find(c=>c.default_long_form).default_long_form.bindings.at(-1).source_property_name.includes("联盟行动报告"));
const cell=panel.controls.at(-1).metrics.controls;
assert.deepEqual(cell.map(x=>Object.values(x)[0].collection_index),Array.from({length:10},(_,i)=>i));
const code=read('../daily_events_bp/scripts/dungeons/archiveRuntime.js').replace(/^import .*$/gm,'').replaceAll('export ','');
let latest;
class F{
 constructor(){latest=this;this.values=[];}
 title(x){this.heading=x;return this}body(x){this.subtitle=x;return this}button(x){this.values.push(x);return this}async show(){}
}
let waiting=false;const run=Function("holdRewardCards","system","ActionFormData","earlyTick","middleTick","finaleTick",code+";return archiveReport")(()=>{waiting=true;return ()=>waiting=false;},{currentTick:3960,runTimeout:f=>f()},F);
const i={startTick:0,deaths:{a:0},archiveStats:{a:{damage:2418,kills:29}}};
run(i,{id:'a',hasTag:()=>false},{name:'灰港防线·最后一夜',stages:[{optional:{}}]},939,{coins:2000,items:2,firstClear:true});
assert(waiting);await Promise.resolve();assert(!waiting);
assert.equal(latest.heading,'联盟行动报告');
assert.deepEqual(latest.values,['A','首次通关','03:18','29','0','2418','939','0 / 1','+2000 金币   2 类物资','确认归档']);
console.log("Archive report bindings and sample passed");
