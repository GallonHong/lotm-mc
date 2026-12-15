import { system } from "@minecraft/server";

// Short, player-local one-shots. No new timers, looping tracks or global stops.
// [tick, sound, volume, pitch, east, south, height above listener]
const wind = "test_gun.star_wind";
const power = "xp_backrooms:switches.on";
const drip = "drip.water.pointed_dripstone";
const fire = "block.campfire.crackle";
const pulse = "mob.warden.heartbeat";
const paper = "item.book.page_turn";
const click = "random.lever_click";
const squelch = "random.fizz";
const signal = "note.bit";
const keys = "hit.chain";
const boot = "step.gravel";
const rain = "ambient.weather.rain";
const scenes = {
 crash: [
  [150,squelch,.15,1.28,1,-1],[180,"random.glass",.34,.77,-3,1],[190,"fall.gravel",.47,.78,2,2],
  [200,"hit.wood",.62,.85,-2,1],
  [210,"hit.wood",.56,.92,-2,1],[232,"hit.wood",.54,.85,-2,1],
  [245,pulse,.37,.8],[290,wind,.25,.75,3,-2],
  [355,"hit.wood",.48,.81,5,-2],[375,"hit.wood",.43,.82,5,-2]
 ],
 convoy: [[20,keys,.32,1.25,1,0],[60,squelch,.19,1.34],[80,click,.24,.79],[150,"armor.equip_leather",.38,.84]],
 clinic: [[10,paper,.53,1],[90,click,.32,1],[100,squelch,.14,1.45],[110,signal,.14,1.3],[205,click,.2,.8],[300,squelch,.12,1.5]],
 workshop: [[20,"block.lantern.hit",.28,.82],[185,"hit.wood",.25,.65],[320,wind,.23,.67,-4,-2],[370,boot,.43,.8,-5,-1],[460,"dig.gravel",.36,.92,-4,1]],
 camp: [[10,keys,.5,1.35],[90,fire,.37,.87,-3,-1],[155,"armor.equip_leather",.27,1.13],[295,"block.lantern.hit",.23,1.34],[380,"random.chestclosed",.26,.89,4,1]],
 market: [[10,"open.iron_door",.4,.78,-2,1],[65,"hit.chain",.4,1.21,-3,2],[135,signal,.15,1.16,-4,0],[200,boot,.43,.73,4,0]],
 patrol: [[0,squelch,.18,1.4],[10,signal,.19,1.24],[75,click,.3,.8],[135,boot,.46,.96,-4,2],[145,boot,.47,.86,-3,2]],
 school: [[10,signal,.16,1.18,2,-2,2],[20,signal,.16,1.18,2,-2,2],[90,squelch,.13,1.5],[165,rain,.31,.85,2,-3,2],[230,"ambient.weather.thunder",.19,.8,5,0,4]],
 cabin: [[0,"fire.ignite",.46,1.1,-1,1],[40,fire,.5,.91,-1,1],[105,"mob.parrot.idle",.31,1.1,4,-3,2],
  [125,"block.lantern.hit",.22,1.24],[200,fire,.38,.76,-1,1],[285,"mob.parrot.idle",.26,.98,-4,-2,2],
  [355,"armor.equip_leather",.32,.86],[410,fire,.33,.89,-1,1],[450,"mob.parrot.idle",.23,1.12,4,-3,2]],
 // The guide owns the distant siren and the gate explosion. Leave room for their tails.
 mist: [],
 anomaly: [[0,power,.46,.73,1,2,2],[10,squelch,.1,.52,1,2,2],
  [40,signal,.26,1.18,2,0],[50,signal,.26,1.18,2,0],[70,"note.bell",.28,.59,2,0],
  [155,drip,.55,.72,2,1],[185,paper,.48,.76,3,0],[255,"xp_backrooms:switches.off",.54,.85,1,2,2],[305,boot,.38,.74,4,-2]],
 garage: [[0,click,.31,1.2],[15,squelch,.15,1.4],[80,keys,.4,1.27],[160,"armor.equip_leather",.35,.8]],
 warehouse: [[10,paper,.44,.94],[40,signal,.18,.88],[55,signal,.15,1.3],[175,squelch,.16,1.5],[265,click,.24,.79]],
 wreck: [[0,"test_gun.flyby_engine",.62,1,-5,0,6],[45,keys,.44,.87],[55,wind,.42,.86,0,1,6],[110,"armor.equip_leather",.38,.72],[150,"fall.stone",.63,.71],[160,keys,.47,.81]],
 tower: [[0,squelch,.16,1.25],[10,signal,.18,1.24],[100,wind,.28,.77,3,0,2],[170,squelch,.14,1.5],[255,click,.23,.9],[315,wind,.19,.71,-3,0,2]],
 gate: [[0,power,.5,.8],[20,"tile.piston.out",.43,.56,0,3],[50,"tile.piston.in",.33,.62,0,3],
  [120,squelch,.13,1.32],[295,click,.35,.7,0,2],[315,click,.32,.67,0,2],
  [420,"armor.equip_leather",.47,.79],[455,pulse,.28,.87],[515,pulse,.23,.81],
  [705,wind,.18,.62,3,1],[770,fire,.33,.89,-1,1],[800,"mob.parrot.idle",.23,.78,2,0],[845,"step.wood",.21,.83],[880,pulse,.38,.76],[945,"block.lantern.hit",.18,1.24],[1180,keys,.44,.66,0,3],[1250,boot,.46,.9,0,2]],
 boss: [[0,click,.31,.86],[15,squelch,.17,1.4],[40,signal,.14,.78],[235,squelch,.11,1.27],[255,click,.21,.78]],
 evacRun:[[0,"step.gravel",.45,.66,4,0],[10,"mob.zombie.say",.42,.65,6,2],[20,"mob.zombie.say",.57,.87,6,-3],
  [30,"fall.gravel",.57,.56,4,0],[40,"mob.zombie.say",.63,.54,4,1],
  [50,"test_gun.flyby_engine",.64,1,-4,0,5],[60,"test_gun.flyby_radio",.42,1],[70,squelch,.21,.86],
  [80,"test_gun.flyby_strafe",.63,1],[90,"test_gun.flyby_impact",.44,1,5,2],
  [110,"test_gun.flyby_impact",.46,.87,6,-2],[130,"test_gun.flyby_impact",.4,.77,7,0],
  [150,"ab_ve.truck.engine",.4,.83,-3,2],[170,"random.door_open",.4,.8]],
 extract: [[0,"open.iron_door",.39,.81,-2,1],[30,"step.wood",.34,.83,-2,1],[50,"step.wood",.28,.93,-3,1],
  [165,"block.lantern.hit",.19,1.24],[220,paper,.43,.86,-2,0],[285,"close.iron_door",.34,.81,-3,1]]
};

// Between cutscenes: sparse, alternating sides, quiet under live combat.
const beds = [null,[wind,boot],["fire.fire",keys],[drip,"block.lantern.hit"],[keys,wind],
 [fire,"step.grass"],["step.wood",keys],[wind,boot],[drip,rain],[rain,"mob.parrot.idle"],
 [rain,drip],[drip,keys],["liquid.water",wind],[keys,"step.stone"],["fire.fire",wind],
 [wind,keys],[keys,"fall.gravel"],[drip,"step.stone"],[wind,"mob.parrot.idle"]];
const actions = {
 switch:[power,.5,1], paper:[paper,.55,1], radio:[squelch,.18,1.35]
};
const errands = {
 zhou:[keys,.46,1.32], suhe:["armor.equip_leather",.35,1],
 xiaoman:[paper,.42,1.1], aqi:["random.chestclosed",.31,1]
};
const restSounds={radio:[squelch,.21,1.14],kneel:[click,.36,.76],hurt:["armor.equip_leather",.36,.85]};
// Camp details stay at the hearth and workshop. The street bed follows the listener.
const campBed=[
 [fire,.46,.91,107.5,1.7,21.5],[keys,.36,1.21,110.5,2,15.5],
 ["mob.wolf.bark",.18,.87,101,2,10],[fire,.39,1.14,107.5,1.7,21.5],
 ["block.lantern.hit",.27,.79,110.5,2,15.5],["step.grass",.26,.81,105,1,13]
];
const streetBed=[[wind,.26,.78],[drip,.25,1.13],["hit.wood",.21,.58],["mob.cat.meow",.14,.93],[wind,.22,.96],["step.gravel",.19,.72]];
function nearby(p,at,id,volume,pitch){
 if(!at)return;
 const v=p.location;
 if(Math.hypot(at.x-v.x,at.y-v.y,at.z-v.z)>15)return;
 sound(p,id,volume,pitch,at.x-v.x,at.z-v.z,at.y-v.y-1.5);
}
function exploreAudio(i,s,p,a,d,now){
 if(d.leaving)return;
 if(d.restCue){
  const cue=restSounds[d.restCue];
  d.restCue=undefined;
  if(cue && now<d.restCueUntil && i.guide?.rest){
   const {x,y,z}=i.guide.rest.at;
   nearby(p,{x,y:y+1.2,z},...cue);
   return;
  }
 }
 if(now<a.next)return;
 const n=a.index++;
 a.next=now+100+(n*31)%83;
 if(s.campTalk){
  const o=i.slot?.origin;
  if(!o)return;
  const [id,volume,pitch,x,y,z]=campBed[n%campBed.length];
  nearby(p,{x:o.x+x,y:o.y+y,z:o.z+z},id,volume,pitch);
 }else sound(p,...streetBed[n%streetBed.length],n%2?4:-4,3,1);
}
function sound(p,id,volume,pitch,x=0,z=0,y=0) {
 try {
  const options={volume,pitch};
  if(x||z||y){
   const at=p.location;
   options.location={x:at.x+x,y:at.y+1.5+y,z:at.z+z};
  }
  p.playSound(id,options);
 } catch { /* A disconnected player cannot block story progression. */ }
}
function play(i,s,p) {
 const a=i.valleyAudio,d=i.stageData,now=system.currentTick;
 if(!a||a.data!==d||a.stage!==s||a.last===now)return;
 a.last=now;
 const t=now-a.start;
 if(s.scene){
  const cues=scenes[s.scene];
  if(!cues)return;
  let cue;
  while(a.index<cues.length && s.cueTick(cues[a.index][0])<=t)cue=cues[a.index++];
  // A stalled server must not play the entire missed sequence at once.
  if(cue && t-s.cueTick(cue[0])<15)sound(p,...cue.slice(1));
  return;
 }
 if(s.chapter===10 && !d.cue){
  if(now>=a.next){sound(p,drip,.29,.85,2,1);a.next=now+95;}
  return;
 }
 if(d.cue){
  const action=actions[d.cue];
  if(action){d.cue=undefined;sound(p,...action);return;}
 }
 if(s.campTalk && d.talks){
  a.heard??={};
  for(const key in d.talks)if(d.talks[key] && !a.heard[key] && errands[key]){
   a.heard[key]=true;
   sound(p,...errands[key]);
   return;
  }
 }
 if(s.campTalk || s.explore==="street")return exploreAudio(i,s,p,a,d,now);
 if(s.craft && d.crafted && !a.crafted){
  a.crafted=true;
  sound(p,"block.lantern.hit",.38,1.35);
  return;
 }
 if(s.type==="defend" && d.spawnedWaves?.length>a.wave){
  a.wave=d.spawnedWaves.length;
  const left=s.waves?.[a.wave-1]?.groups?.[0]?.spawnPoint?.endsWith("_left");
  sound(p,a.wave>2?"fall.stone":"fall.gravel",.53,.84,left?-5:5,2);
  a.next=now+95;
  return;
 }
 if(d.holdStart!==undefined){
  const beat=Math.floor((now-d.holdStart)/30);
  if(a.hold!==d.holdStart||a.beat!==beat){
   a.hold=d.holdStart;
   a.beat=beat;
   if(s.rescue)sound(p,beat===0?"armor.equip_leather":pulse,.29,.84+beat*.08);
   else if(s.inspectBike)sound(p,beat%2?keys:click,.36,.86+beat*.1);
   else if(s.evac)sound(p,signal,.15,.68+beat*.15);
  }
  return;
 }
 if(now<a.next)return;
 const side=a.index%2?1:-1;
 a.next=now+118+(a.index*37+s.chapter*13)%69;
 const id=beds[s.chapter]?.[a.index++%2];
 const combat=s.type==="eliminate" || s.type==="defend" || s.type==="boss";
 if(id)sound(p,id,combat ? .19 : .32,.79+(a.index%4)*.08,side*4,2,1);
}
export const ValleyAudio = {
 begin(i,s,p){
  if(!p||!i.stageData||i.valleyAudio?.data===i.stageData)return;
  const start=i.stageData.startedTick??system.currentTick;
  i.valleyAudio={stage:s,data:i.stageData,start,index:0,wave:0,next:start+(s.chapter===17?100:40)};
  play(i,s,p);
 },
 tick:play,
 stop(i){delete i.valleyAudio;}
};
