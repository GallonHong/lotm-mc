import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VALLEY_STAGES,VALLEY_ID} from '../daily_events_bp/scripts/dungeons/valleyStory.js';
import {VALLEY_MAP} from '../daily_events_bp/scripts/dungeons/valleyMap.js';
const src=readFileSync(new URL('../daily_events_bp/scripts/dungeons/valleyDebug.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
const system={currentTick:500},tags=new Set(),props=new Map(),titles=[],logs=[],chat=[];
const p={location:{x:1,y:1,z:1},addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),hasTag:t=>tags.has(t),
 getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),onScreenDisplay:{setTitle:t=>titles.push(t)},sendMessage:t=>chat.push(t)};
const debug=Function('VALLEY_ID','VALLEY_MAP','VALLEY_STAGES','system','console',src+';return ValleyDebug')(VALLEY_ID,VALLEY_MAP,VALLEY_STAGES,system,{warn:t=>logs.push(t)});
const instance={slot:{origin:{x:0,y:0,z:0},id:'test'},startTick:0,templateId:VALLEY_ID,stageIndex:-1};
debug.update(instance,p);assert(titles.at(-1).includes('等待场地区块'));
for(const [n,s] of VALLEY_STAGES.entries()){
 instance.stageIndex=n;instance.stageData={startedTick:300,devEnemies:2,cut:3};
 debug.update(instance,p,true);
 const msg=titles.at(-1);
 assert(msg.includes(s.name)&&msg.includes((n+1)+'/63')&&!msg.includes('undefined')&&!msg.includes('NaN'),msg);
 if(s.scene==="evacRun")assert(msg.includes('撤离倒计时'));
 else if(s.scene)assert(msg.includes('镜头 3'));
 const count=titles.length;debug.update(instance,p);assert.equal(titles.length,count);
}
assert.equal(logs.length,0,"normal stage transitions should not cover the screen with warnings");
assert.equal(JSON.parse(props.get("daily:valley_last_debug")).code,"V18-63");
debug.report(p,instance,'隐藏');system.currentTick+=30;debug.update(instance,p);
assert.equal(titles.length,65);assert(!titles.at(-1).includes("V18-63"));
debug.report(p,instance,'显示');debug.error(instance,p,'fixture issue');
assert(logs.at(-1).includes('fixture issue'));debug.report(p,null,'');assert(chat.at(-1).includes('V18-63')&&chat.at(-1).includes('fixture issue'));
console.log('Valley dev HUD: preparation, 63 states, refresh limit, hidden state and issue recovery passed.');
