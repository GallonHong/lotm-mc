import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const source=file=>read(file).replace(/^import .*$/gm,'').replace(/^export /gm,'');
const base='../sapi_server_bp/scripts/modules/',daily='../../daily_world_events_addon/daily_events_bp/scripts/rewards/';
let clock=0,serial=0,leave,packets=0;
const jobs=new Map(),titles=[],audio=[],tags=new Set();
const timer=(cb,ticks=1)=>{jobs.set(++serial,{cb,at:clock+ticks});return serial};
const system={run:timer,runTimeout:timer,clearRun:id=>jobs.delete(id),get currentTick(){return clock;},
 sendScriptEvent(type,data){assert.equal(type,'sapi:reward_toast');packets++;receiveRewards(data)}};
function advance(n){
 for(let i=0;i<n;i++){clock++;for(const [id,job] of jobs)if(clock>=job.at){jobs.delete(id);job.cb()}}
}
const p={id:'abc',isValid:true,typeId:'minecraft:player',hasTag:t=>tags.has(t),playSound:id=>audio.push(id),
 onScreenDisplay:{setTitle:(t,opt)=>titles.push([t,opt])}};
const world={getEntity:id=>id===p.id?p:null,afterEvents:{playerLeave:{subscribe:f=>leave=f}}};
const {rewardNotice,receiveRewards}=Function('world','system',source(base+'rewardNames.js')+source(base+'rewardToast.js')+';return {rewardNotice,receiveRewards}')(world,system);
const notice=Function('system',source(daily+'toast.js')+';return notice')(system);
notice(p,100);notice(p,30);notice(p,2,{id:'minecraft:iron_ingot'});notice(p,3,{id:'minecraft:iron_ingot'});
advance(9);assert.equal(titles.length,0);advance(95);
assert.equal(packets,1);assert.equal(titles.length,2);assert.match(titles[0][0],/~rw~coin~.*\+130/);
assert.match(titles[1][0],/铁锭.*\+5/);assert.deepEqual(audio,['apoc.reward.gold','apoc.reward.supplies']);assert.equal(jobs.size,0);
rewardNotice(p,'level',19,18);rewardNotice(p,'level',20,19);rewardNotice(p,'xp',240);
advance(100);assert.match(titles[2][0],/Lv.18.*Lv.20/);assert.match(titles[3][0],/240/);
tags.add('pvp:participant');notice(p,1,{id:'test_gun:blueprint_dbss',name:'§c裁决者 [神话]'},true);
advance(30);assert.equal(titles.length,4);tags.clear();advance(80);
assert.match(titles[4][0],/~rw~myth~.*↓.*裁决者/);
rewardNotice(p,'coin',100);leave({playerId:p.id});advance(30);assert.equal(titles.length,5);assert.equal(jobs.size,0);
assert(!source(base+'rewardToast.js').includes('runInterval'));
const ui=JSON.parse(read('../../apocalypse_ui_addon/apocalypse_ui_rp/ui/hud_screen.json'));
assert.equal(ui.reward_stack.controls.length,10);
for(const [text] of titles){
 assert(!text.includes('获得')&&!text.includes('玩家交易所得'));
 assert.equal(ui.reward_stack.controls.filter(x=>text.startsWith('~rw~'+Object.keys(x)[0]+'~')).length,1);
}
console.log('Reward toast bridge, coalescing, tiers, sound, deferral, cleanup and HUD passed.');

// Use the actual daily settlement code, including inventory overflow and a retry.
const api={notice,world,isPvpPlayer:()=>false,ItemStack:class{constructor(id,n){this.typeId=id;this.amount=n;}}};
const R=Function(...Object.keys(api),source(daily+'RewardManager.js')+';return RewardManager')(...Object.values(api));
let money=51,allowed=true,held=0;
R.getMoneyObjective=()=>({getScore:()=>money,setScore:(_,n)=>money=n});
R.recordCityCoins=()=>{};R.log=()=>{};R.reserve=()=>allowed;R.queue=(_,e)=>held+=e.amount;
p.getComponent=()=>({container:{addItem:item=>({typeId:item.typeId,amount:2})}});
const box={id:'crate',coins:250,items:[{id:'minecraft:bread',amount:6}]};
assert(R.grantBundle(p,box,'A','loot_crate:common'));
allowed=false;assert(!R.grantBundle(p,box,'A','loot_crate:common'));
advance(90);assert.equal(money,301);assert.equal(held,2);
assert.match(titles.at(-2)[0],/\+250/);assert.match(titles.at(-1)[0],/面包.*\+4/);
assert.deepEqual(audio,['apoc.reward.gold','apoc.reward.supplies','apoc.reward.mail','apoc.reward.gold','apoc.reward.supplies']);audio.length=0;
const start=titles.length;
for(const [id,name] of [['a','史诗甲'],['b','传说乙'],['c','石块'],['a','史诗甲']])
 rewardNotice(p,'item',1,'test:'+id,name);
advance(10);assert.equal(titles.length,start+1);assert.deepEqual(audio,['apoc.reward.mail']);
advance(31);assert.equal(titles.length,start+2);assert.deepEqual(audio,['apoc.reward.mail','apoc.reward.mail']);
advance(55);
assert.equal(titles.length,start+3);assert.equal(audio.length,3);assert.equal(audio.at(-1),'apoc.reward.supplies');
assert.match(titles[start+1][0],/史诗甲.*\+2/);
assert(titles.every(([t])=>!t.includes('\n')));
assert(ui.reward_stack.controls.filter(c=>!c.region).every(c=>Object.values(c)[0].size[0]<=150));
assert.equal(jobs.size,0);
rewardNotice(p,'item',2,'test:a','史诗甲');
rewardNotice(p,'item',1,'test:a','史诗甲','',true);
advance(75);assert.equal(titles.length,start+4);assert.equal(audio.length,4);assert.equal(audio.at(-1),'apoc.reward.mail');
assert.match(titles.at(-1)[0],/史诗甲.*\+3.*↓1/);
const n=titles.length;
R.getMoneyObjective=()=>null;p.runCommand=()=>({successCount:0});
assert.equal(R.addCoins(p,100).amount,0);advance(80);assert.equal(titles.length,n);
console.log('Crate grant, actual inventory count, pending overflow, failed credit and duplicate protection passed.');

const hold=Function('system',source(daily+'toast.js')+';return holdRewardCards')(system);
const before=titles.length,release=hold(p);
notice(p,2000);notice(p,3,{id:'minecraft:copper_ingot'});
advance(150);assert.equal(titles.length,before);
release();release();advance(70);
assert.equal(titles.length,before+2);assert.match(titles.at(-2)[0],/2,000/);assert.match(titles.at(-1)[0],/铜锭.*\+3/);
assert.equal(jobs.size,0);
console.log('Settlement hold, resume and exactly-once cards passed.');

// Test the actual locker and legacy crate entry points with split overflow.
const parseCard=packet=>{
 const data=packet.replace(/^~rw~\w+~/,'');
 return [data.slice(0,64).trimEnd(),data.slice(64).replace(/§./g,'')];
};
for(const [title] of titles){
 const [texture,text]=parseCard(title);
 assert(texture.startsWith('textures/'));assert(!text.includes('textures/')&&!text.includes('\t'));
}
assert.deepEqual(parseCard(titles[0][0]),['textures/ui/generic_single_coin','金币 +130']);
const br=read('../../backrooms_addon/backrooms_bp/scripts/main.js');
const old=source('../../apocalypse_mobs_addon/apocalypse_mobs_bp/scripts/loot.js');
const ItemStack=class{constructor(typeId,amount){Object.assign(this,{typeId,amount});}};
const drops=[];
p.dimension={id:'backrooms',spawnItem(it){drops.push(it);},playSound(){}};
p.getComponent=()=>({container:{addItem(it){if(it.amount>1)return new ItemStack(it.typeId,1);}}});
const env={s_:ItemStack,tb:system,system,ItemStack,MOB_PROFILES:{},isPvpExcluded:()=>false,
 isInBackroomsBox:()=>true,isTraveling:()=>false,brSafe:f=>f(),brRules:{noise(){}},
 L:{isInLobby:()=>true,getNodeAt:()=>({type:'rare'})},Math:Object.assign(Object.create(Math),{random:()=>0})};
const locker=Function(...Object.keys(env),br.slice(br.indexOf('  const lootedLockers ='),br.indexOf('  rb.afterEvents.itemCompleteUse.subscribe',br.indexOf('  function trySearchLocker(')))+';return trySearchLocker')(...Object.values(env));
const block={typeId:'xp_backrooms:metal_locker',dimension:p.dimension,location:{x:2,y:2,z:3}};
p.onScreenDisplay.setActionBar=()=>{};
let offset=titles.length;
locker(p,block);locker(p,block);advance(160);
const fresh=titles.slice(offset).map(([t])=>parseCard(t));
assert.equal(fresh.length,4);
assert(fresh.some(([k,s])=>k.endsWith('/mutation')&&s.includes('异变源质 +1')));
assert(fresh.some(([k,s])=>k.endsWith('/core_ticket')&&s.includes('游戏券 +2 ↓1')));
assert(fresh.some(([k,s])=>k.endsWith('almond_water_bottle')&&s.includes('杏仁水 +1')));
assert(fresh.some(([k,s])=>k.endsWith('/ump45')&&s.includes('惊心动魄')));
assert.deepEqual(audio.slice(-4),['apoc.reward.mail','apoc.reward.mail','apoc.reward.gold','apoc.reward.supplies']);
const legacy=Function(...Object.keys(env),old+';return LootManager')(...Object.values(env));
offset=titles.length;legacy.rollLoot(p,'medical');advance(160);
assert.deepEqual(titles.slice(offset).map(([t])=>parseCard(t)[0]).sort(),['textures/items/apple_golden','textures/items/bread']);
assert.equal(jobs.size,0);
console.log('Icon field, locker, cooldown, legacy crate and overflow verified.');

// Part cues use item rarity, independent of the chest. Other item groups retain their cues.
const defs=JSON.parse(read('../../apocalypse_ui_addon/apocalypse_ui_rp/sounds/sound_definitions.json')).sound_definitions;
for(const name of ['supplies','part_supplies','mail']){
const cue=defs['apoc.reward.'+name].sounds[0];
assert.equal(readFileSync(new URL('../../apocalypse_ui_addon/apocalypse_ui_rp/'+cue+'.ogg', import.meta.url)).subarray(0,4).toString(),'OggS');
}
for(const [id,style,sound] of [
 ['test_gun:part_barrel','plain','supplies'],['test_gun:part_sewing_kit','green','supplies'],
 ['test_gun:part_kevlar_sheet','blue','mail'],['test_gun:part_armor_plate','blue','mail'],
 ['test_gun:part_heavy_barrel','blue','mail'],['test_gun:part_plasma_core','epic','mail'],
 ['test_gun:part_nano','gold','mail'],['test_gun:part_mutation','myth','mail'],
 ['test_gun:part_exo_core','epic','mail'],['test_gun:part_iit','epic','mail'],
 ['test_gun:part_tech_data','epic','mail'],['test_gun:deagle','blue','supplies'],
 ['vol_arcade:core_ticket','blue','gold']
]){
 const prior=audio.length;
 notice(p,2,{id},false,'rare');notice(p,3,{id},false,'rare');advance(65);
 assert.equal(audio.length,prior+1,id);assert.equal(audio.at(-1),'apoc.reward.'+sound,id);
 assert(titles.at(-1)[0].startsWith('~rw~'+style+'~'),id);
 assert.match(titles.at(-1)[0],/\+5$/);
}
assert.equal(jobs.size,0);
console.log('Part grade, single pickup cues, unchanged non-part cues and merged drops verified.');
