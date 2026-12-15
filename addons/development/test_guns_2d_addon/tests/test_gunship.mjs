import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const src=read('test_guns_bp/scripts/feature/gunship.js');
let tick=0,damage=0,cameras=0,cleared=0,removed=0,roof=64,effect,wall=false;
const system={get currentTick(){return tick}};
const api={system,DamageHandler:{handleHit(){damage++}},pvpCanAttack:()=>true,isCombatDowned:()=>false,
 isPvpParticipant:()=>false,isProtectedTeammate:(p,e)=>e.friend,drawBaizhanTracer(){},
 clipSegment:(dim,a,b)=>a.y>80?{location:{x:0,y:65,z:0},reason:'collision'}:{blocked:wall}};
const ship=Function(...Object.keys(api),src.replace(/^import .*$/gm,'').replace('export const','const')+';return Gunship')(...Object.values(api));
const tags=new Set(),props=new Map();
const enemy={typeId:'apoc_boss:abomination',isValid:true,id:'other',hasTag:()=>false,getComponent:id=>id==='minecraft:health'?{currentValue:100}:undefined,location:{x:1,y:65,z:0},getHeadLocation(){return {...this.location,y:68}}};
const dim={id:'minecraft:overworld',getTopmostBlock:()=>({location:{y:roof}}),
 spawnEntity(id){assert.equal(id,'test_gun:gunship');return {isValid:true,teleport(){},remove(){removed++}}},
 getEntities(){return [enemy,{...enemy,friend:true},{...enemy,typeId:'minecraft:player'}]}};
const p={id:'p',dimension:dim,location:{x:0,y:65,z:0},getRotation:()=>({x:0,y:0}),getHeadLocation:()=>({y:66.62}),
 camera:{setCamera(){cameras++},clear(){cleared++}},addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),hasTag:t=>tags.has(t),
 getDynamicProperty:t=>props.get(t),setDynamicProperty:(t,x)=>props.set(t,x),
 getEffect:()=>effect,addEffect:(id,duration,opts)=>{assert.equal(id,'absorption');effect={duration,...opts}},removeEffect:()=>effect=undefined};
const s={player:p,gun:{stats:{}}};
const advance=to=>{while(tick<to){tick++;if(effect&&!--effect.duration)effect=undefined;ship.tick(s,()=>{})}};
roof=80;ship.start(s);assert(!s.air);assert.equal(ship.cooldown(p),0);
roof=64;ship.start(s);assert(s.air);assert.equal(effect.amplifier,4);assert.equal(effect.duration,600);
assert.equal(s.air.end,600);assert(ship.cooldown(p)>298);
advance(20);assert.equal(damage,0);
ship.fire(s);ship.fire(s);advance(28);assert.equal(damage,1);
wall=true;advance(46);ship.fire(s);advance(54);assert.equal(damage,1);
advance(600);assert(!s.air);assert.equal(removed,1);assert.equal(cleared,1);assert.equal(effect,undefined);
ship.start(s);assert(!s.air);
props.clear();ship.start(s);ship.stop(s);assert.equal(effect,undefined);assert(!tags.size);
props.clear();effect={duration:1200,amplifier:6};ship.start(s);ship.stop(s);assert.equal(effect.amplifier,6);
// Automatic cannon, real survival opponent, protected teammate, cockpit and loss of the aircraft.
props.clear();effect=undefined;wall=false;damage=0;
const sounds=[],messages=[];
p.typeId='minecraft:player';p.playSound=(id,opts)=>sounds.push([id,opts]);
p.sendMessage=text=>messages.push(text);
const opponent={...enemy,id:'otherPlayer',typeId:'minecraft:player',getGameMode:()=>'survival'};
dim.getEntities=()=>[opponent,{...opponent,id:'ally',friend:true},{...opponent,id:'observer',getGameMode:()=>'spectator'},p];
ship.start(s);assert(s.air);const aircraft=s.air.plane;
let hull=420;aircraft.getComponent=()=>({currentValue:hull});
s.trigger=true;s.triggerUntil=tick+20;
const hud=[];
for(let i=0;i<12;i++){tick++;effect.duration--;ship.tick(s,(_,text)=>hud.push(text));}
assert.equal(damage,3);
assert.equal(sounds.filter(([id,opts])=>id==='test_gun.gunship_cannon'&&opts.location.y>80).length,3);
assert(hud.some(t=>t.includes('机载机关炮')&&t.includes('420/420')));
s.trigger=false;advance(tick+8);assert.equal(damage,3);
hull=0;advance(tick+4);assert(!s.air);assert.equal(effect,undefined);assert(!tags.size);
assert(messages.some(t=>t.includes('击落')));
// Moving the body does not end the view. Downward queries reach the world floor,
// while an unloaded/empty ray cannot generate a shell or a false range alert.
props.clear();effect=undefined;damage=0;dim.heightRange={min:-64,max:320};
let traceEnd,loaded=false;
const api2={...api,clipSegment:(dim,a,b)=>{
 if(a.y<80)return {blocked:false};
 traceEnd=b;return loaded?{location:{x:0,y:65,z:0},reason:'collision'}:{reason:'unavailable'};
}};
const ship2=Function(...Object.keys(api2),src.replace(/^import .*$/gm,'').replace('export const','const')+';return Gunship')(...Object.values(api2));
ship2.start(s);assert(s.air);p.location.x=45;
const run2=n=>{while(n--){tick++;ship2.tick(s,(_,m)=>{assert(!m.includes('超出范围'))})}};
run2(4);assert(s.air);ship2.fire(s);assert.equal(s.air.shells.length,0);
assert(Math.abs(traceEnd.y+64)<.001);
loaded=true;
const villager={...enemy,typeId:'minecraft:villager'};
dim.getEntities=()=>[villager,{...villager,typeId:'minecraft:villager_v2'},
 {...villager,typeId:'minecraft:cow',matches:()=>true,getComponent:id=>id==='minecraft:health'?{currentValue:10}:undefined},
 {...villager,hasTag:id=>id==='daily_managed_npc'},{...villager,getTags:()=>['daily_merchant_supplies']},
 {...villager,typeId:'minecraft:wandering_trader',hasTag:id=>id==='vendor'},{...villager,getComponent:()=>({isTamed:true})},
 {...villager,friend:true}];
run2(4);ship2.fire(s);run2(2);assert.equal(damage,3);
const neutral={...villager,typeId:'custom:neutral_flyer',id:'flyer'};
dim.getEntitiesFromRay=()=>[{entity:neutral,distance:8}];
dim.getEntities=()=>[neutral];
run2(4);ship2.fire(s);assert.equal(damage,4);run2(2);assert.equal(damage,4);
dim.getEntitiesFromRay=()=>[{entity:neutral,distance:100}];dim.getEntities=()=>[];
run2(4);ship2.fire(s);run2(2);assert.equal(damage,4);
dim.id='minecraft:nether';run2(1);assert(!s.air);assert(!tags.size);dim.id='minecraft:overworld';
// Neither status wording nor another weapon's hit text can turn the reticle on.
const ui=read('test_guns_bp/scripts/feature/ui.js');
const show=Function('hudApi',ui.slice(ui.indexOf('const vitals ='),ui.indexOf('export function getWeaponDurability')).replaceAll('export ','')+';return {showAmmoActionBar,vitals}')({system});
let packet='';p.onScreenDisplay={setActionBar:text=>packet=text};
for(const header of ['', '【弹药栏】~V~']){
 show.vitals.set(p.id,{header});
 show.showAmmoActionBar(p,'§b机载机关炮 §c命中');assert(!packet.includes('~AIR~'));
 show.showAmmoActionBar(p,'炮艇',{hitUntil:tick});assert(!packet.includes('~AIR~'));
 show.showAmmoActionBar(p,'炮艇',{hitUntil:tick+1});assert(!packet.includes('~AIR~'));
 show.showAmmoActionBar(p,'');assert(!packet.includes('~AIR~'));
}
assert(!src.includes('runInterval'));
const burst=Function(...Object.keys(api),src.replace(/^import .*$/gm,'').replace('export const','const')+';return burst')(...Object.values(api));
const impacts=[];
api.DamageHandler.handleHit=(_,p,e,g)=>impacts.push([e.id,g.stats.damage]);
const edge={...enemy,id:'edge',location:{x:4,y:65,z:0}};
const target={...enemy,id:'direct'};
dim.getEntities=q=>{assert.equal(q.maxDistance,4.5);return [target,enemy,edge,{...edge,id:'ally',friend:true}]};
wall=false;
burst(p,s.gun,{x:0,y:65,z:0},{plane:{id:'plane'},shots:2},'direct');
assert.deepEqual(impacts.map(x=>x[0]),['other','edge']);
assert(impacts[0][1]>impacts[1][1]&&impacts[1][1]>0);
assert(!read('test_guns_bp/scripts/feature/guts.js').match(/function impact[^]*?effect\(p,[^\n]*ring[^]*?export const Guts/));
for(const path of ['test_guns_rp/entity/player.entity.json','../apocalypse_test_guns_pose_compatibility/entity/player.entity.json']){
 const vars=JSON.parse(read(path))['minecraft:client_entity'].description.scripts.pre_animation;
 const expr=vars.find(x=>x.startsWith('v.de_one_hand ='));
 const one=Function('v','q',expr+'return v.de_one_hand;');
 for(const kind of [0,1,2,5])assert.equal(one({is_first_person:true,is_holding_pistol:true,tg3d_hand_valid:true,tg3d_gun:10,tg3d_kind:kind},{is_item_name_any:()=>true}),0);
}
console.log('Gunship manual input, cooldown, cover, ownership, temporary HP, expiry and pistol pose passed');
