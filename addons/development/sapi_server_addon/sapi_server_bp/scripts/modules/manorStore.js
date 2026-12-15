import {world} from "@minecraft/server";
import {catalog,book,propertyAt} from "./propertyRegistry.js";
import {Utils} from "../utils.js";
import {EconomyManager} from "./economy.js";
import {DAY,OVER,keyOf,dayStamp,capacity,policies,policyPrice,upgrades} from "./manorRules.js";

const plots=new Map(),groups=new Map();
let indexed=false;
export const get=(key,def)=>{const raw=world.getDynamicProperty(key);return raw===undefined?def:JSON.parse(raw);};
export const put=(key,value)=>world.setDynamicProperty(key,value===undefined?undefined:JSON.stringify(value));
export const stateKey=s=>"sapi:manor:"+s.id;
export const accountKey=id=>"sapi:raid_account:"+id;
export function account(id,now=Date.now()){
 const a=get(accountKey(id),{});
 if(a.day!==dayStamp(now)){a.day=dayStamp(now);a.count=0;}
 return a;
}
export function record(site){
 const r=get(stateKey(site),null);
 if(r&&r.owner===site.owner&&r.since===site.since)return r;
 return {owner:site.owner,since:site.since,level:1,rev:0,insured:0,guard:site.since+3*DAY,history:[]};
}
export function commit(site,r){
 put(stateKey(site),{...r,rev:r.rev+1});
}
export function indexPlot(key,p){
 const prior=plots.get(key);
 if(prior){
  const group=groups.get(prior.ownerId);group.delete(key);if(!group.size)groups.delete(prior.ownerId);
  plots.delete(key);
 }
 if(!p?.ownerId||p.isGuildPlot||p.dimension!==OVER||p.id!==key)return;
 if(!groups.has(p.ownerId))groups.set(p.ownerId,new Map());
 plots.set(key,p);groups.get(p.ownerId).set(key,p);
}
// Only existing claim keys are decoded on startup. Sales/edits maintain the index.
export function indexPlots(){
 if(indexed)return;
 for(const key of world.getDynamicPropertyIds()){
  if(!key.startsWith("plt_overworld_"))continue;
  try{indexPlot(key,get(key,null));}catch{console.warn("[Manor] Invalid plot "+key);}
 }
 indexed=true;
}
function estate(p){
 if(!p)return;
 const b=book(p);
 if(!b.owner||b.frozen)return;
 const city=p.kind==="city";
 return {id:p.id,label:p.id+" · "+p.name,owner:b.owner,name:b.ownerName,estate:true,city,
  since:b.since||0,members:(b.members||[]).map(m=>m.name),
  boxes:city?p.rooms:[[p.bounds[0],p.base,p.bounds[1],p.bounds[2],p.base+31,p.bounds[3]]],gate:p.gate};
}
function camp(owner){
 const group=groups.get(owner);
 if(!group?.size)return;
 const rows=Array.from(group.values()),p=rows[0];
 return {id:"W"+owner,label:"野外营地 · "+rows.length+" 块",name:p.ownerName,owner,estate:false,
  since:Math.min(...rows.map(r=>r.manorSince??r.claimTime??0)),
  members:[...new Set(rows.flatMap(r=>r.members||[]))],
  boxes:rows.map(r=>[r.chunkX*16,-64,r.chunkZ*16,r.chunkX*16+15,319,r.chunkZ*16+15])};
}
export function siteAt(dim,point){
 if(dim!==OVER)return;
 const hit=propertyAt(dim,point);
 if(hit)return hit.p?estate(hit.p):undefined;
 const p=plots.get(Utils.getPlotKey(dim,Math.floor(point.x/16),Math.floor(point.z/16)));
 if(p)return camp(p.ownerId);
}
export function siteById(id){
 return id.startsWith("W")?camp(id.slice(1)):estate(catalog.find(p=>p.id===id));
}
export function homes(owner){
 const list=[];
 for(const p of catalog)if(p.kind==="island"&&book(p).owner===owner){
  const s=estate(p);if(s)list.push(s);
 }
 const c=camp(owner);if(c)list.push(c);
 return list;
}
export function* targets(){
 for(const p of catalog)if(p.kind==="island"){
  const s=estate(p);if(s)yield s;
 }
 for(const owner of groups.keys())yield camp(owner);
}
export function safeKey(s){return "sapi:manor_safes:"+s.id;}
export function safes(s){
 const ids=get(safeKey(s),{});
 if(!s.estate)for(const k of Object.keys(ids)){
  const [x,,z]=k.split(",").map(Number);
  if(!s.boxes.some(([l,,t,r,,b])=>l<=x&&x<=r&&t<=z&&z<=b))delete ids[k];
 }
 return ids;
}
export function track(safe,remove=false){
 const s=siteAt(safe.dimension.id,safe.location);
 if(!s)return;
 const k=keyOf(safe.location),ids=safes(s);
 if(remove){if(ids[k]!==safe.id)return;delete ids[k];}
 else {if(ids[k]===safe.id)return;ids[k]=safe.id;}
 put(safeKey(s),ids);
}
export function space(dim,point){
 const s=siteAt(dim,point);
 return !s||Object.keys(safes(s)).length<capacity(s,record(s).level);
}
export function transact(p,view,rev,index,now=Date.now()){
 const s=siteById(view.id);
 if(!s||s.owner!==p.id||s.since!==view.since||s.city)return "产权已变更。";
 const r=record(s);
 if(r.rev!==rev)return "资料已变更，请重新确认。";
 const upgrade=index===-1;
 if(upgrade&&!upgrades[r.level])return "已达满级。";
 if(!upgrade&&(!policies[index]||account(p.id,now).banUntil>now))return "主动入侵后 24 小时内不能投保。";
 const spec=upgrade?upgrades[r.level]:{price:policyPrice(s,index),parts:{}};
 const funds=EconomyManager.getBalance(p);
 if(funds<spec.price)return "金币不足。";
 const bag=p.getComponent("minecraft:inventory")?.container,changes=[];
 if(!bag)return "背包不可用。";
 const needed=new Map(Object.entries(spec.parts).map(([k,n])=>["test_gun:part_"+k,n]));
 for(let i=0;i<bag.size&&needed.size;i++){
  const item=bag.getItem(i),n=needed.get(item?.typeId);
  if(!n||item.keepOnDeath||(item.lockMode&&item.lockMode!=="none")||item.getLore?.().some(t=>/任务|绑定|PVP_MATCH/.test(t)))continue;
  const used=Math.min(n,item.amount);
  changes.push({i,item,used});
  if(n===used)needed.delete(item.typeId);else needed.set(item.typeId,n-used);
 }
 if(needed.size)return "半成品不足，未扣款。";
 if(upgrade)r.level++;
 else r.insured=Math.max(now,r.insured,r.guard)+policies[index][0]*DAY;
 try{
  if(!EconomyManager.removeBalance(p,spec.price))return "扣款失败。";
  for(const {i,item,used}of changes){
   const rest=item.clone();if(used<item.amount)rest.amount-=used;
   bag.setItem(i,used<item.amount?rest:undefined);
   if((bag.getItem(i)?.amount||0)!==item.amount-used)throw Error("inventory write");
  }
  commit(s,r);
 }catch(err){
  for(const c of changes)bag.setItem(c.i,c.item);
  EconomyManager.setBalance(p,funds);console.warn("[Manor] purchase rollback "+err);return "操作失败，已撤销扣款。";
 }
 return upgrade?"已升至 Lv."+r.level:"已续保 "+policies[index][0]+" 天。";
}
