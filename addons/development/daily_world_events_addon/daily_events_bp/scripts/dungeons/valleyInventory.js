// Snapshot only at entry. Keep native stacks in place so durability, enchantments,
// custom properties and use of the player's own supplies remain intact.
const KEY="daily:valley_inventory_v1";
const KIT="daily:valley_kit_v1";
function slots(p){
 const bag=p.getComponent("minecraft:inventory")?.container;
 const gear=p.getComponent("minecraft:equippable");
 if(!bag || !gear)throw Error("inventory unavailable");
 const rows=[];
 for(let n=0;n<bag.size;n++)rows.push({slot:n,item:bag.getItem(n),write:v=>bag.setItem(n,v)});
 // Mainhand is already included in the hotbar.
 for(const slot of ["Head","Chest","Legs","Feet","Offhand"]){
  rows.push({slot,item:gear.getEquipment(slot),write:v=>{
   if(!gear.setEquipment(slot,v))throw Error("equipment "+slot);
  }});
 }
 return rows.filter(row=>row.item);
}
function mark(item){
 // Prioritize named/enchanted originals when the same item type is found again.
 let ench=[];
 try {ench=item.getComponent("minecraft:enchantable")?.getEnchantments()?.map(e=>[e.type.id,e.level]).sort()||[];}catch{}
 const s=JSON.stringify([item.nameTag||"",item.getLore(),ench]);
 let h=2166136261;
 for(let k=0;k<s.length;k++)h=Math.imul(h^s.charCodeAt(k),16777619);
 return h>>>0;
}
export function beginValleyInventory(p,id){
 try{
  const raw=p.getDynamicProperty(KEY);
  if(raw)return JSON.parse(raw).id===id;
  const rows=slots(p).map(({slot,item})=>[slot,item.typeId,item.amount,mark(item)]);
  const value=JSON.stringify({id,rows});
  p.setDynamicProperty(KEY,value);
  if(p.getDynamicProperty(KEY)!==value)return false;
  p.setDynamicProperty(KIT,undefined);
  return true;
 }catch(err){console.warn("[Valley] inventory entry "+err);return false;}
}
export function endValleyInventory(p,id){
 try{
  const raw=p.getDynamicProperty(KEY);
  if(!raw)return true; // Legacy session: no safe baseline for a bulk cleanup.
  const saved=JSON.parse(raw);
  if(!id || saved.id!==id || !Array.isArray(saved.rows) ||
   saved.rows.some(r=>!Array.isArray(r)||typeof r[1]!=="string"||!Number.isInteger(r[2])||r[2]<1))return false;
  const live=slots(p);
  for(const r of live){r.keep=0;r.mark=mark(r.item);}
  // Match across the whole inventory before trimming. Prefer metadata, then
  // original position. A moved, renamed or worn item can still use its type quota.
  for(const pass of [0,1,2,3])for(const old of saved.rows){
   if(!old[2])continue;
   for(const r of live){
    if(old[1]!==r.item.typeId || (pass<2 && old[3]!==r.mark) || (pass%2===0 && old[0]!==r.slot))continue;
    const n=Math.min(old[2],r.item.amount-r.keep);
    r.keep+=n;old[2]-=n;
    if(!old[2])break;
   }
  }
  for(const r of live){
   if(r.keep===r.item.amount)continue;
   if(!r.keep)r.write(undefined);
   else {r.item.amount=r.keep;r.write(r.item);}
  }
  p.setDynamicProperty(KIT,undefined);
  p.setDynamicProperty(KEY,undefined);
  return true;
 }catch(err){console.warn("[Valley] inventory exit "+err);return false;}
}
