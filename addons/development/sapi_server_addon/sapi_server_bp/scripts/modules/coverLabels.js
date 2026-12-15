import {system} from "@minecraft/server";
const pools=new Map();
function remove(row){try{row.entity.remove();}catch{}}
export function clearLabels(scope){
 const pool=pools.get(scope);
 if(!pool)return;
 for(const row of pool.values())remove(row);
 pools.delete(scope);
}
function retire(scope,pool,key,row){
 if(pool.get(key)!==row)return;
 const remaining=row.until-system.currentTick;
 if(remaining>0){system.runTimeout(()=>retire(scope,pool,key,row),remaining);return;}
 remove(row);pool.delete(key);
 if(!pool.size)pools.delete(scope);
}
export function blockLabel(scope,block,hp,max,title="",id){
 const {x,y,z}=block.location,key=id??[x,y,z].join(",");
 let pool=pools.get(scope),row=pool?.get(key);
 if(!(hp>0)){
  if(row){remove(row);pool.delete(key);}
  return;
 }
 try{
  if(!pool){pool=new Map();pools.set(scope,pool);}
  const now=system.currentTick,ttl=title?60:24;
  if(row && (now-row.birth>95 || !row.entity.isValid())){remove(row);pool.delete(key);row=null;}
  if(!row){
   if(pool.size>=4){
    const [old,entry]=pool.entries().next().value;
    remove(entry);pool.delete(old);
   }
   const entity=block.dimension.spawnEntity("sapi:cover_label",{x:x+.5,y:y+1.04,z:z+.5});
   row={entity,birth:now,until:now+ttl};pool.set(key,row);
   system.runTimeout(()=>retire(scope,pool,key,row),ttl);
  }
  row.until=now+ttl;
  const ratio=hp/max,units=title?10:6,fill=Math.ceil(units*ratio);
  const text=(title?"§f"+title+"  "+Math.ceil(hp)+" / "+max+"\n":"")+
   (ratio>.6?"§a":ratio>.3?"§e":"§c")+"▰".repeat(fill)+"§8"+"▰".repeat(units-fill);
  if(row.text!==text){row.entity.nameTag=text;row.text=text;}
 }catch{} // Display failure never changes block damage.
}
