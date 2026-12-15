import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=f=>readFileSync(new URL("../sapi_server_bp/scripts/"+f+".js",import.meta.url),"utf8").replaceAll("\r","");
const plain=f=>read(f).replace(/^import .*$/gm,"").replaceAll("export ","");
const config=read("config").match(/land: (\{[\s\S]*?\n \}),\n shop:/)[1];
const Config={land:Function("return ("+config+")")()};
let count=0,fail="",shown,onClick;
const values=new Map();
const world={getDynamicProperty(k){count++;return values.get(k)},setDynamicProperty(k,v){
 if(fail&&k.includes(fail)){fail="";throw Error("simulated storage failure")}
 if(v===undefined)values.delete(k);else values.set(k,v);
},getAllPlayers(){return [p,other]}};
const Utils={getPlotKey:(d,x,z)=>"plt_"+d.replace("minecraft:","")+"_"+x+"_"+z,
 getChunkCoords:({x,z})=>({chunkX:Math.floor(x/16),chunkZ:Math.floor(z/16)}),
 isAdmin:p=>p.admin,isValid:p=>p.valid,tell(p,t){p.last=t},sound:{rareWin(){},success(){}},showForm(p,f,cb){shown=f;onClick=i=>cb({selection:i,canceled:false})}};
const EconomyManager={getBalance:p=>p.money,setBalance:(p,n)=>p.money=n,addBalance:(p,n)=>p.money+=n,removeBalance(p,n){if(p.money<n)return false;p.money-=n;return true}};
const profile=(id)=>{
 const props=new Map();
 return {id,name:"P"+id,money:500000,valid:true,dimension:{id:"minecraft:overworld"},location:{x:8,y:10,z:8},
  tags:new Set(),hasTag(k){return this.tags.has(k)},getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v)};
};
class Form{buttons=[];title(v){this.text=v;return this}body(v){this.desc=v;return this}button(t){this.buttons.push(t);return this}}
const p=profile("a"),other=profile("b"),dim=p.dimension.id;
const env={world,Utils,Config,EconomyManager,system:{currentTick:55,run:f=>f()},allowOrdinaryAction:p=>!p.lock,
 AuditManager:{log(){}},PlotSafeZone:{invalidate(){}},Integration:{isApocalypseSafeChunk:()=>false},RegionManager:{isLandClaimAllowed:()=>true},ActionFormData:Form,
 console:{warn(){},error:console.error}};
function load(f,fields){
 const code=plain(f);
 const methods=Function(...Object.keys(env),code+";return {"+fields+"}")( ...Object.values(env));
 Object.assign(env,methods);return methods;
}
load("data/propertyCatalog","properties,structuralCells");
const registry=load("modules/propertyRegistry","reserved,book,saveBook,owned,propertyAt,rule,authorized,enterable,byId,catalog,entrance,touchesExisting");
const {reserved,book,saveBook,owned,propertyAt,rule,enterable,byId,catalog}=registry;
const {purchase,release,showEstates,details,members}=load("modules/propertyMarket","purchase,release,showEstates,details,members");
const {LandManager:L}=load("modules/land","LandManager");
L.showPlotBoundary=()=>{};
for(const file of ["modules/propertyMarket","modules/propertyRegistry"]){
 assert(!/runInterval|playerSpawn|playerLeave|getEntities\(|activeDays|lastOnline/.test(read(file)));
}
assert.equal(catalog.length,56);
const locate=(unit,player=p)=>{const [x,y,z]=unit.point;player.location={x:x+.5,y,z:z+.5}};
const boxes=catalog.filter(u=>u.kind==="island");
assert.equal(boxes.length,40);
for(const [i,{bounds:[x,z,X,Z],base,id,area}]of boxes.entries()){
 assert.equal(area,(X-x+1)*(Z-z+1));
 for(const u of boxes.slice(i+1)){const [l,t,r,b]=u.bounds;assert(X<l||x>r||Z<t||z>b)}
 if(i>=4)assert.equal(propertyAt(dim,{x,y:base+1,z}).p.id,id);
}
for(const u of catalog){
 locate(u);
 assert.equal(registry.entrance({dimension:p.dimension,location:{x:u.plate[0],y:u.plate[1],z:u.plate[2]}}).p.id,u.id);
 for(const [x,y,z] of u.doors){
  for(const dy of [0,1])assert.equal(propertyAt(dim,{x,y:y+dy,z}).p.id,u.id);
  assert(reserved(dim,x>>4,z>>4));
 }
 for(const [a,b,c,A,B,C]of u.rooms||[])for(let x=a;x<=A;x++)for(let z=c;z<=C;z++){
  const hit=propertyAt(dim,{x,y:b,z});
  assert(hit.part==="fixed"||hit.p.id===u.id);
  assert.equal(rule(p,{x,y:b,z},"allowBreak"),false);
  assert.equal(rule(p,{x,y:b-1,z},"allowBreak"),false);
 }
}
const a=byId.get("A101"),next=byId.get("A102"),isle=byId.get("L05");
const post=byId.get("L04");locate(post);
assert(post.outpost);assert(!purchase(p,post,0));assert(!book(post).owner);
locate(a);locate(a,other);
assert(!purchase(p,a,0));p.tags.add("hope_ch2_paid");other.tags.add("hope_ch2_paid");
p.tags.add("hope_trial_active");assert(!purchase(p,a,0));p.tags.clear();p.tags.add("hope_ch2_paid");
p.money=1;assert(!purchase(p,a,0));assert.equal(p.money,1);p.money=500000;
fail="estate_v1_A101";assert(!purchase(p,a,0));assert.equal(p.money,500000);assert(!book(a).owner);
showEstates(p,()=>{});onClick(0);onClick(0);assert(shown.buttons.some(t=>t.startsWith("§a购买")));
onClick(shown.buttons.findIndex(t=>t.startsWith("§a购买")));onClick(0);
assert.equal(book(a).owner,p.id);assert.equal(p.money,500000-a.price);
assert(!purchase(other,a,0));assert.equal(other.money,500000);
world.getAllPlayers=()=>[p];members(p,a,book(a),()=>{});
assert.match(shown.buttons[0],/添加共建/);onClick(0);assert.match(shown.desc,/暂无可添加/);
world.getAllPlayers=()=>[p,other];onClick(0);assert.equal(shown.buttons[0],other.name);onClick(0);onClick(0);
assert(enterable(other,a));onClick(shown.buttons.findIndex(t=>t.includes('移除共建')));assert(!enterable(other,a));
showEstates(p,()=>{});assert.equal(shown.buttons.length,6);assert(!shown.buttons.some(t=>t.includes("动荡之城")));onClick(3);
assert(shown.buttons.some(t=>t.includes('A101')));
assert(!enterable(other,a));
assert(!purchase(p,next,0));
const loc={x:2444,y:17,z:2031};
assert(rule(p,loc,"allowPlace"));assert(!rule(other,loc,"allowPlace"));
assert(!rule(p,{x:2448,y:17,z:2031},"allowBreak"));assert(!rule(p,{x:2449,y:17,z:2031},"allowBreak"));
assert(!rule(p,{x:2442,y:18,z:2037},"allowBreak"));
assert.equal(propertyAt(dim,{x:2469,y:21,z:1985}),null);
assert.equal(propertyAt(dim,{x:2524,y:17,z:1997}),null);
assert.equal(propertyAt("minecraft:nether",loc),null);
saveBook(a,book(a),{members:[{id:other.id,name:other.name}]});assert(rule(other,loc,"allowPlace"));
assert(!release(other,a,book(a).rev));saveBook(a,book(a),{members:[]});assert(!rule(other,loc,"allowPlace"));
locate(isle);assert(purchase(p,isle,0));assert(owned(p,"city")&&owned(p,"island"));
assert(!purchase(p,boxes[5],0));
assert.equal(boxes.filter(u=>u.district==="camp").length,26);
for(const id of ["L13","L14","M01","M26"]){const u=byId.get(id);locate(u);assert(!purchase(p,u,0));}
assert(!release(p,a,book(a).rev));locate(a);
let rev=book(a).rev,n=p.money;
fail="estate_v1_A101";assert(!release(p,a,rev));assert.equal(p.money,n);assert.equal(book(a).owner,p.id);
assert(release(p,a,rev));assert(!release(p,a,rev));assert.equal(p.money,n+a.price*.6);
assert(book(a).frozen);assert(!purchase(other,a,book(a).rev));
assert(!purchase(p,next,book(next).rev));
other.admin=true;details(other,a,()=>{});onClick(0);onClick(0);
assert(!book(a).frozen);assert(purchase(other,a,book(a).rev));other.admin=false;
assert(!rule(p,loc,"allowBreak"));
count=0;for(let i=0;i<50000;i++){rule(other,loc,"allowBreak");propertyAt(dim,{x:i%150,y:15,z:50});}
assert.equal(count,0);
const here=(x,z=0)=>{p.location={x:x*16+1,y:45,z:z*16+1};return L.quote(p)};
let before=p.money;const stale=here(0);here(1);assert(!L.claimCurrentChunk(p,stale));assert.equal(p.money,before);
fail="plt_";assert(!L.claimCurrentChunk(p,here(0)));assert.equal(p.money,before);
for(let i=0;i<4;i++){
 const q=here(i);assert.equal(q.price,[8000,15000,25000,40000][i]);assert(L.claimCurrentChunk(p,q));
 if(i===0){assert(here(1,1).error);assert(here(2).error)}
}
assert(here(4).error);assert.equal(before-p.money,88000);
const first=L.personal(p)[0];assert(!L.sellPlot(p,L.personal(p)[1]));
assert(L.sellPlot(p,first));assert(!L.sellPlot(p,first));assert.equal(before-p.money,83200);
assert.equal(here(0).price,8000);assert(L.claimCurrentChunk(p,here(0)));
assert(here(1890>>4,520>>4).error);
assert.equal(L.refund({}),1800);
const camp=byId.get('M26');locate(camp,other);
showEstates(other,()=>{});onClick(shown.buttons.findIndex(t=>t.includes('私人营地庄园')));
assert.equal(shown.buttons.filter(t=>/^M[0-9]{2}/.test(t)).length,26);
assert(purchase(other,camp,0));assert.equal(book(camp).owner,other.id);
locate(byId.get('L13'),other);assert(!purchase(other,byId.get('L13'),0));
console.log("PASS 56 properties: permissions, 40 rectangles, sale/relist, chapter gate, anti-replay, rollback, adjacent slots, zero storage reads in 100k warm lookups.");
