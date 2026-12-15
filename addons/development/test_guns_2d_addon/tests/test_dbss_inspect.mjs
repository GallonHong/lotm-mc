import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS,getGunById} from '../test_guns_bp/scripts/data/guns.js';
const src=f=>readFileSync(new URL('../test_guns_bp/scripts/'+f+'.js',import.meta.url),'utf8');
const gun=getGunById('test_gun:dbss'),system={currentTick:10,run:fn=>jobs.push(fn)},noop=()=>{};
const visuals=Function('system','GUNS',src('feature/gunVisuals').replace(/^import .*$/gm,'').replaceAll('export ','')+';return GunVisuals')(system,GUNS);
let swing,block,ammo=2,rite=0,level=0,reloads=0,pending,casts=0;
const props={},p={id:'p',isValid:true,typeId:'minecraft:player',isSneaking:false,selectedSlotIndex:3,playSound:noop,runCommand:noop,
 getComponent:()=>({getEquipment:()=>({typeId:gun.id})}),setProperty:(k,v)=>props[k]=v,getProperty:k=>props[k]};
const jobs=[];function tick(){system.currentTick++;for(const f of jobs.splice(0))f();}
const ctrl={isPvpParticipant:()=>false,system,getGunById,world:{afterEvents:{}},getHeldGun:()=>({gun}),GunVisuals:visuals,
 BloodPact:{casting:()=>pending,beginCast:()=>{casts++;pending={ticks:30};return '';},inspect:()=>rite,level:()=>level},Demon:{live:()=>false,cooldown:()=>0},pvpWeaponAllowed:()=>true,Heavy:{supports:()=>false},
 getCurrentAmmo:()=>ammo,pvpCanAttack:()=>true,ReloadManager:{isReloading:()=>false},
 SkillManager:{isOverdriveActive:()=>false},ShootManager:{playerShooting:new Map(),setTriggerState:noop},showAmmoHUD:noop,
 preparedSkillWeapons:new Set(),startWeaponReload:()=>++reloads,
 subscribeAfter:(_,n,f)=>{if(n==='playerSwingStart')swing=f;if(n==='entityHitBlock')block=f;return true;}};
const s=src('main'), body=s.slice(s.indexOf(' leftClickGun(player, gun) {'),s.indexOf('  // 1.2'));
const C=Function(...Object.keys(ctrl),'return class {preparedSkills=new Map();'+body+'}}')(...Object.values(ctrl));
new C().registerEvents();
const action=()=>props['test_gun:visual_action'];
for(const [r,n] of [[0,0],[0,12],[2,0],[2,12]]){
 rite=r;level=n;props['test_gun:blood_pact']=n;
 swing({player:p,heldItemStack:{typeId:gun.id},swingSource:'Attack'});
 const first=action();
 assert.equal(first%64,24);assert.equal((first>>6)&7,5);
 assert.equal(((first>>9)&255)*2,r?120:n===12?160:144);
 block({damagingEntity:p});assert.equal(action(),first);
 visuals.cancelInspect(p);tick();tick();
 block({damagingEntity:p});tick();assert.equal((action()>>6)&7,5);
 visuals.cancelInspect(p);system.currentTick++;
}
props['test_gun:blood_pact']=12;
const sounds=[],stops=[];
p.playSound=s=>sounds.push(s);p.runCommand=s=>stops.push(s);
visuals.inspect(p,gun,2,0);
assert.equal(sounds.at(-1),'test_gun.dbss_judgement');
system.currentTick+=80;visuals.cancelInspect(p);
assert(!props['test_gun:dbss_awakened']);assert(stops.includes('stopsound @s test_gun.dbss_judgement'));
visuals.inspect(p,gun,2,0);system.currentTick+=159;visuals.updateInspect(p,gun.id);
assert(!props['test_gun:dbss_awakened']);system.currentTick++;visuals.updateInspect(p,gun.id);
assert.equal(props['test_gun:dbss_awakened'],true);
props['test_gun:dbss_awakened']=false;
visuals.inspect(p,gun,2,0);props['test_gun:blood_pact']=11;system.currentTick+=160;visuals.updateInspect(p,gun.id);
assert(!props['test_gun:dbss_awakened']);
ammo=1;block({damagingEntity:p});assert.equal(reloads,0);
swing({player:p,heldItemStack:{typeId:gun.id},swingSource:'Mine'});assert.equal(reloads,1);
p.isSneaking=true;tick();tick();
block({damagingEntity:p});tick();
assert.equal(action()%64,24);assert.equal((action()>>6)&7,6);assert.equal((action()>>9)&255,30);
swing({player:p,heldItemStack:{typeId:gun.id},swingSource:'Attack'});
assert.equal(casts,1);
console.log('DBSS: ritual fallback, swing, block fallback, 3 inspections, packet timing, duplicate and reload guards passed');
