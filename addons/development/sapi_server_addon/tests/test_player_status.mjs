
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {profiles, readLoadout} from "../sapi_server_bp/scripts/modules/status_rules.generated.js";
const read=file=>readFileSync(new URL("../sapi_server_bp/scripts/modules/"+file+".js",import.meta.url),"utf8")
 .replace(/^import .*$/gm,"").replaceAll("export ","");
const slots=Object.fromEntries(["Head","Chest","Legs","Feet","Offhand","Mainhand"].map(k=>[k,k]));
const snapshot=Function("EquipmentSlot","profiles","readLoadout",read("player_status")+";return statusSnapshot")(slots,profiles,readLoadout);
let gReads=0,iReads=0,tagReads=0;
const worn={},bag=[],tags=[];
const gear={getEquipment(key){gReads++;return worn[key]?{typeId:worn[key]}:undefined;}};
const inventory={size:36,getItem(i){assert(i<9);iReads++;return bag[i]?{typeId:bag[i]}:undefined;}};
const hp={currentValue:100,effectiveMax:250};
const player={id:"1",typeId:"minecraft:player",name:"test",location:{},dimension:{id:"minecraft:overworld"},
 hasTag:t=>tags.includes(t),getTags(){tagReads++;return tags;},
 getComponent:k=>({"minecraft:equippable":gear,"minecraft:inventory":{container:inventory},"minecraft:health":hp})[k]};
const plain=snapshot(player);
assert.equal(plain.rows.length,12);
assert.match(plain.rows[1],/§e0$/);assert.match(plain.rows[7],/§e5%$/);
assert.deepEqual([gReads,iReads,tagReads],[6,9,1]);
Object.assign(worn,{Head:"test_gun:armor_ca_pvs31",Chest:"test_gun:armor_killa_6b13",Offhand:"test_gun:riot_shield",Mainhand:"minecraft:compass"});
tags.push("gene:crit:0.12","gene:regen:5","gene:dr:0.25","ab_dr:crit:10:a","ab_dr:crit:15:b");
bag.push("minecraft:compass","test_gun:ak47","test_gun:glock","test_gun:ak47");
const rifle=snapshot(player);
assert.equal(rifle.id,bag[1]);assert.equal(rifle.next,bag[2]);
assert.match(rifle.rows[1],/§e32$/);
assert.match(rifle.rows[2],/§e25%$/);
assert.match(rifle.rows[4],/§e2%/);
assert.match(rifle.rows[6],/§e\+87%$/);
assert.match(rifle.rows[7],/§e92%$/);
assert.match(rifle.rows[11],/§e\+15%$/);
assert.match(snapshot(player,rifle.next).rows[7],/§e87%$/);
hp.currentValue=101;
assert.match(snapshot(player).rows[7],/§e72%$/);
hp.currentValue=90;tags.push("ab_dr:crit:40:c");
assert.match(snapshot(player).rows[7],/§e100%$/);
for(const gun of Object.values(profiles)){
 const s=readLoadout(player,gear,gun,slots);
 assert(Number.isFinite(s.rate)&&s.rate<=1&&s.rate>=0&&s.armor===32);
}
class Form{
 buttons=[];
 title(t){this.name=t;return this}
 body(t){this.caption=t;return this}
 button(t){this.buttons.push(t);return this}
}
let last,cb,next;
const no=()=>false;
const env={ActionFormData:Form,system:{run:f=>f()},PvPManager:{isParticipant:no},
 allowOrdinaryAction:()=>true,isWeeklyLocked:no,isExtractionLocked:no,isMatchLocked:no,isBackroomsLocked:no,
 Utils:{isValid:()=>true,showForm:(_,form,callback)=>{last=form;cb=callback},formatCurrency:String},
 Integration:{resolveCurrentZone:()=>({type:"law",name:"101开发区"})},EconomyManager:{getBalance:()=>1200,redeemLegacyCoinItems(){}},
 BattlePassManager:{openMenu(){next="pass"}},SocialManager:{openDungeon(){next="dungeon"}},statusSnapshot:snapshot};
const menu=Function(...Object.keys(env),read("server_menu")+";return ServerMenuManager")(...Object.values(env));
const initial=[gReads,iReads,tagReads];
menu.openMainMenu(player);
assert.deepEqual(initial,[gReads,iReads,tagReads]);
assert.equal(last.buttons.length,16);
cb({selection:14});assert.equal(last.name,"§l§b玩家状态§r");
assert.equal(last.buttons.length,16);assert.match(last.caption,/AK-47/);
cb({selection:12});assert.match(last.caption,/Glock/);
cb({selection:15});assert.equal(last.name,"§l§2幸存者联盟§r");
cb({selection:4});assert.equal(next,"dungeon");
menu.openMainMenu(player);cb({selection:13});assert.equal(next,"pass");
console.log("Status routing, gear, 40% HP threshold, drone max, crit cap and on-demand hotbar reads passed");
