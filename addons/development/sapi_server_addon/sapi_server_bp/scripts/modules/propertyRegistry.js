import { world } from "@minecraft/server";
import { properties, structuralCells } from "../data/propertyCatalog.js";
import { Utils } from "../utils.js";

export const catalog=properties;
export const byId=new Map(properties.map(p=>[p.id,p]));
const coverage=new Map(), chunks=new Map(), fixtures=new Set(structuralCells.map(v=>v.join(",")));
const plaques=new Map(), doors=new Map(), books=new Map();
const overworld=id=>id==="minecraft:overworld"||id==="overworld";
const tile=(x,z)=>x+","+z;
const address=(x,y,z)=>x+","+y+","+z;
const ministry="2538,18,1983";
function reserve(p,x,z,X,Z){
 for(let a=Math.floor(x/16);a<=Math.floor(X/16);a++)for(let c=Math.floor(z/16);c<=Math.floor(Z/16);c++){
  const k=tile(a,c);
  if(!chunks.has(k))chunks.set(k,[]);
  const list=chunks.get(k);
  if(p&&!list.includes(p)){
   list.push(p);
   if(!coverage.has(p))coverage.set(p,[]);
   coverage.get(p).push([a,c]);
  }
 }
}
for(const p of properties){
 if(p.bounds){
  reserve(p,...p.bounds);
 }else for(const [x,,z,X,,Z]of p.rooms.concat(p.decks))reserve(p,x-1,z-1,X+1,Z+1);
 for(const [x,y,z]of p.doors){
  doors.set(address(x,y,z),p);doors.set(address(x,y+1,z),p);
  reserve(p,x,z,x,z);
 }
 if(p.plate)plaques.set(p.plate.join(","),p);
}
for(const [x,,z]of structuralCells)reserve(null,x,z,x,z);
export function reserved(dim,cx,cz){return overworld(dim)&&chunks.has(tile(cx,cz));}
export function entrance(block){
 if(!overworld(block?.dimension?.id))return null;
 const {x,y,z}=block.location,k=address(x,y,z);
 if(k===ministry)return {office:true};
 const plate=plaques.get(k);
 if(plate)return {p:plate,plate:true};
 const door=doors.get(k);
 return door?{p:door}:null;
}
// One local lookup. Exact interior wins over a neighbouring shared wall.
export function propertyAt(dim,pos){
 if(!overworld(dim)||!pos)return null;
 const x=Math.floor(pos.x),z=Math.floor(pos.z),y=Math.floor(pos.y);
 const list=chunks.get(tile(Math.floor(x/16),Math.floor(z/16)));
 if(!list)return null;
 const k=address(x,y,z),door=doors.get(k);
 if(door)return {p:door,part:"door"};
 if(fixtures.has(k)||plaques.has(k))return {p:plaques.get(k),part:"fixed"};
 let edge=null;
 for(const p of list){
  if(p.bounds){
   const [l,t,r,b]=p.bounds;
   if(y<p.base-1||y>p.base+32||x<l||x>r||z<t||z>b)continue;
   const rim=y<p.base||y>p.base+31||((x===l||x===r||z===t||z===b)&&p.area===1200&&y<=p.base+4);
   return {p,part:rim?"shell":"room"};
  }
  for(const box of p.rooms){
   const [a,b,c,A,B,C]=box;
   if(x<a-1||x>A+1||z<c-1||z>C+1||y<b-1||y>B+1)continue;
   if(x>=a&&x<=A&&z>=c&&z<=C&&y>=b&&y<=B)return {p,part:"room"};
   edge=p;
  }
  for(const [a,b,c,A,B,C]of p.decks){
   if(x>=a-1&&x<=A+1&&z>=c-1&&z<=C+1&&y>=b-1&&y<=B)edge=p;
  }
 }
 return edge?{p:edge,part:"shell"}:null;
}
const prefix="sapi:estate_v1_";
export function book(p){
 if(books.has(p.id))return books.get(p.id);
 const raw=world.getDynamicProperty(prefix+p.id);
 const value=raw===undefined?{rev:0}:JSON.parse(raw);
 if(!value||!Number.isSafeInteger(value.rev))throw Error("Invalid estate book "+p.id);
 books.set(p.id,value);return value;
}
export function saveBook(p,old,patch){
 if(book(p)!==old)throw Error("Stale property selection");
 const next={...old,...patch,rev:old.rev+1};
 world.setDynamicProperty(prefix+p.id,JSON.stringify(next));
 books.set(p.id,next);return next;
}
export function owned(player,kind){
 return catalog.find(p=>p.kind===kind&&book(p).owner===player.id);
}
export function authorized(player,p){
 if(!p)return false;
 const b=book(p);
 return b.owner===player.id||!!b.members?.some(m=>m.id===player.id);
}
export function enterable(player,p){
 const b=book(p);
 return Utils.isAdmin(player)||authorized(player,p)||!b.frozen&&(!b.owner||b.open);
}
// undefined defers to ordinary region policy. Surface and protected cells
// remain intact even when a dwelling permits decoration.
export function rule(player,location,flag){
 if(!["allowBreak","allowPlace","allowBlockInteract"].includes(flag))return;
 const hit=propertyAt(player.dimension.id,location);
 if(!hit)return;
 const {p,part}=hit;
 if(Utils.isAdmin(player))return true;
 if(flag==="allowBlockInteract"){
  if(part==="door")return enterable(player,p);
  if(part==="shell"&&p?.kind==="island")return authorized(player,p);
  if(part==="fixed"||part==="shell")return false;
 }
 return part==="room"&&authorized(player,p);
}
export function touchesExisting(p){
 for(const [x,z] of coverage.get(p)||[]){
  if(world.getDynamicProperty(Utils.getPlotKey("minecraft:overworld",x,z)))return true;
 }
 return false;
}
