import { WeatherType } from "@minecraft/server";

const prior="apoc:valley_temp_before";
const sessions=new Map();
function restoreSky(s){
 if(!s?.sky)return;
 try{
  if(s.dim.getWeather()===WeatherType.Thunder)s.dim.setWeather(s.sky);
 }catch{}
 s.sky=null;
}
export function leaveStorm(id){
 restoreSky(sessions.get(id));
 sessions.delete(id);
}
// Reuse the regular one-second temperature pass. The prior temperature survives disconnects.
export function valleyStorm(p,temperature,count,now){
 let s=sessions.get(p.id);
 const rain=p.hasTag("daily_valley_rain") && (p.hasTag("daily_valley_reserve") || p.hasTag("daily_archive")) &&
  p.hasTag("daily_in_dungeon") && p.dimension.id==="minecraft:overworld";
 if(!rain){
  if(s)leaveStorm(p.id);
  if(s || p.hasTag("daily_valley_cold")){
   const old=p.getDynamicProperty(prior);
   if(typeof old==="number")temperature.setPlayerTemp(p,old);
   p.setDynamicProperty(prior,undefined);p.removeTag("daily_valley_cold");
   return true;
  }
  return false;
 }
 if(!s){
  const old=p.getDynamicProperty(prior);
  if(typeof old!=="number")p.setDynamicProperty(prior,temperature.getPlayerTemp(p));
  p.addTag("daily_valley_cold");
  s={dim:p.dimension,elapsed:0,warm:0};
  sessions.set(p.id,s);
  // Native weather is shared. Never start a world storm with other players online.
  if(count===1)try{
   const sky=s.dim.getWeather();
   if(sky!==WeatherType.Thunder){
    s.dim.setWeather(WeatherType.Thunder,1200);
    s.sky=sky;
   }
  }catch{}
 }
 if(count>1)restoreSky(s);
 const t=s.elapsed++,sheltered=p.hasTag("daily_valley_sheltered");
 let outside=!sheltered;
 if(outside)try{
  const roof=p.dimension.getTopmostBlock(p.location);
  if(roof && roof.location.y>p.location.y+1)outside=false;
 }catch{}
 if(outside)try{
  if(!s.sky)p.spawnParticle("daily:valley_rain",{...p.location,y:p.location.y+7});
 }catch{}
 if(t%4===0)try{p.playSound("ambient.weather.rain",{volume:outside ? .55:.26,pitch:outside?1:.78});}catch{}
 if(!sheltered && [0,5,13,22,34,48].includes(t)){
  try{p.camera.fade({fadeColor:{red:.63,green:.73,blue:.85},fadeTime:{fadeInTime:.08,holdTime:0,fadeOutTime:.24}});}catch{}
  try{p.playSound("ambient.weather.thunder",{volume:outside ? .68:.33,pitch:.78+(t%4)*.06});}catch{}
 }
 // A brief cold dip from soaked clothes. A roof starts recovery sooner.
 if(t>=5 && (s.warm>0 || !outside || t>=10))s.warm=Math.min(6,s.warm+1);
 const value=Math.min(50,Math.max(30,50-(t+1)*5)+s.warm*4);
 temperature.setPlayerTemp(p,value);
 if(value<42)temperature.handlePhysicalSensations(p,value,"law",now);
 if(t===3 && now%160!==0)try{p.playSound("random.shiver",{volume:.5,pitch:.95});}catch{}
 if(t<=4 || (s.warm>0 && s.warm<=5))try{
  const hint=s.warm>=5?"§a体温恢复正常":s.warm?"§e正在回暖":value<35?"§b轻度失温 · 进洞避雨":"§b衣物湿透 · 体温下降";
  p.onScreenDisplay.setActionBar(hint+" §f"+value+"/100");
 }catch{}
 return true;
}
