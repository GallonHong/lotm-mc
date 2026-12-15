import {world,system,MolangVariableMap} from "@minecraft/server";
import {onlinePlayers} from "../runtime/online.js";
import {SeasonManager} from "./SeasonManager.js";
import {TemperatureManager} from "../temperature/TemperatureManager.js";
import {BUDGETS,Habitat,windAt,biome,landKind,hash} from "./Habitat.js";

const FIELD="apoc_life:field_quality";
const limits=BUDGETS, map=new Habitat(), observers=new Map(), hazards=new Map();
const offsets=[[0,0],[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1],
 [2,0],[0,2],[-2,0],[0,-2],[2,1],[-2,-1],[-1,2],[1,-2],[2,-1],[-2,1],[1,2],[-1,-2],[2,2],[-2,-2],[2,-2],[-2,2]];
const invalidTags=["pvp:participant","pvp:admission","weekly:participant","weekly:admission","daily_in_dungeon","apoc:downed","test_gun:air_view","daily_valley_camera"];
const seasons=["spring","summer","fall","winter"];
const near2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const at=(p,h=0)=>({x:p.x,y:p.y+h,z:p.z});
const rand=Math.random;
const period=(a,b)=>a+Math.floor(rand()*(b-a));
let quality="normal",tick=0,weather=0,wetUntil=0,cursor=0,handle,terrainNext=0,started=false;
let now,season,night,dawn,daylight,frame;
function eligible(p){
 try{return p?.isValid && p.dimension.id==="minecraft:overworld" && !invalidTags.some(t=>p.hasTag(t))
  && String(p.getGameMode?.()).toLowerCase()!=="spectator";}catch{return false;}
}
function changeWeather(value){
 const s=String(value).toLowerCase(),next=s.includes("thunder")?2:s.includes("rain")?1:0;
 if(weather && !next)wetUntil=system.currentTick+680;
 weather=next;
}
function climate(x,z){
 // Blend the last two days of a season into the next on a stable patch hash.
 const chance=season.dayInSeason===7 ? .48:season.dayInSeason===6 ? .19:0;
 return chance && hash(Math.floor(x/8),Math.floor(z/8))<chance?
  seasons[(seasons.indexOf(season.id)+1)%4]:season.id;
}
function fx(name,p,values){
 if(frame.fx<=0 || !Number.isFinite(p.y))return false;
 frame.fx--;
 try{
  if(!values){map.dim.spawnParticle("apoc_life:field_"+name,at(p));return true;}
  const vars=new MolangVariableMap();
  for(const k in values)vars.setFloat((name==="ray"?"sr_":"br_")+k,values[k]);
  map.dim.spawnParticle("apoc_life:field_"+name,at(p),vars);
  return true;
 }catch{return false;}
}
function sound(player,s,name,origin,volume,track="detail",delay=72){
 if(frame.sounds<=0 || tick<(s[track]||0))return;
 frame.sounds--;s[track]=tick+delay;
 try{player.playSound("apoc_life.field."+name,{location:at(origin),volume,pitch:.96+rand()*.08});}catch{}
}
function outdoorWeather(state){
 return Math.max(weather,(hazards.get(state.name)||0)>tick?1:0);
}
function wind(p,state){
 return windAt(p.x,p.z,tick,season.id,outdoorWeather(state));
}
function isCold(region,id){return id==="winter" || (region==="alpine" && id!=="summer");}
function sceneSound(player,s){
 const site=s.site,p=player.location;
 if(!s.inside && weather===2 && tick>=(s.thunder||0))
  sound(player,s,"thunder_far",p,.21,"thunder",period(360,720));
 if(!s.inside && s.seaUntil>tick && !night && !weather && rand()<.035)
  sound(player,s,"gull",s.beach,.28,"gull",period(420,800));
 if(tick<(s.bed||0))return;
 const cold=isCold(s.region,season.id),w=wind(p,s);
 let key,pos=p,gain=.22;
 if(s.inside){
  if(s.depth>9){
   key=rand()<.5?"cave_draft":"cave_water_far";gain=.14;
   if(rand()<.18)sound(player,s,"cave_gravel",p,.09,"cave",540);
  }
  else if(weather){key="bed_rain_leaves";gain=.09;}
  else if(s.region==="arid"&&w.strength>.7){key="sandstorm_muffled";gain=.12;}
  else return;
 }else if(s.seaUntil>tick){
  key="bed_sea";pos=s.beach;gain=.32;
 }else if(weather&&!cold){key="bed_rain_leaves";gain=site==="tree" ? .33:.17;}
 else if(cold){key=w.strength>.72?"whistle":"wind_bed";gain=.19;}
 else if(s.region==="arid"){key=w.strength>.8?"sandstorm_roar":"wind_bed";}
 else if(s.region==="marsh"){key="bed_swamp";}
 else if(s.waterUntil>tick&&s.region==="forest"){key="river";pos=s.water;}
 else if(night && (season.id==="summer"||season.id==="spring"))key=season.id==="summer"?"bed_insects":"bed_crickets";
 else if(!night && (s.region==="forest"||s.greenUntil>tick) && season.id!=="fall")
  key=dawn?"bed_birds_dawn":"bed_birds_day";
 else key="wind_bed";
 sound(player,s,key,pos,gain,"bed",period(235,415));
}
// A cached wet edge owns its clock. A crest travels to the edge, breaks and
// recedes. Nearby players share geometry; the sound is mixed per listener.
function surf(edge,player,s,loc){
 if(!edge || edge.until<=tick || Math.abs(edge.y-loc.y)>8 || near2(edge,loc)>22**2)return;
 s.seaUntil=tick+90;s.beach=edge;
 const storm=outdoorWeather(s);
 if(edge.forceTick!==tick){
  const w=wind(edge,s);
  edge.forceTick=tick;
  edge.force=Math.max(.18,w.strength*.53+(edge.nx*w.x+edge.nz*w.z)*.36+storm*.21);
 }
 const strength=edge.force;
 if(edge.seen!==tick && frame.coasts>0){
  edge.seen=tick;
  if(edge.breakAt && tick>=edge.breakAt){
   const late=tick-edge.breakAt;
   edge.breakAt=0;
   if(late<=20 && frame.fx>0 && checkWater(edge)){
    frame.coasts--;
    fx("wash",edge,{nx:edge.nx,nz:edge.nz,depth:edge.flat?2.4:1.3,width:edge.wide?4.7:3.15,count:10+4*frame.detail,life:2.35});
    if(!edge.flat||strength>.38)fx("spray",edge,{nx:edge.nx,nz:edge.nz,width:edge.wide?3.7:1.85,depth:.38,big:storm===2?1:0,count:4+frame.detail*2});
    edge.lastBreak=tick;
   }
  }else if(!edge.breakAt && tick>=(edge.next||0) && frame.fx>0 && checkWater(edge)){
   frame.coasts--;
   const duration=storm===2?1.5:storm?2:2.5;
   const height=Math.min(.87,.32+.38*strength);
   const width=edge.wide?4.7:3.15;
   if(fx("crest",edge,{width,phase:edge.seed*360,depth:5.8,height,life:duration,nx:edge.nx,nz:edge.nz,count:18+frame.detail*6})){
    edge.breakAt=tick+duration*20;
    edge.next=tick+(storm?65:88)+Math.round(edge.seed*9);
    if(frame.fx>0){
     const rot=edge.nx===1?-90:edge.nx===-1?-270:edge.nz===1?-180:0;
     fx("fringe",{x:edge.x+.18*edge.nx,y:edge.y,z:edge.z+.18*edge.nz},
      {rot,life:(edge.next-tick)/20+.55,variant:Math.floor(hash(edge.x,edge.z)*4),wide:edge.wide?1.85:1.05});
    }
   }
  }
 }
 if(edge.lastBreak===tick){
  sound(player,s,"crash",edge,.25+.18*strength,"sea",100);
  s.returnAt=tick+20;s.returnPos=edge;
 }else if(edge.breakAt===tick+(storm===2?30:storm?40:50)){
  sound(player,s,"swell",edge,.23,"swell",85);
 }
}
function checkWater(a){
 const y=Math.floor(a.y);
 return landKind(map.read(a.x,y,a.z)||"")==="water" && map.read(a.x,y+1,a.z)==="minecraft:air" &&
  landKind(map.read(a.x-4*a.nx,y,a.z-4*a.nz)||"")==="water";
}
function water(a,p,s,cold){
 s.water=a;s.waterUntil=tick+100;
 const pos=at(a,.91);
 if(weather&&!cold){
  fx("ring",pos);
  if(frame.detail && weather===2)fx("splash",pos,{count:3});
 }else if(!cold && !night && (s.region==="marsh" || s.region==="forest") && rand()<.24){
  fx("dragonfly",at(pos,.17),{row:period(0,3)});
 }else if(rand()<.42){
  fx("ripple",pos,{size:.6+rand()*.42});
  if(rand()<.17)sound(p,s,"fish_jump",pos,.29);
 }
 if((dawn || (cold && night) || weather) && rand()<.25)lowMist(a,p,s,wind(a,s),!!weather);
}
// Mist lies above the actual waterline or a flat, wet patch. Do not
// use arbitrary surface blocks such as the top of a flower or a dirt roof.
function lowMist(a,p,s,w,rain=false){
 if(w.strength>.93 || tick<(s.mistUntil||0) || frame.fx<=1 || map.b.reads<8)return;
 const d=near2(a,p.location);
 if(d<36 || d>225 || Math.abs(a.y+1-p.location.y)>3)return;
 const water=a.kind==="water";
 if(!water){
  if(!/^minecraft:(grass_block|mud|moss_block|podzol)$/.test(a.id))return;
  const damp=s.region==="marsh" || a.id==="minecraft:mud" || tick<wetUntil ||
    (s.waterUntil>tick && near2(a,s.water)<49);
  if(!damp)return;
 }
 for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){
  const ground=map.read(a.x+dx,a.y,a.z+dz);
  if(!ground || (water?landKind(ground)!=="water":!/^minecraft:(grass_block|mud|moss_block|podzol)$/.test(ground)))return;
  if(map.read(a.x+dx,a.y+1,a.z+dz)!=="minecraft:air")return;
 }
 const pos=at(a,water?1.07:1.16);
 if(fx(rain?"mist":"fog",pos,{alpha:(rain ? .045:.055)*(1-w.strength*.42),vx:w.x*.1,vz:w.z*.1}))
  s.mistUntil=tick+period(120,180);
}
function drip(pos,player,s){
 fx("drop",pos,{life:.48});
 if(rand()<.26)sound(player,s,"drip",pos,.28);
}
function flutter(a,lip,w,id,p,s){
 const pos=at(lip,-.22);
 const fall=Math.min(4.3,lip.gap-.33);
 const cold=isCold(s.region,id);
 if(weather&&!cold || tick<wetUntil && !cold && rand()<.56)drip(pos,p,s);
 else if(cold || id==="fall" || id==="spring" || w.gust>.57){
  fx(cold?"snow":id==="spring"?"petal":"leaf",pos,
   {count:cold?4:w.gust>.58?3:1,fall,life:fall/(.7+w.strength*.23),vx:w.x,vz:w.z});
 }
 if(w.gust>.39 && !weather)sound(p,s,"rustle",pos,.34,"rustle",period(75,145));
 if(frame.detail && !weather && daylight && !cold && lip.gap>=4 && rand()<.18){
  const sun=now*Math.PI/12000;
  fx("ray",at(pos,-1.7),{h:2.6,tx:Math.cos(sun)*.6,ty:.89,tz:.18,k:.64,r:1,g:.89,b:.64,life:4.5});
 }
 if(frame.detail && !weather && !night && !cold && rand()<.07 && tick>=(s.birds||0)){
  fx("birds",at(a,3.2),{life:5,vx:w.x*2+1.4,vz:w.z*2+1.6,count:3,row:period(0,8)});
  s.birds=tick+490;
  sound(p,s,id==="fall"?"crow":"wings",at(a,1),.25);
 }
}
function breeze(a,p,s,w){
 if(w.gust<.48 || tick<(s.gust||0) || weather===2)return;
 s.gust=tick+period(120,270);
 const origin=at(a,1.65);
 if(frame.detail && frame.fx>1){
  fx("wisp",origin,{dx:w.x/w.strength,dz:w.z/w.strength,
   len:3.5,drift:1.9,loop:0,loopr:.28,rise:.35,phase:360*a.seed,
   amp:.2,freq:1.1,t:2.4,trail:.68,size:.052,count:18+frame.detail*6,alpha:.31});
 }
 sound(p,s,w.strength>.93?"wind_gust":"gust",origin,.19,"windSound",period(180,300));
}
function patch(a,p,s){
 const id=climate(a.x,a.z),cold=isCold(s.region,id)||a.kind==="snow",w=wind(a,s);
 const kind=a.kind,pos=at(a,a.id==="minecraft:snow_layer" ? .14:1.03);
 if(kind==="grass"||kind==="sand"||kind==="snow"||kind==="flower")breeze(a,p,s,w);
 if(kind==="water"){water(a,p,s,cold);return;}
 if(kind==="tree"||kind==="grass"||kind==="flower")s.greenUntil=tick+160;
 if(cold && rand()<(weather ? .83:.39)){
  const force=weather===2?1.6:1;
  fx("snow",at(pos,6.9),{count:4+2*weather+frame.detail,fall:6.15,life:6.3,vx:w.x*force,vz:w.z*force});
 }
 if(kind==="tree"){
  const lip=map.lip(a,w);
  if(lip)flutter(a,lip,w,id,p,s);
  return;
 }
 if(kind==="hard"||kind==="glass"){
  if(!cold&&(weather||tick<wetUntil)){
   const lip=map.lip(a,w);
   if(lip){
    if(kind==="glass"&&weather)fx("glass",{x:lip.x-.095*lip.dx,y:a.y+.92,z:lip.z-.095*lip.dz},{nx:lip.dx,nz:lip.dz,px:7,speed:.52,life:1.32});
    else drip(lip,p,s);
   }
   if(weather&&kind==="hard")fx("splash",pos,{count:3});
  }else if(id==="summer" && daylight && kind==="hard" && s.region==="arid" && rand()<.1)fx("heat",pos);
  return;
 }
 if(kind==="other")return;
 if(cold){
  if(kind==="snow"&&w.gust>.62) sound(p,s,"snow_fall",pos,.17,"snowSound",240);
  if(w.strength>.49 && kind==="snow" && !a.id.endsWith("ice"))fx("drift",at(pos,.05),{vx:w.x,vz:w.z,wide:1.2,len:2.9,life:2.6,rot:w.rot,alpha:.32});
  return;
 }
 if(weather){
  if(rand()<.20)lowMist(a,p,s,w,true);
  else fx("splash",pos,{count:3});
  return;
 }
 if(kind==="sand"){
  if(s.region==="arid" && w.gust>.38 && tick>=(s.dustUntil||0)){
   s.dustUntil=tick+90;
   fx("sand",at(pos,.035),{vx:w.x*1.5,vz:w.z*1.5,alpha:.1,size:.45,r:.78,g:.61,b:.36});
  }
  return;
 }
 if(dawn && rand()<.22)lowMist(a,p,s,w);
 if(night){
  if((id==="summer" || id==="spring"&&s.region==="marsh") && rand()<.53)
   fx("flies",at(pos,.58),{count:3,spread:2.5});
 }else if(id==="spring"){
  if(kind==="flower" || rand()<.18)fx("butterfly",pos,{life:6.5,row:period(0,64),count:1,vx:w.x,vz:w.z});
  else fx("pollen",at(pos,.32),{count:3,vx:w.x*.16,vz:w.z*.16});
 }else if(id==="summer" && daylight && rand()<.13)fx("heat",pos);
 else if(id==="fall" && (w.gust>.22 || s.greenUntil>tick && rand()<.4)){
  fx("litter",pos,{count:2,life:2.4,vx:w.x*1.7,vz:w.z*1.7});
 }
}

// Only actual contact (feet, hull, breath) follows a character. No camera probes.
function contacts(p,s,top,loc,previous,mount){
 const cold=isCold(s.region,season.id);
 const move=previous && near2(previous,loc);
 const moving=move>.16 && move<144;
 if(top.kind==="water" && Math.abs(top.y+.91-loc.y)<1.6){
  if(moving && (p.isInWater || /boat|jetski|yacht|dinghy|raft|skiff|kayak|trawler/.test(mount?.typeId||""))){
   const boat=!!mount,dx=loc.x-previous.x,dz=loc.z-previous.z;
   const dist=Math.sqrt(move),trail=boat ? .85:.22;
   const pos={x:loc.x-trail*dx/dist,y:top.y+.93,z:loc.z-trail*dz/dist};
   if(map.read(pos.x,top.y,pos.z)==="minecraft:water"){
    fx("wake",pos,{size:boat ? .46:.23,rot:Math.atan2(-dx,dz)*180/Math.PI,l:.82,a:.48});
    if(boat && frame.detail && dist>1.4)fx("splash",pos,{count:4});
   }
  }
  return;
 }
 if(mount||p.isInWater)return;
 if(cold && tick>=(s.breath||0)){
  s.breath=tick+period(75,132);
  const head=p.getHeadLocation?.()||at(loc,1.54);
  const yaw=(p.getRotation?.().y||0)*Math.PI/180,w=wind(loc,s);
  const x=-Math.sin(yaw),z=Math.cos(yaw);
  fx("breath",{x:head.x+x*.32,y:head.y-.14,z:head.z+z*.32},{vx:x*.36+w.x*.3,vy:.14,vz:z*.36+w.z*.3});
 }
 if(!moving || !frame.detail || p.isOnGround===false || (s.lastStep && near2(loc,s.lastStep)<.85**2))return;
 const foot=map.read(loc.x,loc.y-.06,loc.z);
 if(!foot)return;
 s.lastStep=loc;
 const dx=loc.x-previous.x,dz=loc.z-previous.z,side=(s.side=-(s.side||1))*.12/Math.sqrt(move);
 const snow=/snow/.test(foot);
 if(snow || /:sand$|red_sand$/.test(foot)){
  fx("print",{x:loc.x-dz*side,y:loc.y+.018,z:loc.z+dx*side},
   {life:snow?9:weather?3:6,size:.72,rot:Math.atan2(-dx,dz)*180/Math.PI,tint:1,dry:0,
    r:snow ? .37:.32,g:snow ? .47:.24,b:snow ? .54:.14,a:.39});
 }else if(!cold && (weather || tick<wetUntil) && landKind(foot)==="hard")
  fx("splash",at(loc,.03),{count:3});
}
function observe(p,used,columns,amount){
 const loc=p.location,x=Math.floor(loc.x),z=Math.floor(loc.z),key=x+","+z;
 let s=observers.get(p.id);
 if(!s || near2(loc,s.last)>48**2 || tick-s.updated>160){
  s={i:0};observers.set(p.id,s);
 }
 const previous=s.last;
 s.last=loc;s.updated=tick;
 if(!s.anchor || tick>=s.refresh || near2(loc,s.anchor)>16**2){
  s.name=TemperatureManager.resolvePlayerZone(p)?.name||"";
  s.region=biome(s.name,loc);s.anchor=loc;s.refresh=tick+100;
 }
 let top=columns.get(key);
 if(!top){
  top=map.top(x,z);
  if(!top)return;
  columns.set(key,top);
 }
 const mount=p.getComponent?.("riding")?.entityRidingOn;
 s.site=top.kind;s.depth=top.y-loc.y;
 s.inside=(s.depth>1.8 && (top.kind!=="tree" || s.depth>14)) ||
  !!(mount && TemperatureManager.isInsideEnclosedVehicle(p));
 if(s.inside || s.depth>10 || s.depth< -14 || (p.isInWater && s.depth>.6)){
  if(s.inside && !p.isInWater)sceneSound(p,s);
  return;
 }
 if(s.returnAt && tick>=s.returnAt){
  if(tick-s.returnAt<=18 && near2(s.returnPos,loc)<22**2)
   sound(p,s,rand()<.55?"backwash":"foam",s.returnPos,.2,"retreat",84);
  s.returnAt=0;
 }
 // Share the observer pass with land effects. Grow one segment at most per
 // cell per pass, nearest unfinished edge first. No extra entity queries.
 const cell=Math.floor(x/12)+","+Math.floor(z/12);
 const fresh=!used.has(cell)&&used.size<frame.cells;
 let candidate,dist=16**2,local=0;
 for(const edge of map.shore.values()){
  const d=near2(edge,loc);
  if(d>22**2 || edge.until<=tick || Math.abs(edge.y-loc.y)>8)continue;
  surf(edge,p,s,loc);
  local++;
  if(fresh && edge.sides<2 && d<dist){candidate=edge;dist=d;}
 }
 if(frame.fx>0)contacts(p,s,top,loc,previous,mount);
 if(fresh){
  used.add(cell);
  if(candidate && local<8 && map.b.reads>=18){
   const edge=map.follow(candidate,candidate.sides++===0?1:-1);
   if(edge && edge.seen!==tick)surf(edge,p,s,loc);
  }else if(!local && tick>=(s.bankAt||0) && ["sand","hard","grass","snow"].includes(top.kind) && map.b.reads>=18){
   s.bankAt=tick+20;
   s.bank=((s.bank??-1)+1)%4;
   const edge=map.fromBank(top,s.bank);
   if(edge && edge.seen!==tick)surf(edge,p,s,loc);
  }
  const gx=Math.floor(x/5),gz=Math.floor(z/5);
  for(let j=0;j<amount && frame.fx>0;j++){
   const [dx,dz]=offsets[s.i];
   s.i=(s.i+1)%offsets.length;
   const a=map.tile(gx+dx,gz+dz);
   if(!a || Math.abs(a.y-loc.y)>12 || near2(a,loc)>17**2)continue;
   const level=s.seaUntil>tick?Math.floor(s.beach.y):top.kind==="water"?top.y:Math.floor(loc.y)-1;
   if(a.y<level)map.surface(a,level);
   if(a.kind==="water"){
    s.water=a;s.waterUntil=tick+100;
    const edge=map.edge(a);
    if(edge && edge.seen!==tick)surf(edge,p,s,loc);
   }
   if(tick<(a.next||0))continue;
   const id=map.read(a.x,a.y,a.z);
   if(!id)continue;
   if(id!==a.id){a.until=tick;continue;}
   a.next=tick+period(weather?30:65,weather?65:128);
   patch(a,p,s);
  }
 }
 sceneSound(p,s);
}
function advance(roster){
 tick=system.currentTick;
 if(!roster.length){map.reset();observers.clear();hazards.clear();cursor=0;return;}
 now=world.getTimeOfDay();season=SeasonManager.getSeasonInfo();
 night=now>=13000 && now<=22800;dawn=now>22800||now<1800;
 daylight=now>=1800 && now<=11000;
 map.begin(world.getDimension("overworld"),tick,limits[quality]);
 frame=map.b;
 const used=new Set(),columns=new Map(),start=cursor%roster.length;
 for(let i=0;i<Math.min(roster.length,frame.people);i++){
  // Resume at the first unvisited observer even if a terrain budget runs out.
  if(frame.tops<=0 || used.size>=frame.cells || frame.fx<=0)break;
  const k=(start+i)%roster.length,p=roster[k];
  cursor=k+1;
  if(!eligible(p)){if(p)observers.delete(p.id);continue;}
  try{observe(p,used,columns,roster.length<4 ? 4+frame.detail:used.size===0 ? 3:2);}catch{
   // A disconnect or dimension change can invalidate a player mid-pass.
   observers.delete(p.id);
  }
 }
}
function signal(event){
 if(event.id==="surface:weather" && !event.sourceEntity){
  try{
   const [name,ticks]=JSON.parse(event.message);
   if(typeof name==="string" && name.length<=96 && Number.isFinite(ticks)){
    if(ticks<=0)hazards.delete(name);
    else if(hazards.size<48 || hazards.has(name))hazards.set(name,system.currentTick+Math.min(ticks,72000));
   }
  }catch{}
 }else if(event.id==="apoc_life:atmosphere"){
  const mode=String(event.message).trim().toLowerCase();
  if(!["low","normal","high"].includes(mode))return;
  world.setDynamicProperty(FIELD,mode);quality=mode;
  event.sourceEntity?.sendMessage?.("§a四季环境 · "+({low:"节能",normal:"标准",high:"精细"})[mode]);
 }
}
export class LivingSeasons {
 static init(terrain,seasonWeather){
  if(started)return;
  started=true;
  let weatherNext,loaded=false;
  function wake(){
   if(handle===undefined)handle=system.run(loop);
  }
  function loop(){
   handle=undefined;
   const roster=onlinePlayers();
   if(!roster.length){advance(roster);weatherNext=terrainNext=0;return;}
   try{
    if(!loaded){
     loaded=true;
     const mode=world.getDynamicProperty(FIELD);
     if(["low","normal","high"].includes(mode))quality=mode;
     try{const initial=world.getDimension("overworld").getWeather?.();
      if(initial!=null)changeWeather(initial);}catch{}
    }
    advance(roster);
    terrainNext ||=tick+80;weatherNext ||=tick+1200;
    if(tick>=terrainNext){terrainNext=tick+80;terrain();}
    if(tick>=weatherNext){
     weatherNext=tick+1200;
     for(const [k,end] of hazards)if(end<=tick)hazards.delete(k);
     if(!weather && tick>wetUntil && !hazards.size && roster.some(eligible))seasonWeather();
    }
   }finally{handle=system.runTimeout(loop,10);}
  }
  world.afterEvents.weatherChange?.subscribe(event=>{
   const id=typeof event.dimension==="string"?event.dimension:event.dimension?.id;
   if(!id || id==="overworld" || id==="minecraft:overworld")changeWeather(event.newWeather);
  });
  world.afterEvents.playerSpawn.subscribe(wake);
  world.afterEvents.playerLeave.subscribe(({playerId})=>observers.delete(playerId));
  system.afterEvents?.scriptEventReceive?.subscribe(signal,{namespaces:["apoc_life","surface"]});
  wake();
 }
}
