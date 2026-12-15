import {blockLabel} from './coverLabels.js';
import {outpostLoot} from "./manorOutpost.js";
import {BlockPermutation,system} from "@minecraft/server";
import {rewardNotice} from "./rewardToast.js";
import {propertyAt} from "./propertyRegistry.js";
import {inside,blockAt,keyOf,containers,baseHp,strength,lootRows,OVER} from "./manorRules.js";

const sides=[[1,0],[-1,0],[0,1],[0,-1]];
function chestId(site,dim,b,inv){
 const a=b.location,k=keyOf(a);
 if(!inv)return;
 if(inv.size===27)return k;
 if(inv.size!==54||b.typeId==="minecraft:barrel")return;
 // A joined inventory can be reached through either half. Refuse ambiguous
 // rows and cross-boundary pairings rather than charging a neighbour.
 const halves=[];
 for(const [dx,dz] of sides){
  const q=dim.getBlock({x:a.x+dx,y:a.y,z:a.z+dz});
  if(!q)return;
  if(q.typeId===b.typeId&&q.getComponent("minecraft:inventory")?.container?.size===54)halves.push(q);
 }
 if(halves.length!==1||!inside(site,halves[0].location))return;
 return [k,keyOf(halves[0].location)].sort().join("|");
}
// Save the post-loot state, never an inventory from before the payout.
// Only block data is captured, so dropped items and nearby players cannot be cloned.
function inventoryMark(inv){
 const rows=[];
 for(let i=0;i<inv.size;i++){
  const item=inv.getItem(i);
  if(item)rows.push(item.typeId+"="+item.amount);
 }
 let hash=2166136261;
 for(const c of rows.sort().join("|"))hash=Math.imul(hash^c.charCodeAt(0),16777619);
 return inv.size+":"+rows.length+":"+(hash>>>0);
}
function structure(d,cmd){
 if(!d.runCommand("structure "+cmd)?.successCount)throw Error("structure "+cmd.split(" ")[0]);
}
const coords=p=>[p.x,p.y,p.z].join(" ");
function hideChest(s,d,b,k,save){
 const inv=b.getComponent("minecraft:inventory")?.container;
 if(!inv||chestId(s.site,d,b,inv)!==k)return false;
 const points=k.split("|").map(blockAt).sort((a,b)=>a.x-b.x||a.z-b.z);
 const cells=points.map(p=>d.getBlock(p));
 const rec={k,id:b.typeId,mark:inventoryMark(inv)};
 const emptyCache=s.site.npc&&inv.size===27&&inv.emptySlotsCount===27;
 if(emptyCache)rec.states=b.permutation.getAllStates();
 else{
  rec.name="sapi:raid_box_"+s.token+"_"+s.opened.length;
  structure(d,"save "+rec.name+" "+coords(points[0])+" "+coords(points[points.length-1])+" false disk true");
 }
 (s.stashes??=[]).push(rec);
 try{save();}catch(err){
  s.stashes.pop();
  if(rec.name)try{structure(d,"delete "+rec.name);}catch{}
  throw err;
 }
 if(!emptyCache){
  inv.clearAll();
  if(inv.emptySlotsCount!==inv.size)throw Error("inventory not cleared");
 }
 for(const cell of cells)cell.setType("minecraft:air");
 return true;
}
function restoreChest(d,s,rec){
 const pts=rec.k.split("|").map(blockAt).sort((a,b)=>a.x-b.x||a.z-b.z);
 if(!containers.has(rec.id)||!pts.every(p=>inside(s.site,p)))throw Error("invalid container record");
 const cells=pts.map(p=>d.getBlock(p));
 if(cells.some(b=>!b||(!b.isAir&&b.typeId!==rec.id)))throw Error("occupied or unloaded");
 const verified=()=>{
  if(!pts.every(p=>d.getBlock(p)?.typeId===rec.id))return false;
  const inv=d.getBlock(pts[0]).getComponent("minecraft:inventory")?.container;
  return !!inv&&inventoryMark(inv)===rec.mark;
 };
 if(!verified()){
  for(const b of cells){
   if(b.isAir)continue;
   const inv=b.getComponent("minecraft:inventory")?.container;
   if(!inv||inv.emptySlotsCount!==inv.size)throw Error("inventory changed");
  }
  if(rec.name)structure(d,"load "+rec.name+" "+coords(pts[0]));
  else cells[0].setPermutation(BlockPermutation.resolve(rec.id,rec.states));
  if(!verified())throw Error("container pending verification");
 }
 if(rec.name)try{structure(d,"delete "+rec.name);}catch(err){console.warn("[Manor] cleanup "+rec.name+" "+err);}
}
// Share normal crate presentation, including the story HUD pause. Only
// confirmed world drops are reported. Presentation never grants an item.
function notifyDrops(d,player,rows){
 if(!rows.length||!player?.id)return;
 try{
  const message=JSON.stringify([player.id,rows]);
  if(typeof system.sendScriptEvent==="function"){
   system.sendScriptEvent("sapi:reward_toast",message);
   return;
  }
  if(d.runCommand("scriptevent sapi:reward_toast "+message)?.successCount)return;
 }catch{}
 // Older script hosts may lack the server event transport.
 for(const row of rows)rewardNotice(player,...row);
}
function openBox(s,d,b,save,player){
 const before=s.opened.length,rows=[];
 const dropped=item=>rows.push(["item",item.amount,item.typeId,"","",true]);
 const message=s.site.npc?outpostLoot(s,d,b,save,dropped):loot(s,d,b,save,dropped);
 if(s.opened.length===before)return message;
 if(s.lesson)rows.push(["item",1,"minecraft:paper","转运单 · 任务档案","",false]);
 notifyDrops(d,player,rows);
 try{
  if(!hideChest(s,d,b,s.opened[before],save))throw Error("container changed");
  try{d.playSound("dig.wood",b.location,{volume:.55,pitch:.9});}catch{}
 }catch(e){console.warn("[Manor] 箱体保留或等待恢复 "+e);}
 return message;
}
function loot(s,dim,b,save,dropped){
 if(s.opened.length>=3)return "本场已搜刮 3 个箱子。";
 const inv=b.getComponent("minecraft:inventory")?.container;
 const k=inv&&chestId(s.site,dim,b,inv);
 if(!k)return "容器边界不明确，无法搜刮。";
 if(s.opened.includes(k))return "这个箱子已被搜过。";
 const rows=lootRows(inv);
 // Write the single-use marker before touching any real slots. A restart
 // closes the raid; it never replays a transfer from this journal.
 s.opened.push(k);
 try{save();}catch(err){s.opened.pop();throw err;}
 const a=b.location;let count=0;
 for(const {i,item,n}of rows){
  const drop=item.clone(),rest=item.clone();drop.amount=n;
  if(n<item.amount)rest.amount=item.amount-n;
  let spawned=false;
  try{
   inv.setItem(i,n===item.amount?undefined:rest);
   const after=inv.getItem(i);
   if((after?.amount??0)!==item.amount-n || after&&after.typeId!==item.typeId)throw Error("debit failed");
   const entity=dim.spawnItem(drop,{x:a.x+.5,y:a.y+1.1,z:a.z+.5});
   if(!entity)throw Error("drop failed");
   spawned=true;count++;dropped(drop);
  }catch(err){
   if(!spawned)inv.setItem(i,item);
   console.warn("[Manor] transfer cancelled "+k+" "+i+" "+err);
  }
 }
 return count?"箱子已攻破，掉落 "+count+" 种物资。":"箱子已攻破，没有抽到可掉落物资。";
}
// Only check neighbouring cells once a hit would open a hole.
const neighbours=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
const falling=/(?:^|[:_])(?:sand|gravel|concrete_powder|anvil|dragon_egg|pointed_dripstone)$/;
const attached=/(?:^|[:_])(?:torch|lever|button|ladder|wall_sign|frame|vine|wall_banner|tripwire_hook|coral_fan|scaffolding|piston|piston_arm_collision|hanging_sign|bell|redstone_wire|cocoa|amethyst_cluster|amethyst_bud|glow_lichen)$/;
function safeGap(dim,p,partner){
 const bounds=dim.heightRange;
 for(const [dx,dy,dz]of neighbours){
  const y=p.y+dy;
  if(dy&&partner?.y===y)continue;
  if(bounds&&(y<bounds.min||y>=bounds.max))continue;
  const b=dim.getBlock({x:p.x+dx,y,z:p.z+dz});
  if(!b||b.isLiquid||b.isWaterlogged)return false;
  if(b.isAir)continue;
  const type=b.typeId;
  if(attached.test(type))return false;
  if(dy===1&&(falling.test(type)||type.endsWith("_door")||!baseHp(type)||containers.has(type)))return false;
  if(dy===-1&&/(?:lantern|hanging_sign|pointed_dripstone|vines|hanging_roots)$/.test(type))return false;
 }
 return true;
}
function authorizedCell(site,pos){
 if(site.city||!inside(site,pos))return false;
 const hit=propertyAt(OVER,pos);
 if(hit&&(hit.p?.id!==site.id||hit.part==="fixed"||hit.part==="door"))return false;
 if(site.npc&&(pos.x<1675||pos.x>1688||pos.z<911||pos.z>925||pos.y<23||pos.y>29))return false;
 return true;
}
function upperHalf(b){
 return b.permutation.getState("upper_block_bit");
}
function openDoor(s,d,block,bottom,save){
 const top={...bottom,y:bottom.y+1};
 if(!authorizedCell(s.site,bottom)||!authorizedCell(s.site,top))return "门超出可拆范围。";
 if(s.changes.length+2>60)return "拆门还需 2 格名额。";
 const lo=d.getBlock(bottom),hi=d.getBlock(top);
 if(!lo||!hi||lo.typeId!==block.typeId||hi.typeId!==block.typeId||
    upperHalf(lo)!==false||upperHalf(hi)!==true||lo.isWaterlogged||hi.isWaterlogged||
    !safeGap(d,bottom,top)||!safeGap(d,top,bottom))return "门扇不完整或附近有附着物。";
 const rows=[hi,lo].map(b=>[keyOf(b.location),b.typeId,b.permutation.getAllStates()]);
 if(rows.some(([k])=>s.changes.some(c=>c[0]===k)))return "这扇门已拆除。";
 // Both halves are journaled before replacing the pair in a single fill.
 // Upper first in the journal so that recovery always starts with the bottom.
 s.changes.push(...rows);
 try{save();}catch(e){s.changes.splice(-2);throw e;}
 try{
  d.runCommand("fill "+coords(bottom)+" "+coords(top)+" air replace");
 }finally{
  if(d.getBlock(bottom)?.typeId===rows[1][1]&&d.getBlock(top)?.typeId===rows[0][1]){
   s.changes.splice(-2);save();
  }
 }
 if(!d.getBlock(bottom)?.isAir||!d.getBlock(top)?.isAir)return "门扇未能完全拆除。";
 return "临时拆除 "+s.changes.length+"/60 · 结束后恢复";
}
// L04 has a single 2x2 wooden barricade. Keep one health value even
// when a volley lands across the seams. Never include the perimeter door.
const panelCells=["1681,23,923","1682,23,923","1681,24,923","1682,24,923"];
function damagePanel(s,d,power,save,block,show){
 if(s.changes.length+4>60)return "剩余拆除名额不足 4 格。";
 const hp=Math.max(0,(s.panelHp??240)-power);
 if(show||!hp)blockLabel("raid",block,hp,240,"哨所门板","panel");
 if(hp>0){s.panelHp=hp;return "门板耐久 "+Math.ceil(hp)+" / 240";}
 const cells=panelCells.map(k=>d.getBlock(blockAt(k)));
 if(!cells.every(b=>b&&/^minecraft:(?:(?:spruce|oak)_)?planks$/.test(b.typeId)&&!b.isWaterlogged&&safeGap(d,b.location)))return "门板周围存在障碍，无法拆除。";
 const journal=cells.map(b=>[keyOf(b.location),b.typeId,b.permutation.getAllStates()]);
 s.changes.push(...journal);
 try{save();}catch(e){s.changes.splice(-4);throw e;}
 for(const b of cells)b.setType("minecraft:air");
 s.panelHp=0;
 return "哨所门板已击破 · 入口已打开";
}
export function breach(s,dim,block,power,save,siege=false,player,show=true){
 const pos=block.location,k=keyOf(pos),id=block.typeId;
 if(dim.id!==OVER||!Number.isFinite(power)||power<=0)return;
 if(!authorizedCell(s.site,pos))return "公共区域受保护。";
 const base=baseHp(id),box=containers.has(id),door=id.endsWith("_door");
 if(s.lesson&&box&&!s.brokeIn)return "先拆开门板或木墙。";
 if(!base||block.isWaterlogged||block.isLiquid||block.isAir)return "此处受保护。";
 if(!box&&s.changes.length>=60)return "本场最多临时拆除 60 格。";
 if(siege&&!box)power*=2;
 if(s.site.npc&&s.site.id==="L04"&&panelCells.includes(k))return damagePanel(s,dim,power,save,block,show);
 const max=Math.round(base*strength(s.site,s.level)/100);
 const bottom=door&&upperHalf(block)?{...pos,y:pos.y-1}:pos;
 const damageKey=box?(chestId(s.site,dim,block,block.getComponent("minecraft:inventory")?.container)||k):door?keyOf(bottom):k;
 const prev=s.hp.get(damageKey);
 if(!prev&&s.hp.size>=128)s.hp.delete(s.hp.keys().next().value);
 const hp=Math.max(0,(prev?.id===id?prev.hp:max)-power);
 if(show||!hp)blockLabel("raid",block,hp,max,box?"储物箱":door?"木门":"建筑",damageKey);
 if(hp>0){
  s.hp.set(damageKey,{id,hp});
  return (box?"储物箱":"建筑")+"  "+Math.ceil(hp)+" / "+max+"  §6"+"▰".repeat(Math.ceil(10*hp/max));
 }
 if(box){s.hp.delete(damageKey);return openBox(s,dim,block,save,player);}
 if(door){
  const result=openDoor(s,dim,block,bottom,save);
  if(result.startsWith("临时拆除"))s.hp.delete(damageKey);
  return result;
 }
 if(s.changes.some(c=>c[0]===k)||block.getComponent("minecraft:inventory"))return "此处受保护。";
 if(!safeGap(dim,pos))return "附近有附着物、流体或承重设施。";
 s.hp.delete(damageKey);
 const states=block.permutation.getAllStates();
 s.changes.push([k,id,states]);
 try{save();}catch(e){s.changes.pop();throw e;}
 block.setType("minecraft:air");
 return "临时拆除 "+s.changes.length+"/60 · 结束后恢复";
}
const RESTORE_BUDGET=5;
function restoreGroup(dim,s,rows){
 const cells=rows.map(([k,id,states])=>{
  const pos=blockAt(k);
  if(!authorizedCell(s.site,pos)||!baseHp(id)||containers.has(id))throw Error("invalid journal");
  const b=dim.getBlock(pos);
  if(!b||(!b.isAir&&b.typeId!==id))throw Error("occupied or unloaded");
  return {b,id,states,perm:BlockPermutation.resolve(id,states)};
 });
 if(rows.length===2){
  const [lo,hi]=cells;
  if(lo.id!==hi.id||lo.states.upper_block_bit!==false||hi.states.upper_block_bit!==true||
     keyOf({...lo.b.location,y:lo.b.location.y+1})!==rows[1][0])throw Error("invalid door pair");
 }
 for(const {b,perm} of cells)if(b.isAir||cells.length===2)b.setPermutation(perm);
 for(const {b,id} of cells)if(b.typeId!==id)throw Error("not restored");
}
// Progress cursors are in-memory only. The persistent journal always lists
// exactly what is still outstanding, including any blocked or unloaded cells.
export function restoreBlocks(dim,s){
 const boxes=s.stashes??[];
 const cursor=s.repair??={wall:s.changes.length,box:boxes.length};
 let budget=RESTORE_BUDGET;
 while(cursor.wall>0&&budget>0){
  const row=s.changes[cursor.wall-1];
  const cost=row[1].endsWith("_door")?2:1;
  if(budget<cost)break;
  if(cursor.wall<cost){cursor.wall=0;break;}
  cursor.wall-=cost;budget-=cost;
  try{
   const group=s.changes.slice(cursor.wall,cursor.wall+cost).reverse();
   restoreGroup(dim,s,group);
   s.changes.splice(cursor.wall,cost);
  }catch(e){console.warn("[Manor] 待恢复建筑 "+row[0]+" "+e);}
 }
 while(!cursor.wall&&cursor.box>0&&budget>0){
  const rec=boxes[cursor.box-1],cost=rec.k.includes("|")?2:1;
  if(budget<cost)break;
  cursor.box--;budget-=cost;
  try{restoreChest(dim,s,rec);boxes.splice(cursor.box,1);}
  catch(e){console.warn("[Manor] 待恢复箱体 "+rec.k+" "+e);}
 }
 if(!cursor.wall&&!cursor.box)s.repair=undefined;
 return s.changes.length+boxes.length;
}
