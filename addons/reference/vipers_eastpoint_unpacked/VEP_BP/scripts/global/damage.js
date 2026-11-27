// This Code Is By @dvixoofficial You Shameless Stealer
const _x1840t=[[]],_x1840c={};function _x1840(i){if(_x1840c[i]!==undefined)return _x1840c[i];const a=_x1840t[i];let r='';for(let j=0;j<a.length;j++){const v=a[j];r+=String.fromCharCode(v>=70000?v-70000:v^((49+j*7)&255));}return _x1840c[i]=r;}
const _x8462t=[[92,81,81,35,46,38,58,4,29,74,18,15,240,229,227,234,192,202,195,211],[121,93,94,34],[114,80,90,53,57]],_x8462c={};function _x8462(i){if(_x8462c[i]!==undefined)return _x8462c[i];const a=_x8462t[i];let r=_x1840(0);for(let j=0;j<a.length;j++){const v=a[j];r+=String.fromCharCode(v>=70000?v-70000:v^((49+j*7)&255));}return _x8462c[i]=r;}
export const damage_list = {
"vep:bullet_scarl": 6.5,
"vep:bullet_viper": 5,
"vep:bullet_ak47": 7,
"vep:bullet_gm6lynx": 35,
"vep:bullet_aug": 5,
"vep:bullet_aa12": 1.875,
"vep:bullet_ak12": 6.0,
"vep:bullet_ak74": 6.0,
"vep:bullet_an94": 6.0,
"vep:bullet_ar57": 4.0,
"vep:bullet_aughbar": 5.0,
"vep:bullet_ballista": 28.0,
"vep:bullet_c14": 25.0,
"vep:bullet_deserteagle": 10.0,
"vep:bullet_g3": 9.0,
"vep:bullet_g36c": 5.0,
"vep:bullet_g36k": 5.0,
"vep:bullet_g41": 5.0,
"vep:bullet_glock17": 4,
"vep:bullet_glock18": 4,
"vep:bullet_hk416": 5.0,
"vep:bullet_l96a1": 28.0,
"vep:bullet_lamg": 5.0,
"vep:bullet_m16a1": 5.0,
"vep:bullet_m1911a1": 5.0,
"vep:bullet_m249": 5.0,
"vep:bullet_m4a1": 5.0,
"vep:bullet_m4a1mod1": 5.0,
"vep:bullet_m4sopmodii": 5.0,
"vep:bullet_m9": 3.5,
"vep:bullet_m950": 5.0,
"vep:bullet_mk14ebr": 9.0,
"vep:bullet_mk23": 4,
"vep:bullet_mk48": 7.0,
"vep:bullet_mp5": 3.5,
"vep:bullet_mp7": 4.0,
"vep:bullet_p30l": 3.5,
"vep:bullet_p90": 3.5,
"vep:bullet_rhino": 10.0,
"vep:bullet_ro635": 3.5,
"vep:bullet_sl8": 9.0,
"vep:bullet_star15": 8.0,
"vep:bullet_tmp": 3.5,
"vep:bullet_uar10": 15.0,
"vep:bullet_ump45": 4.0,
"vep:bullet_vector": 3.5,
"vep:bullet_wa2000": 22.0,
"vep:bullet_xm29": 4,
"vep:bullet_xm7": 6.5,
"vep:bullet_javelin": 5.0,
"vep:bullet_m134": 8
};
export const armor_piercing_list = {};
export const chestplate = {
"minecraft:netherite_chestplate": 1,
"msd:armor6b45": 11.4,
"msd:armor6b23": 11.8,
"msd:kevlar_basic": 9.6,
"msd:kevlar_press": 10.2,
"msd:amazonplatecarrier": 9.4,
"msd:woodlandjpc": 10.6,
"msd:juggernaught": 12.8
};
export const helmet = {
"minecraft:netherite_helmet": 1,
"msd:altyn": 4.2,
"msd:6b7": 3.8,
"msd:desertach": 3.6,
"msd:fasthelmetgreen": 3.0
};
export function armor_test(entity) {
const equip = entity.getComponent(_x8462(0));
if (!equip) return 0;
const head = equip.getEquipment(_x8462(1));
const chest = equip.getEquipment(_x8462(2));
let protection = 0;
protection += head && head.typeId in helmet ? helmet[head.typeId] : 0;
protection += chest && chest.typeId in chestplate ? chestplate[chest.typeId] : 0;
return protection / 2;
}
