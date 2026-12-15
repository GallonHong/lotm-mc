import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {armorBoostAmplifier,getArmorHealthBonus} from "../test_guns_bp/scripts/data/armorHealth.js";
const read=f=>readFileSync(new URL(f,import.meta.url),"utf8");
const slots={Head:"Head",Chest:"Chest",Legs:"Legs",Feet:"Feet"};
const clothes=["cloth_beanie_black","cloth_flannel_red","cloth_jean_blue"];
const lang=read("../test_guns_rp/texts/zh_CN.lang");
const items={};const bonus=()=>getArmorHealthBonus({getEquipment:key=>items[key]},slots);
for(const [i,name] of clothes.entries()){
 const c=JSON.parse(read("../test_guns_bp/items/"+name+".json"))["minecraft:item"].components;
 const title=c["minecraft:display_name"].value,slot=Object.keys(slots)[i];
 assert.equal(c["minecraft:wearable"].slot,"slot.armor."+slot.toLowerCase());
 assert(title.endsWith("生命上限 +"+[4,8,4][i]+"§r"));assert(lang.includes(title.replaceAll("\n","\\n")));
 items[slot]={typeId:"test_gun:"+name};assert.equal(bonus(),[4,12,16][i]);
}
assert.equal(armorBoostAmplifier(bonus()+12),6);
items.Chest.getComponent=()=>({damage:20,maxDurability:20});assert.equal(bonus(),8);
items.Legs=items.Head;assert.equal(bonus(),4);delete items.Head;assert.equal(bonus(),0);
console.log("Starter HP, durability, slots, equipment labels, combined HP passed.");
