import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {VALLEY_STAGES} from "../daily_events_bp/scripts/dungeons/valleyStory.js";
import {VALLEY_MAP} from "../daily_events_bp/scripts/dungeons/valleyMap.js";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const src=name=>read("../daily_events_bp/scripts/dungeons/"+name+".js").replace(/^import .*$/gm,"").replaceAll("export ","");
const defs=JSON.parse(read("../daily_events_rp/sounds/sound_definitions.json")).sound_definitions;
const system={currentTick:0};
const music=Function("system",src("valleyMusic")+";return ValleyMusic")(system);
const tags=new Set(),tracks=new Set();
let playing="",starts=0;
const i={stageData:{startedTick:0},guide:{actor:{location:{x:0,y:0,z:8}}}};
const p={location:{x:0,y:0,z:0},getRotation:()=>({y:0}),hasTag:t=>tags.has(t),addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),
 playMusic(id,opts){assert.equal(opts.loop,false);assert(defs[id].sounds[0].stream);playing=id;starts++;tracks.add(id);},
 stopMusic(){playing="";}};
for(const s of VALLEY_STAGES){
 system.currentTick=0;
 music.begin(i,s,p);
 const before=starts;
 music.begin(i,s,p);
 assert.equal(starts,before);
 if(s.scene==="mist"||s.chapter===17)assert.equal(playing,"");
 if(["crash","gate"].includes(s.scene)){
  assert(playing);system.currentTick=s.cueTick(s.scene==="gate"?1480:180);
  music.tick(i,s,p);
  assert.equal(playing,"");
 }
}
assert.equal(tracks.size,4);
music.stop(i,p);assert(!playing&&!tags.size);
const locate=Function("VALLEY_MAP",src("valleyDebug")+";return guideDistance")(VALLEY_MAP);
assert(locate(i,p,VALLEY_STAGES[1]).includes("陆远 §f8格"));
assert.equal(locate(i,p,VALLEY_STAGES[0]),"");
assert.equal(locate(i,p,{chapter:17}),"");
const hud=JSON.parse(read("../../apocalypse_ui_addon/apocalypse_ui_rp/ui/hud_screen.json")).valley_dev_display;
assert(!JSON.stringify(hud).includes("texture"));
assert.equal(hud.controls[0].valley_progress.anchor_from,"bottom_left");
assert.equal(hud.controls[1].school_capture.anchor_from,"top_middle");assert(!JSON.stringify(hud).includes("谷向"));
console.log("Valley presentation: music, silence, bearings and transparent HUD passed.");
