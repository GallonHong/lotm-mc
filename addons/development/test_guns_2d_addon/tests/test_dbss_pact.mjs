import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS,getGunById} from '../test_guns_bp/scripts/data/guns.js';
import * as pvp from '../test_guns_bp/scripts/feature/utils/pvpRules.js';
const noop=()=>{}, system={currentTick:0,run:f=>f()};
function load(name,cls,env){
 const src=readFileSync(new URL('../test_guns_bp/scripts/feature/'+name+'.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replaceAll('export ','');
 return Function(...Object.keys(env),src+';return '+cls)(...Object.values(env));
}
const Demon=load('possession','Demon',{...pvp,system});
const B=load('bloodPact','BloodPact',{...pvp,system,Demon,EntityDamageCause:{override:1},isProtectedTeammate:(p,e)=>e.friend,dragonBreath:noop,pactTrails:()=>noop,offeringFx:noop,veilAsh:noop,burnEmbers:noop});
const gun=getGunById('test_gun:dbss');
assert.equal(gun.tier,'mythic');
assert.equal(gun.stats.damage,getGunById('test_gun:m1897').stats.damage);
assert.equal(GUNS.length,46);
const props={},messages=[];
function actor(id,hp){
 const h={currentValue:hp,effectiveMax:hp,setCurrentValue(n){this.currentValue=n;}};
 return {id,typeId:'minecraft:zombie',h,dimension:{id:'minecraft:overworld'},isValid:true,
 getComponent:k=>k==='minecraft:health'?h:null,getEffect(){return this.effect;},
 addEffect(k,d,opts){this.effect={duration:d,...opts};},removeEffect(){this.effect=null;},
 matches:({families})=>families.includes('monster'),hasTag:()=>false,getTags:()=>[],
 applyDamage(n){h.currentValue=Math.max(0,h.currentValue-n);return true;}};
}
const p=Object.assign(actor('p',20),{typeId:'minecraft:player',selectedSlotIndex:2,playSound:noop,runCommand:noop,
 setDynamicProperty:(k,v)=>props[k]=v,getDynamicProperty:k=>props[k],setProperty:(k,v)=>props[k]=v,
 sendMessage:s=>messages.push(s),kill(){this.h.currentValue=0;B.observeDeath({deadEntity:this});B.clear(this.id);}});
function fire(e,n=8,ok=true){
 let total=0;
 B.fire(p,gun,g=>{
  for(let i=0;i<n && e.h.currentValue>0;i++){
   const damage=g.pact.multiplier(e)*gun.stats.damage;
   total+=damage;g.pact.apply(e,()=>ok&&e.applyDamage(damage));
  }
 });
 return total;
}
const z=actor('z',100000);
assert.equal(fire(z),24);assert.equal(p.h.currentValue,20);
assert.equal(B.level(p),1);
for(let i=1;i<12;i++)fire(z);
assert.equal(B.level(p),12);
assert.equal(fire(z),600);
assert(GUNS.every(g=>(g.stats?.damage??0)*(g.type==='shotgun'?8:1)<600));
const before=z.h.currentValue;
for(let i=1;i<=80;i++){system.currentTick=i;B.tick(p);}
assert.equal(before-z.h.currentValue,75);
assert.equal(fire({...z,friend:true}),24);
props['test_gun:dbss_awakened']=true;
system.currentTick=300;B.tick(p);assert.equal(B.level(p),11);
assert.equal(props['test_gun:dbss_awakened'],false);
B.reset(p);p.h.currentValue=15;
fire(z,8,false);assert.equal(B.level(p),0);
const x=actor('x',4);fire(x,1);system.currentTick+=20;B.tick(p);
assert.equal(x.h.currentValue,0);assert.equal(p.h.currentValue,19);
p.h.currentValue=1;fire(actor('kill',1));assert.equal(p.h.currentValue,5);
p.h.currentValue=1;fire(z,0);assert.equal(p.h.currentValue,0);
assert.equal(props['test_gun:dbss_debt'],3);
p.h.currentValue=20;B.spawn(p);assert.equal(B.level(p),0);
for(let i=0;i<3;i++)fire(actor('k'+i,1));
assert.equal(B.level(p),12);assert.equal(props['test_gun:dbss_debt'],0);
assert(messages.some(m=>m.includes('契约逆转')));
let ammo=0;
const R=load('reload','ReloadManager',{...pvp,BloodPact:B,EquipmentSlot:{Chest:'Chest'},showAmmoHUD:noop,showReloadingHUD:noop,
 EpicGunPassives:{clearPlayer:noop},valleyLoanSlot:()=>false,hasValleyReserve:()=>false,
 getCurrentAmmo:()=>ammo,setCurrentAmmo:(_,g,n)=>ammo=n,GunVisuals:{reload:noop,reset:noop}});
assert(R.startReload(p,gun));assert(!p.effect);R.cancelReload(p);assert(!p.effect);
assert(R.startReload(p,gun));R.completeReload(p,gun);assert.equal(ammo,2);assert(!p.effect);
ammo=1;p.effect={duration:75,amplifier:1};assert(R.startReload(p,gun));R.cancelReload(p);assert.equal(p.effect.duration,75);p.effect=null;
assert.deepEqual(B.balance(p),{reserve:2,loaded:2});
p.h.currentValue=1;
fire(z,0);fire(z,0);assert.equal(p.h.currentValue,1);
assert.deepEqual(B.balance(p),{reserve:2,loaded:0});
assert(R.startReload(p,gun));
assert.equal(R.reloadingPlayers.get(p.id).totalTicks,18);
assert.equal(props['test_gun:dbss_rite'],1);
R.completeReload(p,gun);
assert.deepEqual(B.balance(p),{reserve:1,loaded:1});
fire(z,0);assert.equal(p.h.currentValue,1);
p.h.currentValue=10;
ammo=0;
assert(R.startReload(p,gun));
assert.equal(R.reloadingPlayers.get(p.id).totalTicks,18);
assert.equal(R.reloadingPlayers.get(p.id).offering.mixed,true);
R.completeReload(p,gun);
assert.deepEqual(B.balance(p),{reserve:0,loaded:1});
assert.equal(p.h.currentValue,5.8);
fire(z,0);fire(z,0);assert.equal(p.h.currentValue,5.8);
ammo=0;
assert(R.startReload(p,gun));
assert.equal(R.reloadingPlayers.get(p.id).totalTicks,30);
assert.equal(props['test_gun:dbss_rite'],0);assert(!p.effect);
R.completeReload(p,gun);
assert.equal(+p.h.currentValue.toFixed(2),1.6);
fire(z,0);assert.equal(+p.h.currentValue.toFixed(2),1.6);
p.h.currentValue=16;ammo=1;
const component=p.getComponent;
p.getComponent=k=>k==='minecraft:equippable'?{getEquipment:()=>({typeId:'test_gun:armor_wasp_rig'})}:component(k);
assert(R.startReload(p,gun));assert.equal(R.reloadingPlayers.get(p.id).totalTicks,24);
R.cancelReload(p);p.getComponent=component;
assert(R.startReload(p,gun));R.cancelReload(p);assert.equal(p.h.currentValue,16);
assert(R.startReload(p,gun));R.completeReload(p,gun);assert.equal(p.h.currentValue,11.8);
ammo=0;p.h.currentValue=3;
assert(R.startReload(p,gun));R.completeReload(p,gun);assert.equal(p.h.currentValue,1);
p.h.currentValue=16;
B.reset(p); // base hit leaves exactly 1 HP for the pending burn
fire(actor('burn',4),1);ammo=0;
assert(R.startReload(p,gun));
system.currentTick+=20;B.tick(p);
R.completeReload(p,gun);
assert.deepEqual(B.balance(p),{reserve:2,loaded:0});
assert.equal(B.inspect(p),0);
props['test_gun:dbss_debt']=1;
assert.equal(B.inspect(p),2);
console.log('Dual rites passed: partial reload, mixed cost, stored blood, delayed kill, inspect.');
console.log('DBSS: 42 guns, 24–600 raw damage, DOT, sacrifice, redemption, debt, free reload and veil passed');
