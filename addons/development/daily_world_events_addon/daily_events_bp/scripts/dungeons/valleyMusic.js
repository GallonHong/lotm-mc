import { system } from "@minecraft/server";

// Music plays once per sequence. Leave room for the radio, storm, blast and tunnel.
const TAG="daily_valley_music";
function cue(s){
 if(s.scene==="evacRun" || s.scene==="mist" || s.chapter===10 || s.chapter===11 || s.chapter===17)return "";
 if(s.scene==="gate")return "residential_night";
 if(s.chapter===1 || s.chapter===12)return "camp_wild";
 if(s.chapter===5 || s.chapter===6 || s.chapter===18)return "camp_center";
 if(s.chapter===8 || s.chapter===9)return "residential_night";
 if([3,4,7,13,14,15,16].includes(s.chapter))return "ambience_1";
 return "";
}
function recover(p){
 try { if(p?.hasTag(TAG)){p.stopMusic();p.removeTag(TAG);} } catch {}
}
function stop(i,p){
 delete i.valleyMusic;
 recover(p);
}
export const ValleyMusic={
 recover,stop,
 begin(i,s,p){
  const name=cue(s);
  if(name && name===i.valleyMusic && p.hasTag(TAG))return;
  stop(i,p);
  if(!name)return;
  p.addTag(TAG);
  try{
   p.playMusic("music.daily.valley."+name,{volume:0.48,loop:false,fade:1.5});
   i.valleyMusic=name;
  } catch(error){p.removeTag(TAG);throw error;}
 },
 tick(i,s,p){
  if(!i.valleyMusic)return;
  const elapsed=system.currentTick-i.stageData.startedTick;
  if((s.scene==="crash" && elapsed>=s.cueTick(180))||(s.scene==="gate" && elapsed>=s.cueTick(1480)))stop(i,p);
 }
};
