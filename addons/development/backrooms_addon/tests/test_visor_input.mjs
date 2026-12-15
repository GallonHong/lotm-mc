import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../backrooms_bp/scripts/main.js',import.meta.url),'utf8');
const events={},ks={afterEvents:{}};
for(const k of ['playerHotbarSelectedSlotChange','playerInventoryItemChange','playerLeave'])
 ks.afterEvents[k]={subscribe:fn=>events[k]=fn};
const visor='xp_backrooms:spectral_visor';
const check=Function('ks','tn','q','gs','bs','Tc','hi','gi','brSafe',code.slice(code.indexOf('const brVisorTargets='),code.indexOf('function gi(t,e=!0)'))+';return {dp,brScanInput}')(
 ks,visor,{get:t=>t},'sneak','night_vision','proxy','owner',()=>{},fn=>fn());
let item,created=0,removed=0;
const p={isSneaking:true,id:'p',name:'test',getEffect:()=>({duration:300}),getDynamicProperty:()=>false,
 getHeadLocation:()=>({}),getRotation:()=>({}),getComponent:()=>({getEquipment:k=>k==='Head'?{typeId:visor}:item}),
 dimension:{id:'liminal',spawnEntity(){created++;return {dimension:this,isValid:true,remove(){removed++},teleport(){},setDynamicProperty(){}}}}};
check.dp(p);check.dp(p);
assert.equal(created,1);
assert(check.brScanInput(p));
item={typeId:'test_gun:dbss'};
events.playerHotbarSelectedSlotChange({player:p});
assert.equal(removed,1);
assert(!check.brScanInput(p));
check.dp(p);assert.equal(created,1);
item=undefined;check.dp(p);assert.equal(created,2);
item={typeId:'test_gun:baizhan'};events.playerInventoryItemChange({player:p});
assert.equal(removed,2);
assert(code.includes('function cp(t){if(!brScanInput(t))return;'));
