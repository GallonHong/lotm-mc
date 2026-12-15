import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WEEKLY_BOSSES,WEEKLY_TIERS} from '../daily_events_bp/scripts/weekly/config.js';
const source=name=>readFileSync(new URL('../daily_events_bp/scripts/weekly/'+name+'.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
const jobs=[];
const system={runTimeout:(run,t)=>jobs.push({run,t}),currentTick:0};
let credit=0,claimed=0,returned=0,shots=0,clear=0;
const receipts=new Map(),tags=new Set(['weekly:participant']);
const p={name:'member',id:'play',isValid:()=>true,isSneaking:true,dimension:{id:'minecraft:overworld',spawnParticle(){}},
 location:{x:2,y:244,z:2},camera:{setCamera(){shots++},clear(){clear++},fade(){}},onScreenDisplay:{setTitle(){}},
 addTag:t=>tags.add(t),getTags:()=>[...tags],hasTag:t=>tags.has(t),removeTag:t=>tags.delete(t),
 getDynamicProperty:k=>receipts.get(k),setDynamicProperty:(k,x)=>receipts.set(k,x),teleport(){returned++},getComponent:()=>({currentValue:20})};
receipts.set('daily:weekly_return:v1',JSON.stringify({returnLocation:{x:0,y:12,z:0,dimension:'minecraft:overworld'}}));
const award={gold:30000,items:[{id:'test_gun:part_heavy_barrel',amount:2}],awarded:true};
const env={world:{setDynamicProperty(){},getDimension:()=>p.dimension},system,online:()=>p,WEEKLY_BOSSES,WEEKLY_TIERS,
 WeeklyRewards:{complete(){credit++;return award},claimPending(){claimed++},getProgress:()=>({pending:0})}};
const api=Function(...Object.keys(env),source('finale')+';return {clearFinale,playFinale,reportRows,showFinale}')(...Object.values(env));
Object.assign(env,api);
const W=Function(...Object.keys(env),source('manager')+';return WeeklyRaidManager')(...Object.values(env));
const room={state:'active',bossEntityId:'boss',id:'mogathul',bossId:'mogathul',tier:'normal',startedAt:Date.now()-65000,members:[{name:p.name,status:'alive'}]};
W.rooms.set(room.id,room);
const boss={id:'boss',location:p.location};
assert(W.handleBossDeath(boss));assert(!W.handleBossDeath(boss));
W.tick();assert.equal(credit,1);assert.equal(returned,0);
for(const task of jobs.slice().sort((a,b)=>a.t-b.t))task.run();
assert.equal(shots,2);assert.equal(clear,1);assert.equal(claimed,1);assert.equal(returned,1);assert.equal(W.rooms.size,0);
assert.equal(credit,1);
const rows=api.reportRows(room,award,{pending:0});
assert.equal(rows.length,12);assert(rows[4].includes('30000'));assert(rows[5].includes('重型加固合金枪管'));
assert.equal(api.reportRows(room,{gold:0,awarded:false},{pending:0})[3],'本周已结算');
console.log('Victory receipt, no duplicate payout, camera cleanup and personal reward rows passed.');
