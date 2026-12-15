import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const feat=f=>read('test_guns_bp/scripts/feature/'+f+'.js');
const code=feat('baizhanEngine');
const slice=code.slice(code.indexOf('world.beforeEvents?.entityHurt?.subscribe'),code.indexOf('system.afterEvents?.scriptEventReceive'));
const player={id:'test',typeId:'minecraft:player',isSneaking:true,selectedSlotIndex:3};
const reload=feat('reload'), gun={id:'test_gun:dbss'};
const mgr=Function('pvpCanOperate','isPvpParticipant','pvpMatch','hasValleyReserve','valleyLoanSlot',
 reload.slice(reload.indexOf('function sameReload'),reload.indexOf(' static isReloading')).replace('export class','class')+'};return ReloadManager')(
 ()=>true,()=>false,()=>null,()=>false,()=>false);
const data={gunId:gun.id,slot:3,currentTick:2,totalTicks:10,matchId:null,participant:false,valley:false,loan:false};
const engine={players:new Map(),same:()=>true};
let hit;
const world={beforeEvents:{entityHurt:{subscribe:cb=>hit=cb}}};
const clock={currentTick:10};
Function('world','ReloadManager','getHeldGun','valid','distance','intercept','system','DamageHandler',slice)
 .call(engine,world,mgr,()=>({gun}),()=>true,()=>0,(_,ev)=>{if(ev.damageSource.cause==='projectile')ev.damage-=10},clock,{guardArenaShot:(_target,_source,value)=>value});
function damage(cause='override',source={id:'other'}){
 const ev={hurtEntity:player,damage:100,damageSource:{cause,damagingEntity:source}};
 hit(ev);return ev.damage;
}
assert.equal(damage(),100);
mgr.reloadingPlayers.set(player.id,data);
assert.equal(damage(),90);
assert.equal(damage('override',player),100);
player.selectedSlotIndex=4;
assert.equal(damage(),100);
player.selectedSlotIndex=3;
data.currentTick=10;
assert.equal(damage(),100);
mgr.reloadingPlayers.clear();
engine.players.set(player.id,{mount:{entity:{},readyAt:11}});
assert.equal(damage(),100);
clock.currentTick++;
assert.equal(damage(),85);
assert.equal(damage('projectile'),76.5);
player.isSneaking=false;
assert.equal(damage(),100);
const clips=JSON.parse(read('test_guns_rp/animations/baizhan.animation.json')).animations;
for(const action of ['draw','inspect']){
 const source=clips['animation.baizhan.'+action];
 const fp=clips['animation.baizhan.fp_'+action];
 assert(!fp.bones.mg_root.position);
 assert.deepEqual(fp.bones.mg_root.rotation,source.bones.mg_root.rotation);
 for(const side of ['rear','support']){
  const arm=clips['animation.baizhan.bz_'+action+'_'+side];
  assert.equal(arm.animation_length,fp.animation_length);
  const poses=Object.values(arm.bones)[0].position;
  assert( Object.values(poses).some(v=>v.some(n=>Math.abs(n)>1)) );
  assert(poses[String(fp.animation_length)].every(n=>n===0));
 }
}
console.log('Action timing, grip return, guard and interrupt tests passed.');
