import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DUNGEON_SLOTS,DUNGEON_TEMPLATES} from '../daily_events_bp/scripts/dungeons/dungeonTemplates.js';
const text=readFileSync(new URL('../daily_events_bp/scripts/dungeons/cratePolicy.js',import.meta.url),'utf8');
const only=Function('DUNGEON_SLOTS','isWeeklyArea',text.replace(/^import .*$/gm,'').replaceAll('export ','')+';return dungeonCrateOnly;')(DUNGEON_SLOTS,(_,p)=>p.x===120000&&p.y===244);
for(const slot of DUNGEON_SLOTS){
 assert(only(slot.dimension,slot.origin));
 assert(!only('minecraft:overworld',{...slot.origin,y:192}));
 assert(!only('apoc_extract:city',slot.origin));
}
assert(only('overworld',{x:120000,y:244,z:120000}));
const boxes=Object.values(DUNGEON_TEMPLATES).flatMap(t=>t.stages).filter(s=>s.type==='interact');
assert(boxes.length>=4&&boxes.every(s=>s.crateTier==='common'));
assert(boxes.find(s=>s.checkpoint==='wreck').trial);
const js=readFileSync(new URL('../daily_events_bp/scripts/rewards/EntityLootCrateManager.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export class','class');
const loc={...DUNGEON_SLOTS[0].origin};
let removed=0,scans=0;
const dim={id:'minecraft:overworld',getEntities:()=>[{location:loc,remove(){removed++}}]};
const C=Function("ENTITY_LOOT_CRATE_POOLS","dungeonCrateOnly","world","CONFIG","isPvpExcluded","isPvpArea","inCharlesTown",js+';return EntityLootCrateManager')({advanced:{entries:[]}},only,{getDimension:()=>dim},{entityCrateMaxLoaded:30,entityCrateScanRadiusChunks:0,entityCrateSpawnsPerScan:1},()=>false,()=>false,()=>false);
C.hintTown=()=>{};C.findSurface=()=>{scans++;return loc};
assert.equal(C.scanAndSpawn([{dimension:dim,location:loc}]),0);
assert.equal(removed,1);assert.equal(scans,0);
assert.equal(C.scanAndSpawn([{dimension:dim,location:{...loc,y:100}}]),0);
assert.equal(scans,1);
console.log("Dungeon and weekly exclusions, stale removal, boundary scan and scripted story crates passed.");

const valley=DUNGEON_SLOTS.filter(s=>s.valleyOnly);
assert.equal(valley.length,4);
for(const [n,{origin:o}] of valley.entries()){
 const r=Math.hypot(o.x-2430,o.z-2015);
 assert(r>3000&&r<5000);
 assert(only("overworld",{...o,x:o.x+127,z:o.z+127}));
 assert(!only("overworld",{...o,x:o.x+180}));
 assert(!only("overworld",{x:100000+n*256,y:250,z:101024}));
}
const iso=readFileSync(new URL("../../natural_disasters_standalone_addon/standalone_disasters_bp/scripts/instanceIsolation.js",import.meta.url),"utf8");
const protectedAt=Function("isWeeklyArea",iso.replace(/^import .*$/gm,"").replaceAll("export ","")+";return isInstanceArea")(()=>false);
for(const {origin:o} of DUNGEON_SLOTS)assert(protectedAt("overworld",o));
assert(!protectedAt("overworld",{x:100000,y:250,z:101024}));
