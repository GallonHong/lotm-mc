// One account per player, retained through remounts and slot changes.
// No interval, extra entities, block scans or writes to the damage event's world.
export const BARRIER_HIT_CAP=10;
const FULL=600, REBOOT=300, QUIET=100, COS=Math.cos(70*Math.PI/180);
const banks=new Map();
function restore(bank,tick) {
 if(bank.charge>=FULL)return;
 if(bank.reboot) {
  if(tick<bank.reboot)return;
  bank.charge=FULL;bank.reboot=0;bank.cue='deploy';return;
 }
 const steps=Math.floor((tick-bank.next)/10)+1;
 if(steps>0){bank.charge=Math.min(FULL,bank.charge+steps*20);bank.next+=steps*10;}
}
export function deployBarrier(state,tick) {
 let bank=banks.get(state.player.id);
 if(!bank){bank={charge:FULL,reboot:0,next:0};banks.set(state.player.id,bank);}
 restore(bank,tick);
 state.mount.bank=bank;bank.cue=bank.charge?'deploy':null;bank.last=tick;
}
export function pruneBarriers(tick){
 for(const [id,bank] of banks)if(tick-bank.last>420)banks.delete(id);
}
export function intercept(state,ev,tick) {
 const mount=state?.mount,bank=mount?.bank,p=state?.player;
 if(!bank||tick<mount.readyAt||ev.cancel||!(ev.damage>0)||!p.isSneaking||p.id!==ev.hurtEntity.id)return;
 const source=ev.damageSource;
 const from=source?.damagingEntity || source?.damagingProjectile;
 if(!from||from.id===p.id||!['entityAttack','projectile','entityExplosion','magic','sonicBoom'].includes(source.cause))return;
 const a=from.location,o=p.location,dx=a.x-o.x,dz=a.z-o.z;
 const yaw=p.getRotation().y*Math.PI/180;
 const d=Math.hypot(dx,dz);
 if(d<.001||(-Math.sin(yaw)*dx+Math.cos(yaw)*dz)<COS*d)return;
 restore(bank,tick);
 if(bank.charge<=0)return;
 const absorbed=Math.min(BARRIER_HIT_CAP,bank.charge,ev.damage);
 if(absorbed===ev.damage)ev.cancel=true;
 else ev.damage-=absorbed;
 bank.charge-=absorbed;bank.next=tick+QUIET+10;
 bank.flash=tick+4;
 if(!bank.charge){bank.reboot=tick+REBOOT;bank.cue='rupture';}
 else if(!bank.cue&&tick>=(bank.soundAt??0)){bank.cue='spark';bank.soundAt=tick+6;}
}
export function updateBarrier(state,tick) {
 const m=state.mount,a=m.bank;
 a.last=tick;
 restore(a,tick);
 if(tick<m.readyAt)return;
 const phase=!a.charge?0:a.flash>tick?3:a.charge<=FULL*.3?2:1;
 if(m.phase!==phase){
  try{m.entity.setProperty('test_gun:barrier',phase);m.phase=phase;}catch{}
 }
 if(a.cue){
  try{state.player.dimension.playSound('test_gun.fx_'+a.cue,m.origin,{volume:a.cue==='spark'?.32:.78,pitch:a.cue==='rupture'?.73:1.05});}catch{}
  a.cue=null;
 }
}
export function barrierText(state,tick){
 const a=state.mount.bank;
 const shield=a.reboot?'§c护盾重启 '+Math.ceil((a.reboot-tick)/20)+'秒':(a.charge<=FULL*.3?'§c':'§6')+'战争堡垒 '+a.charge+'/'+FULL;
 return shield;
}
