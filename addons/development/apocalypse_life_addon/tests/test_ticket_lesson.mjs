import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../apocalypse_life_bp/scripts/arcade/ArcadeSystem.js",import.meta.url),"utf8");
const TICKET_ITEM=source.match(/var TICKET_ITEM = "([^"]+)"/)[1];
const count=Number(source.match(/const TICKET_DEPOSIT_HOLD_TICKS = (\d+)/)[1]);
const handlers={},events=[],inventory=[],system6={currentTick:1};
let balance=0,broken=false,slotFailure=false;
const c={getItem:i=>inventory[i],size:36,setItem(i,item){
 if(slotFailure&&i===4&&!item)throw Error('write');
 inventory[i]=item;
}};
const p={id:"student",typeId:"minecraft:player",isValid:true,selectedSlotIndex:0,isSneaking:false,
 onScreenDisplay:{setActionBar(){}},playSound(){},runCommand:cmd=>events.push(cmd),hasTag:id=>id==="hope_orientation"};
const score={getScore:()=>balance,setScore(_,n){if(!broken)balance=n;}};
const world4={afterEvents:new Proxy({},{get:(_,name)=>({subscribe:f=>handlers[name]=f})})};
const deps={system6,world4,inv:()=>c,getTicketObjective:()=>score,TICKET_DEPOSIT_HOLD_TICKS:count,TICKET_ITEM,
 safe:fn=>{try{return fn();}catch{}},ActiveMap:class extends Map{constructor(){super();}}};
const tick=Function(...Object.keys(deps),source.slice(source.indexOf('function renderHoldBar('),source.indexOf('function getPlayerMoney('))+
 "\ninitTicketDeposit();return tickTicketHolds;")(...Object.values(deps));
const card=n=>({typeId:TICKET_ITEM,amount:n});
const start=()=>handlers.itemStartUse({itemStack:inventory[0],source:p});
function wait(n){system6.currentTick+=n;tick();}
inventory[0]=card(20);inventory[4]=card(6);inventory[5]={typeId:'minecraft:paper',amount:4};
start();wait(count-1);handlers.itemReleaseUse({source:p});wait(10);assert.equal(balance,0);
start();wait(count);assert.equal(balance,20);assert(!inventory[0]);assert.equal(inventory[4].amount,6);
assert.deepEqual(events,["scriptevent hope:lesson deposit"]);
inventory[0]=card(9);p.isSneaking=true;
for(const fail of ["score","bag"]){
 broken=fail==="score";slotFailure=fail==="bag";start();wait(count);
 assert.equal(balance,20);assert.equal(inventory[0].amount,9);assert.equal(inventory[4].amount,6);
 assert.equal(events.length,1);
}
broken=slotFailure=false;start();wait(count);
assert(!inventory[0]&&!inventory[4]);assert.equal(balance,35);
assert.equal(inventory[5].amount,4);assert.equal(events.length,2);
console.log("Short release, held stack, sneak deposit, inventory rollback and confirmed credit passed.");
