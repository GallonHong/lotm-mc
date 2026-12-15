import { system } from "@minecraft/server";
import { ZoneRegistry } from "./zones.js";
import { isPvpArea, isPvpExcluded } from "./pvpIsolation.js";
import { isWeeklyArea, isWeeklyExcluded } from "./weeklyIsolation.js";

// Only the natural surface director calls this. The tutorial owns its own instance and rules.
const vehicle = "daily:school_btr4e";
function allowed(dim,p) {
 return dim.id === "minecraft:overworld" && !isPvpArea(dim.id,p) && !isWeeklyArea(dim.id,p)
  && ["outlaw","severe"].includes(ZoneRegistry.resolve(dim.id,p).type);
}
function available(dim,p) {
 if (!allowed(dim,p)) return false;
 // The stationary model spans 3.6 by 3.15 blocks. Check corners first, then all cells.
 for (const x of [-2,2,0,-1,1]) for (const z of [-2,2,0,-1,1]) {
  const cell = {x:Math.floor(p.x)+x,y:p.y-1,z:Math.floor(p.z)+z};
  const floor = dim.getBlock(cell);
  if (!floor || floor.isSolid===false || floor.isAir || floor.isLiquid || /air$|grass$|leaves$|water$|lava$/.test(floor.typeId)) return false;
  if (Math.abs(x)===2 && Math.abs(z)===2 && !allowed(dim,{...cell,y:p.y})) return false;
  for (let h=0;h<4;h++) {
   cell.y++;
   const b=dim.getBlock(cell);
   if (!b || !(b.isAir || ["minecraft:short_grass","minecraft:tall_grass","minecraft:grass"].includes(b.typeId))) return false;
  }
 }
 return !dim.getEntities({location:p,maxDistance:4,families:["mob"]}).length &&
        !dim.getPlayers({location:p,maxDistance:5}).length;
}
function alive(e) {
 try { return (typeof e.isValid==="function" ? e.isValid() : e.isValid) && e.getComponent("minecraft:health").currentValue>0; }
 catch { return false; }
}
function eligible(p) {
 if (!alive(p) || isPvpExcluded(p) || isWeeklyExcluded(p) || p.hasTag("daily_in_dungeon") ||
     p.hasTag("apoc:downed") || p.hasTag("apoc:downed_pending") || p.hasTag("apoc_extraction_active")) return false;
 const mode=String(p.getGameMode()).toLowerCase();
 return mode!=="spectator" && mode!=="creative" && allowed(p.dimension,p.location);
}
function visible(dim,origin,to) {
 const x=to.x-origin.x,y=to.y+1-origin.y,z=to.z-origin.z;
 const length=Math.hypot(x,y,z);
 return length>0 && !dim.getBlockFromRay(origin,{x:x/length,y:y/length,z:z/length},
  {maxDistance:length,includePassableBlocks:false,includeLiquidBlocks:false});
}
const running=new Map();
export function resumePatrolArmor(armor){
 const token={};
 running.set(armor.id,token);
 const id=armor.id;
 system.runTimeout(()=>act(armor,id,token),60);
}
function act(armor,id,token) {
 if(running.get(id)!==token)return;
 if (!alive(armor)) {running.delete(id);return;}
 try {
  const dim=armor.dimension, pos=armor.location;
  if (!allowed(dim,pos)) { armor.remove(); return; }
  const origin={...pos,y:pos.y+2.4};
  const target=dim.getPlayers({location:pos,maxDistance:28}).find(p=>eligible(p)&&visible(dim,origin,p.location));
  if (!target) return;
  const hit={...target.location};
  const warn=()=>{
   if (!alive(armor)) return;
   for(let n=0;n<12;n++) {
    const angle=n*Math.PI/6;
    dim.spawnParticle("daily:convoy_warning",{x:hit.x+3*Math.cos(angle),y:hit.y+.18,z:hit.z+3*Math.sin(angle)});
   }
  };
  warn();
  target.playSound("random.click",{pitch:.65});
  system.runTimeout(()=>{try{warn();}catch{}},12);
  system.runTimeout(()=>{
   try {
    if (!alive(armor) || !allowed(dim,pos) || !allowed(dim,hit)) return;
    try { dim.spawnParticle("daily:gate_fire",hit); } catch {}
    try { dim.playSound("random.explode",hit,{volume:.65,pitch:.88}); } catch {}
    for(const p of dim.getPlayers({location:hit,maxDistance:3})) {
     if (eligible(p) && visible(dim,origin,p.location)) p.applyDamage(12,{cause:"entityAttack",damagingEntity:armor});
    }
   } catch {}
  },26);
 } catch { /* An unloaded chunk cannot resolve this attack. */ } finally {
  if (alive(armor)) system.runTimeout(()=>act(armor,id,token),110);
  else running.delete(id);
 }
}

export function deployPatrolArmor(captain) {
 const dim=captain.dimension, center=captain.location;
 if (!(captain.hasTag("apoc_director") || captain.hasTag("apoc_convoy")) || !allowed(dim,center)) return;
 for (const [dx,dz] of [[6,0],[-6,0],[0,6],[0,-6]]) {
  const p={x:Math.floor(center.x)+dx+.5,y:Math.floor(center.y),z:Math.floor(center.z)+dz+.5};
  let armor;
  try {
   if(captain.hasTag("apoc_convoy") && dim.getTopmostBlock){
    const floor=dim.getTopmostBlock({x:Math.floor(p.x),z:Math.floor(p.z)});
    const y=floor?.location?.y??floor?.y;
    if(!Number.isFinite(y)||Math.abs(y+1-p.y)>1)continue;
    if(!/^(minecraft:)?(short_grass|tall_grass|grass)$/.test(floor.typeId))p.y=y+1;
    if(ZoneRegistry.resolve(dim.id,p).name!==ZoneRegistry.resolve(dim.id,center).name)continue;
   }
   if (!available(dim,p)) continue;
   armor=dim.spawnEntity(vehicle,p);
   for (const tag of ["apoc_patrol_armor","apoc_director","apoc_hostile","apoc_zone_outlaw"]) armor.addTag(tag);
   armor.nameTag="§c帝国装甲车 · 铁幕";
   resumePatrolArmor(armor);
   return armor;
  } catch {
   try { armor?.remove(); } catch {}
   if(armor) return;
  }
 }
}
