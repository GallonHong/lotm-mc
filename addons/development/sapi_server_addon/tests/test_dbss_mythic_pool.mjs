import {strict as assert} from "node:assert";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";

// Optional directory argument also exercises an extracted shipping pack.
const path = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + "/") : new URL("../sapi_server_bp/scripts/",import.meta.url);
const read = name => readFileSync(new URL(name,path),"utf8");
const pools = await import("data:text/javascript;base64,"+Buffer.from(read("data/lotteryPools.js")).toString("base64"));
const dbss = pools.DBSS_MYTHIC_PRESET;
const old = "preset_leg_dbss";
const item = "test_gun:blueprint_dbss";
const activeKey = "sapi:lottery:active_leg_preset";
const openKey = "sapi:lottery:dbss_open";
assert.equal(dbss.presetCategory,"mythic");
assert(!pools.LEGENDARY_PRESET_POOLS.some(p=>p.id===old || p.items.some(i=>i.id===item)));
assert.equal(pools.BUILT_IN_LOTTERY_POOLS.filter(p=>p.items.some(i=>i.id===item)).length,1);
assert.deepEqual([dbss.singleCost,dbss.tenCost,dbss.pityThreshold],[4000,40000,30]);
assert.equal(dbss.items.reduce((sum,i)=>sum+i.weight,0),100);
assert.deepEqual(dbss.items.filter(i=>i.isPityTarget).map(i=>[i.id,i.weight,i.rarity]),[[item,2,"mythic"]]);
const globals=new Map(), props=new Map(), drops=[], spend=[];
const world={getDynamicProperty:k=>globals.get(k),setDynamicProperty:(k,v)=>globals.set(k,v)};
const player={name:"tester",getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v)};
class ActionFormData{
 buttons=[];
 title(){return this;}
 body(text){this.text=text;return this;}
 button(label){this.buttons.push(label);return this;}
}
let ui;
const industry=await import("data:text/javascript;base64,"+Buffer.from(read("data/industry.js")).toString("base64"));
const rng=Object.create(Math);
const cards=[];
const mocks={system:{runTimeout:fn=>fn()},rewardIcons:{},...industry,world,Math:rng,rewardNotice:(_,kind,n,id)=>cards.push([kind,n,id]),ActionFormData,allowOrdinaryAction:()=>true,
 Config:{lottery:{rarities:pools.LOTTERY_RARITIES}},
 Utils:{isAdmin:()=>true,showForm:(_,form,cb)=>ui={form,cb},giveItem:(_,id)=>drops.push(id),broadcast(){},tell(){},formatCurrency:String},
 EconomyManager:{hasBalance:()=>true,removeBalance:(_,n)=>spend.push(n),getBalance:()=>50000},...pools};
const source=read("modules/lottery.js").replace(/^import [\s\S]*?;\s*/gm,"").replace("export class LotteryManager","class LotteryManager");
const manager=Function(...Object.keys(mocks),source+";return LotteryManager;")(...Object.values(mocks));
manager.getMaxStack=()=>64;

const visible=()=>manager.getPools().filter(p=>p.id===dbss.id).length;
assert.equal(visible(),0);
globals.set(activeKey,old);
assert.equal(visible(),1);
assert.equal(globals.get(activeKey),"");
assert.equal(globals.get(openKey),true);
assert(!manager.setActiveLegPresetId(old));
assert(!manager.setActiveLegPresetId(dbss.id));
const leg=pools.LEGENDARY_PRESET_POOLS[0];
assert(manager.setActiveLegPresetId(leg.id));
manager.savePityMap(player,{[old]:29,[leg.id]:7});
assert.equal(manager.getPityStatus(player,dbss).remaining,1);
manager.openPoolActionUI(player,dbss);
assert.match(ui.form.text,/猎魔血契.*恶魔夺舍.*1\.5秒.*60秒/);
manager.executeDraw(player,dbss);
assert.deepEqual(drops,[item]);
assert.deepEqual(spend,[4000]);
assert.deepEqual(manager.getPityMap(player),{[dbss.id]:0,[leg.id]:7});
function toggle(){
 manager.openAdminPoolManager(player);
 const index=ui.form.buttons.findIndex(label=>label.includes("DBSS"));
 assert(index>=0);
 ui.cb({selection:index});
}
toggle();
assert.equal(visible(),0);
manager.executeDraw(player,dbss);
assert.deepEqual(spend,[4000]);
assert.equal(manager.getActiveLegPresetId(),leg.id);
toggle();
assert.equal(visible(),1);
assert.equal(manager.getActiveLegPresetId(),leg.id);
console.log("DBSS mythic pricing, pool migration, forced draw, pity reset and admin toggle passed.");


// A retired menu cannot charge coins. All seven high-grade parts are real awards in
// the active preset, and a material result still advances the original pity.
const obsolete="industry_materials_v1";
assert(!manager.getPools().some(p=>p.id===obsolete));
manager.executeDraw(player,{id:obsolete});
assert.deepEqual(spend,[4000]);
const active=manager.getPools().find(p=>p.id===dbss.id);
manager.openPoolActionUI(player,active);
assert.match(ui.form.text,/传说 6%.*神话 1.2%/);
manager.openPoolPrizesPreviewUI(player,active);
const preview=ui.form.text;
const total=active.items.reduce((s,i)=>s+i.weight,0);
let start=0;
for(const row of active.items){
 if(row.key?.startsWith("bonus_material_")&&["legendary","mythic"].includes(row.rarity)){
  assert(preview.includes(row.name));
  rng.random=()=>(start+row.weight/2)/total;
  manager.executeDraw(player,active);
  assert.equal(drops.at(-1),row.id);
  assert.deepEqual(cards.at(-1),["item",1,row.id]);
 }
 start+=row.weight;
}
assert.equal(cards.length,8);
assert.deepEqual(cards[0],["item",1,item]);
assert.deepEqual(manager.getPityMap(player),{[dbss.id]:7,[leg.id]:7});
rng.random=()=>.999999;
manager.savePityMap(player,{[dbss.id]:27,[leg.id]:7});
manager.executeDraw(player,active,10);
assert.equal(drops.at(-8),item);
assert.equal(spend.at(-1),active.tenCost);
assert.deepEqual(manager.getPityMap(player),{[dbss.id]:7,[leg.id]:7});
console.log("Removed material pool, preview, seven part drops and ten-draw pity passed.");
