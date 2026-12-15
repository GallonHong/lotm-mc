import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,freshFronts,advanceFronts} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=p=>read('sapi_server_bp/scripts/modules/pvp/'+p+'.js').replace(/^import .*$/gm,'').replaceAll('export ','');
const cleanup=[],commands=[];
const world={getDimension:()=>({
 getEntities:filter=>{cleanup.push(filter);return [{remove(){cleanup.push('removed');}}];},
 runCommand:cmd=>commands.push(cmd)
})};
const {hudRows,PvPHud}=Function('C','world',source('hud')+';return {hudRows,PvPHud}')(C,world);
const ui=JSON.parse(read('../apocalypse_ui_addon/apocalypse_ui_rp/ui/hud_screen.json'));
const controls=node=>Object.assign({},...node.controls);
const meter=controls(controls(controls(ui.apoc_match_display).match).plate).capture;
const stages=Object.entries(controls(meter)).filter(([k])=>k.endsWith('@hud.apoc_capture_fill')).map(([,v])=>v);
const contains=(banner,expr)=>{
 const match=expr.match(/^\(not \(\(#hud_title_text_string - '([^']+)'\) = #hud_title_text_string\)\)$/);
 assert.ok(match,expr);
 return banner.includes(match[1]);
};
const m={id:'m',phase:'ACTIVE',players:['r','b'],stats:{r:{team:'red'},b:{team:'blue'}},remaining:600,score:{red:0,blue:0},points:freshFronts()};
PvPHud.clear('old');PvPHud.begin(m);
assert.match(hudRows(m,15)[0].banner,/封锁街区/);
for(let i=0;i<75;i++){
 const red=hudRows(m,null,null,'red')[0].banner,blue=hudRows(m,null,null,'blue')[0].banner;
 assert.equal(red,blue);assert(red.includes(m.points[0].id));
 assert(!contains(red,meter.bindings[1].source_property_name),'retired eight-second bar must stay hidden');
 const next=advanceFronts(m,[{red:1,blue:0}]);
 Object.assign(m,next);PvPHud.update(m);
}
assert.equal(m.score.red,70);
PvPHud.clear(m.id);PvPHud.begin(m);PvPHud.clear(m.id);
assert.equal(PvPHud.matchId,null);
assert.deepEqual(cleanup,[
 {type:'sapi:pvp_hud',tags:['pvp:hud','pvp:hud_match:old']},'removed',
 {type:'sapi:pvp_hud',tags:['pvp:hud']},'removed'
]);
assert.deepEqual(commands,['tickingarea remove pvp_hud_area','tickingarea remove pvp_hud_area']);
assert.doesNotMatch(source('hud'),/spawnEntity|ensurePersistentArea|runInterval|runTimeout|setCurrentValue/);
const callout=Function('C',source('bots')+';return callout;')(C);
const defs=JSON.parse(read('sapi_server_rp/sounds/sound_definitions.json')).sound_definitions;
const listener=(id,x)=>({id,location:{x,y:0,z:0},dimension:{id:C.dimension},isValid:()=>true,
 hasTag:t=>t==='pvp:active',heard:[],playSound(k){assert.ok(defs[k]);this.heard.push(k);}});
const r=listener('r',0),b=listener('b',20),s={live:[r,b],m,radio:{}};
callout(s,'red','alert',0);callout(s,'red','alert',42);callout(s,'red','push',44);
callout(s,'red','down',80,r.location);callout(s,'red','fallen',120);
assert.deepEqual(r.heard.map(k=>k.split('.').pop()),['alert','push','down','fallen']);
assert.deepEqual(b.heard,[]);
console.log('PvP HUD capture, contest, rotations, team voice and cooldown passed');
