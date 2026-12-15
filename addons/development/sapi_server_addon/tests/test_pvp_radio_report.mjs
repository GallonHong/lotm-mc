import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {canUseRadio,requestRadio,radioTarget,sendOrder,CHANNELS,RADIO} from '../sapi_server_bp/scripts/modules/pvp/radio.js';
import {recordHit,clearHits,noteDown,creditAssists,matchReport} from '../sapi_server_bp/scripts/modules/pvp/matchReport.js';
const m={phase:'ACTIVE',id:'game',score:{red:21,blue:17},points:[C.points[0],C.points[3]],players:['a','b','c'],stats:{},botStats:{}};
function player(id,team){
 const tags=new Set(['pvp:active','pvp:match:game']);
 m.stats[id]={name:id,team,kills:0};
 return {id,name:id,location:C.red,dimension:{id:C.dimension,getBlock:()=>({isAir:true})},tags,hasTag:t=>tags.has(t),getBlockFromViewDirection:()=>({block:{location:{x:6364,y:287,z:6354}}})};
}
const a=player('a','red'),b=player('b','red'),c=player('c','blue');
const online=[a,b,c],messages=[],commands=[];
const send=(p,i,t,target)=>sendOrder(m,p,i,target,t,(_,q,k,pos)=>{commands.push([q.id,k,pos]);return '收到';},online,(q,msg)=>messages.push([q.id,msg]));
assert.equal(CHANNELS.length,10);
assert.ok(requestRadio(m,a,0));assert.ok(!requestRadio(m,a,1));
assert.ok(requestRadio(m,a,8));
const pos=radioTarget(a);assert.deepEqual(pos,{x:6364.5,y:288,z:6354.5});
send(a,0,10);send(b,7,11);send(a,6,15);
assert.equal(commands.length,1);assert.equal(messages.filter(([id])=>id==='c').length,0);
send(b,3,12,null);assert.equal(commands.length,1);
send(b,3,13,pos);assert.deepEqual(commands[1],['b','move',pos]);
send(b,7,170);assert.equal(commands[2][1],'gather');
a.tags.add('pvp:downed');send(a,2,190);assert.equal(commands.length,3);
send(a,4,191);assert.equal(commands[3][1],'rescue');
a.tags.delete('pvp:downed');a.tags.delete('pvp:match:game');assert.ok(!canUseRadio(m,a));
send(a,2,500);assert.equal(commands.length,4);
m.players.push('d','e');online.push(player('d','red'),player('e','red'));
send(b,0,600);assert.equal(commands.length,4);assert.equal(messages.at(-1)[0],'e');
m.botStats.bot={name:'精英·蓝1·救援',team:'blue',contribution:56,rescues:2};
recordHit(m,'bot','a',1);recordHit(m,'bot','b',5);recordHit(m,'bot','c',10);
noteDown(m,'bot',50);creditAssists(m,'bot','b',650);creditAssists(m,'bot','b',651);
assert.equal(m.stats.a.assists,1);assert.equal(m.stats.c.assists,undefined);
recordHit(m,'c','a',700);clearHits(m,'c');creditAssists(m,'c','b',710);
recordHit(m,'c','a',800);creditAssists(m,'c','b',1001);
assert.equal(m.stats.a.assists,1);
const report=matchReport(m);assert.equal(report.cells.length,56);
assert.equal(report.cells[28],'§6★精英·蓝1·救援');assert.deepEqual(report.cells.slice(32,34),['2','56']);
assert.equal(report.cells.filter(c=>c.includes('★')).length,1);
for(const side of ['红','蓝'])for(const [i,role] of ['盾卫','侧翼','支援','突击'].entries()){
 const name='精英·'+side+(i+1)+'·'+role;
 const team=side==='红'?'red':'blue';
 const botStats={bot:{name,team,kills:1}};
 assert.equal(matchReport({...m,players:[],botStats}).cells[team==='red'?0:28],'§6★'+name);
}
function playerName(name,best=false){
 const stats={p:{name,team:'red',kills:best?1:0}};
 const {cells}=matchReport({...m,players:['p'],stats,botStats:{}});
 assert.equal(cells.length,56);
 assert.deepEqual(cells.slice(1,7),[best?'1':'0','0','0','0','0',best?'§62.0':'§f0.0']);
 return cells[0];
}
assert.equal(playerName('W'.repeat(18)),'§f'+'W'.repeat(18));
assert.equal(playerName('界'.repeat(12)),'§f'+'界'.repeat(12));
assert.equal(playerName('界'.repeat(11),true),'§6★'+'界'.repeat(11));
assert.equal(playerName('界'.repeat(13)),'§f'+'界'.repeat(11)+'…');
assert.equal(playerName('A'.repeat(100),true),'§6★'+'A'.repeat(15)+'…');
assert.equal(playerName('§b测试\n队员\t§rABC§'),'§f测试队员ABC');
assert.equal(playerName('𠮷'.repeat(40),true),'§6★'+'𠮷'.repeat(10)+'…');
const read=f=>readFileSync(new URL('../sapi_server_bp/'+f,import.meta.url),'utf8');
const item=JSON.parse(read('items/pvp_radio.json'))['minecraft:item'];
assert.equal(item.description.identifier,RADIO);
assert.ok(read('scripts/main.js').includes(item.components['minecraft:custom_components'][0]));
const vault=read('scripts/modules/pvp/vault.js');
const grant=Function('inv','tx','RADIO','ItemStack','matchCopy',vault.slice(vault.indexOf(' let slot=8;'),vault.indexOf(' // Prefer slot seven')));
for(const empty of [[],[0,5,7],[9,10]]){
 const slots=Array.from({length:36},(_,i)=>empty.includes(i)?null:i+1);
 const before=slots.slice();
 grant({size:36,getItem:i=>slots[i],setItem:(i,x)=>slots[i]=x},{matchId:m.id},RADIO,class{constructor(typeId){this.typeId=typeId;}},x=>x);
 for(let i=0;i<36;i++)if(before[i])assert.equal(slots[i],before[i]);
 assert.equal(slots.findIndex(x=>x?.typeId===RADIO),empty.length?empty[0]===0?7:9:-1);
}
console.log('Radio permissions, inventory, cooldowns, team messages, assist credit and report passed');
