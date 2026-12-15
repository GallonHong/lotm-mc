// The navigation item is a separate, non-vanilla item. Vanilla trades and
// recipes cannot consume it. A plain resource compass isn't a menu grant.
export const NAV="sapi:menu_compass";
export function isNavigation(item){
 return !!item && (item.typeId===NAV || (item.typeId==="minecraft:compass" &&
  (item.nameTag?.includes("快捷导航菜单") || item.getLore?.().some(s=>s.includes("快速打开服务器综合菜单")))));
}
export function pinNavigation(inv,create,name){
 const target=8;
 if(!inv || inv.size<=target)return false;
 const previous=inv.getItem(target);
 if(previous?.typeId===NAV && previous.lockMode==="slot" && previous.keepOnDeath && previous.nameTag===name)return true;
 if(previous?.lockMode==="slot" && !isNavigation(previous))return false;
 let source=-1,free=-1;
 for(let i=0;i<inv.size;i++){
  const item=inv.getItem(i);
  if(!item && free<0)free=i;
  if(item?.amount===1 && isNavigation(item) && (source<0 || i===target))source=i;
 }
 const slot=source>=0?source:free;
 if(previous && slot<0)return false;
 const pin=create(NAV,1);
 pin.nameTag=name;
 pin.setLore(["§8右键打开幸存者联盟","§7专属导航 · 固定在快捷栏第九格"]);
 pin.lockMode="slot";pin.keepOnDeath=true;
 const old=slot>=0?inv.getItem(slot):undefined;
 try{
  if(slot>=0 && slot!==target)inv.setItem(slot,previous);
  inv.setItem(target,pin);
  const pinned=inv.getItem(target);
  if(pinned?.typeId!==NAV || pinned.lockMode!=="slot" || !pinned.keepOnDeath)throw Error("navigation lock failed");
 }catch(e){
  inv.setItem(target,previous);
  if(slot>=0 && slot!==target)inv.setItem(slot,old);
  throw e;
 }
 // Remove duplicate grants only, after the pinned replacement is confirmed.
 for(let i=0;i<inv.size;i++){
  if(i===target)continue;
  const other=inv.getItem(i);
  if(isNavigation(other) && other.amount===1)inv.setItem(i,undefined);
 }
 return true;
}
