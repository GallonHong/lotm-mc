import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getGunById} from '../../test_guns_2d_addon/test_guns_bp/scripts/data/guns.js';
import * as rules from '../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/pvpRules.js';
import {PVP_CONFIG as C,marker,inBounds} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {route} from '../sapi_server_bp/scripts/modules/pvp/botRoutes.js';
const src=name=>readFileSync(new URL(name+'.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
const server='../sapi_server_bp/scripts/modules/pvp/',guns='../../test_guns_2d_addon/test_guns_bp/scripts/feature/';
const load=(file,env,ret)=>Function(...Object.keys(env),src(file)+';return '+ret)(...Object.values(env));
const jobs=[],system={currentTick:0,run:f=>system.runTimeout(f,1),runTimeout:(f,n)=>jobs.push([system.currentTick+n,f])};
function tick(n){while(n--){system.currentTick++;for(const j of [...jobs])if(j[0]<=system.currentTick){jobs.splice(jobs.indexOf(j),1);j[1]();}}}
const tags=['pvp:match:t','pvp:participant','pvp:active','pvp:guns_ready','pvp:team:red'];
const props=new Map(),inv={size:36,getItem(i){return this[i];},setItem(i,it){this[i]=it;}};
class ItemStack{constructor(id){this.typeId=id;}setLore(l){this.l=l;}getLore(){return this.l;}}
const m={id:'t',phase:'ACTIVE',players:['P']},sent=[];
const d={id:C.dimension,runCommand:c=>sent.push(c),spawnParticle(){},getBlockFromRay(){},getEntities:()=>[]};
const p={id:'P',dimension:d,hasTag:t=>tags.includes(t),getTags:()=>tags,isValid:()=>true,getDynamicProperty:k=>props.get(k),
 setDynamicProperty:(k,v)=>props.set(k,v),getDynamicPropertyIds:()=>[...props.keys()],getComponent:()=>({container:inv}),playSound(){},onScreenDisplay:{setActionBar(){}}};
const {STATIONS,requestSupply}=load(server+'stations',{system},'{STATIONS,requestSupply}');
const {issueThrowable,throwables}=load(server+'vault',{ItemStack,marker,EquipmentSlot:{}},'{issueThrowable,throwables}');
const apply=load(guns+'pvpIntegration',{...rules,playerById:()=>p,getGunById,getCurrentAmmo:()=>0},'onPvpEvent');
function receive(){const cmd=sent.shift();assert(cmd.startsWith('scriptevent pvp:refill '));apply({id:'pvp:refill',message:cmd.slice(cmd.indexOf('{'))});}
const rifle=getGunById('test_gun:m4a1_holo'),heavy=getGunById('test_gun:mgl');
inv[0]={typeId:rifle.id};inv[1]={typeId:heavy.id};
assert.equal(rules.takeReserve(p,rifle,999),210);assert.equal(rules.takeReserve(p,rifle,1),0);
assert.equal(rules.takeReserve(p,heavy,999),6);
assert.equal(rules.reserveRounds(p,getGunById('test_gun:echo_single')),30);
assert.equal(STATIONS.length,4);
function visit(i){p.location={...STATIONS[i]};requestSupply(m,p,{location:p.location},()=>m,issueThrowable);}
visit(0);tick(4);p.location.x+=10;tick(6);assert.equal(sent.length,0);
visit(0);tick(4);tags.push('pvp:downed');tick(6);tags.pop();assert.equal(sent.length,0);
assert(!src('../sapi_server_bp/scripts/modules/pvp').includes('cancelSupply'));
visit(0);tick(4);p.location.x+=1.5;tick(5);assert.equal(sent.length,0);tick(1);receive();assert.equal(rules.reserveRounds(p,rifle),210);assert.equal(rules.reserveRounds(p,heavy),2);
assert(throwables.includes(inv[4]?.typeId));const old=inv[4];
visit(1);tick(45);assert(!sent.length);tick(755);visit(2);tick(10);receive();assert.equal(inv[4],old);
assert.equal(rules.reserveRounds(p,heavy),4);
apply({id:'pvp:stock',message:JSON.stringify({playerId:'P',matchId:'t'})});
assert.equal(rules.reserveRounds(p,heavy),6);
assert(!issueThrowable(p,'t'));assert(issueThrowable(p,'t',true));assert.notEqual(inv[4],old);
for(const q of [C.red,C.blue,C.points[0],C.points[3]])for(const point of C.points)assert(route(point,q).length>1);
const {smoke,obscured}=load(server+'cover',{system,C,inBounds,marker,RESERVED:[],ORIGIN:[6304,288,6336]},'{smoke,obscured}');
const a={x:6320,y:289,z:6350},b={...a,x:6330};
smoke(d,{...a,x:6325,y:288},m);assert(obscured(a,b));tick(160);assert(!obscured(a,b));
const {stockCap,useUtility,bind}=load(server+'bots',{C,system,tossBot:()=>sent.push('thrown')},'{stockCap,useUtility,bind:s=>arena=s}');
const held=[],actions=[];
const bot={kit:{gun:'test_gun:ak47'},e:{...p,location:a,runCommand(c){held.push(c.split(' ').at(-2));},playAnimation(k){actions.push(k);}},team:'red',utility:'sapi:pvp_flash',utilityAt:0};
bind({m,bots:[bot]});assert.equal(stockCap(bot),315);
assert(useUtility(bot,b,system.currentTick));assert(!useUtility(bot,b,system.currentTick));tick(5);
assert.equal(sent.pop(),'thrown');assert.equal(bot.utility,null);
assert.deepEqual(actions,['animation.sapi.bot_toss']);
assert.deepEqual(held,['sapi:pvp_flash','minecraft:air']);
tick(5);assert.equal(held.at(-1),bot.kit.gun);
console.log('Supply timings, shared cooldown, interruption, ammo caps, respawn, single throwable, routes, smoke and AI OK.');

const ShieldEngine=load(guns+'shieldEngine',{EquipmentSlot:{Head:'head'}},'ShieldEngine');
const flash=load(guns+'pvpIntegration',{...rules,playerById:()=>p,ShieldEngine},'onPvpEvent');
function dummy(id,team,mask=false){
 const set=new Set([...tags.filter(t=>!t.includes('team:')),'pvp:team:'+team]);
 return {id,typeId:'minecraft:player',effects:[],getHeadLocation:()=>b,hasTag:t=>set.has(t),addTag:t=>set.add(t),
  getComponent:()=>({getEquipment:()=>mask?{typeId:'test_gun:armor_mob_mask'}:null}),addEffect(k,t){this.effects.push([k,t]);}};
}
const foe=dummy('enemy','blue'),friend=dummy('ally','red'),mask=dummy('mask','blue',true);
d.getEntities=()=>[foe,friend,mask];
const slots=Object.keys(inv).filter(k=>throwables.includes(inv[k]?.typeId));
assert.equal(slots.length,1);
const slot=slots[0],saved=inv[slot];
assert(!issueThrowable(p,'wrong',true,'sapi:pvp_flash'));
assert(!issueThrowable(p,m.id,true,'sapi:anything'));
assert.equal(inv[slot],saved);
for(const id of throwables){
 assert(issueThrowable(p,m.id,true,id));assert.equal(inv[slot].typeId,id);
 assert(inv[slot].getLore().includes(marker(m.id)));
}
inv[slot]=undefined;assert(!issueThrowable(p,m.id,true,'sapi:pvp_smoke'));inv[slot]=saved;
const flashEvent={id:'pvp:flash',message:JSON.stringify({playerId:'P',matchId:'t',at:{...b,x:b.x-3}})};
d.getBlockFromRay=()=>({});flash(flashEvent);assert.equal(foe.effects.length,0);
d.getBlockFromRay=()=>null;flash(flashEvent);
assert(foe.hasTag('tg_flash_stunned'));assert(foe.effects.some(([k,t])=>k==='blindness'&&t===30));
assert.equal(friend.effects.length+mask.effects.length,0);
console.log('Flash shield effect, occlusion, team and equipment immunity OK.');

// One cast per input, with continuous slot ownership required through release.
const toss=load(server+'cover',{system,C,inBounds,marker,RESERVED:[],ORIGIN:[6304,288,6336]},'throwFrag');
const poses=[];
const caster={...p,selectedSlotIndex:4,playAnimation:name=>poses.push(name),getHeadLocation:()=>a,getViewDirection:()=>({x:1,y:0,z:0})};
inv[4]=new ItemStack('sapi:pvp_flash');inv[4].setLore([marker(m.id)]);
toss(m,caster,()=>true);toss(m,caster,()=>true);tick(1);
caster.selectedSlotIndex=5;tick(1);caster.selectedSlotIndex=4;tick(4);
assert(inv[4]);assert.deepEqual(poses,['animation.sapi.toss','animation.sapi.toss_cancel']);
d.getBlockFromRay=()=>({block:{location:b}});
toss(m,caster,()=>true);tick(4);assert(inv[4]);tick(1);assert(!inv[4]);
assert.equal(sent.filter(cmd=>cmd.startsWith('scriptevent pvp:flash ')).length,1);
const anim=JSON.parse(readFileSync(new URL('../sapi_server_rp/animations/arena_toss.animation.json',import.meta.url))).animations;
for(const item of throwables){
 const draw=anim['animation.sapi.'+item.split(':')[1]+'_draw'];
 assert(draw.animation_length<=.15);
}
assert(anim['animation.sapi.bot_toss'].bones.rightarm);
assert(anim['animation.sapi.toss'].bones.rightArm);
console.log('Toss draw, switch-away cancellation, duplicate events and release timing OK.');

const labels=[],blocks=new Map();
const {installStations,clearStationLabels}=load(server+'stations',{system},'{installStations,clearStationLabels}');
const mock={getBlock({x,y,z}){const key=[x,y,z].join();if(!blocks.has(key))blocks.set(key,{isAir:true,setType(id){this.typeId=id;this.isAir=false;}});return blocks.get(key);},
 getEntities:({location:q})=>labels.filter(e=>e.location.x===q.x&&e.location.z===q.z),
 spawnEntity(type,location){const e={location,addTag(){},triggerEvent(k){assert.equal(k,'sapi:mark_depot');},remove(){labels.splice(labels.indexOf(this),1);}};labels.push(e);return e;}};
installStations(mock);installStations(mock);assert.equal(blocks.size,16);assert.equal(labels.length,4);
assert(labels.every(e=>e.nameTag.includes('弹药补给箱')&&e.nameTag.includes('右键或点按 · 0.5 秒')&&e.location.y>290));clearStationLabels(mock);assert(!labels.length);

// A normal stack consumes one; match copies cannot be spent in the overworld.
const field=load(server+'cover',{system,C,inBounds,marker,RESERVED:[],ORIGIN:[6304,288,6336]},'{throwFrag,tossBot}');
let count=0;
const wild={x:2000,y:50,z:2000};
const target={typeId:'apoc:infected_basic',location:wild,getHeadLocation:()=>wild,applyDamage(){count++;}};
const fieldDim={...d,getEntities:()=>[target,{...target,typeId:'minecraft:player'}],getBlockFromRay:()=>({block:{location:wild}})};
const explorer={...caster,dimension:fieldDim,id:'explorer',location:wild,getGameMode:()=>'survival',hasTag:()=>false,getHeadLocation:()=>wild};
const ordinary=new ItemStack('sapi:pvp_frag');ordinary.amount=4;ordinary.setLore([]);
field.throwFrag(null,explorer,()=>true,()=>true);tick(5);assert.equal(count,0);
inv[4]=ordinary;
field.throwFrag(null,explorer,()=>false,()=>false);tick(5);assert.equal(ordinary.amount,4);
field.throwFrag(null,explorer,()=>true,()=>true);tick(5);
assert.equal(ordinary.amount,3);assert.equal(count,1);
const flashStack=new ItemStack('sapi:pvp_flash');flashStack.amount=1;flashStack.setLore([]);inv[4]=flashStack;
field.throwFrag(null,explorer,()=>true,()=>true);tick(5);assert.equal(inv[4],flashStack);
tick(95);field.throwFrag(null,explorer,()=>true,()=>true);tick(5);
assert(!inv[4]);assert(sent.pop().startsWith('scriptevent pvp:field_flash'));
const actualBot={...caster,id:'bot01',typeId:'apoc:pvp_bot',hasTag:k=>k==='pvp:bot'||tags.includes(k)};
field.tossBot(m,actualBot,()=>true,'sapi:pvp_flash',b);
assert(sent.pop().includes('"bot":true'));
console.log('Field charges, match isolation, shared cooldown and bot flight passed.');
