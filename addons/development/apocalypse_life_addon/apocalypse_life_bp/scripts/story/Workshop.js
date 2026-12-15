import { ItemStack } from "@minecraft/server";

const iron="minecraft:iron_ingot", copper="minecraft:copper_ingot", stick="minecraft:stick";
const common=[[iron,3],[copper,1],[stick,2]];
const basic="铁锭×3  铜锭×1  木棍×2";
export const plans=[
 ["Glock-18","glock",common,basic,"ammo_45acp",48],
 ["蒙德拉贡","echo_single",common,basic,"ammo_rifle",24],
 ["废铁","scrap_single",common,basic,"ammo_shotgun",16],
 ["暴徒·碎骨棍","tactical_shovel",[["minecraft:iron_block",1],[stick,2]],"铁块×1  木棍×2"]
].map(([name,key,cost,detail,ammo,count])=>({name,id:"test_gun:"+key,cost,detail,
 supply:ammo?[["test_gun:"+ammo,count]]:[["ab_ve:bandage",2]]}));
export const findPlan=id=>plans.find(q=>q.id===id);

// Stage edits to just the affected slots. A full bag, stale form or missing
// material must leave both the inventory and the saved chapter unchanged.
export function trade(p,cost,gifts,commit){
 const bag=p.getComponent("minecraft:inventory").container;
 const edits=new Map();
 const read=i=>edits.has(i)?edits.get(i):bag.getItem(i);
 for(const [id,n] of cost){
  let left=n;
  for(let i=0;i<bag.size && left;i++){
   const item=read(i);
   if(item?.typeId!==id || item.lockMode==="slot" || item.nameTag || item.getLore().length)continue;
   const take=Math.min(left,item.amount);
   left-=take;
   if(take===item.amount)edits.set(i,undefined);
   else{item.amount-=take;edits.set(i,item);}
  }
  if(left){p.sendMessage("§e材料不足，请核对配方。带自定义名称或说明的物品不会被消耗。");return false;}
 }
 for(const [id,n,label] of gifts){
  const gift=new ItemStack(id,1);
  if(label)gift.nameTag=label;
  let left=n;
  for(let pass=0;pass<2 && left;pass++)for(let i=0;i<bag.size && left;i++){
   const item=read(i);
   if(pass?item:!item?.isStackableWith(gift))continue;
   const qty=item?.amount??0, add=Math.min(gift.maxAmount-qty,left);
   if(!add)continue;
   const next=item??gift.clone();
   next.amount=qty+add;edits.set(i,next);left-=add;
  }
  if(left){p.sendMessage("§e背包空间不足。腾出空位后再来，材料和进度已保留。");return false;}
 }
 const undo=[];
 try{
  for(const [i,next] of edits){undo.push([i,bag.getItem(i)]);bag.setItem(i,next);}
  commit();
 }catch(error){
  for(const [i,old] of undo.reverse())bag.setItem(i,old);
  throw error;
 }
 return true;
}
