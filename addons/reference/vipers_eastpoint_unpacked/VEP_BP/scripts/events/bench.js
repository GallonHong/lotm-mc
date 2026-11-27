// This Code Is By @dvixoofficial You Shameless Stealer

import { world, system, ItemStack } from '@minecraft/server';
const SLOT_KEYS = ["scope", "muzzle", "under"];
export const BENCH_GUNS = {
scarl: {
name: "SCAR-L Tactical",
slots: {
scope: { prop: "vep:att_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:att_muzzle", items: ["vep:att_scarl_iss", "vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan", "vep:att_hp_suppressor", "vep:att_rf_suppressor", "vep:att_sg_suppressor", "vep:att_p30l_compensator", "vep:att_ak_suppressor"] },
under: { prop: "vep:att_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m203launcher", "vep:att_fn40", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
ak47: {
name: "AK-47",
slots: {
scope: { prop: "vep:akatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:akatt_muzzle", items: ["vep:att_ak_suppressor", "vep:att_ar_muzzlebrake"] },
under: { prop: "vep:akatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_ak_romgrip", "vep:att_gp25"] },
},
},
gm6lynx: {
name: "GM6 Lynx",
slots: {
scope: { prop: "vep:gmatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_wolf_scope", "vep:att_drake_scope", "vep:att_hawk_scope", "vep:att_precision_scope", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:gmatt_muzzle", items: ["vep:att_hp_suppressor"] },
under: { prop: "vep:gmatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
aa12: {
name: "AA12",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip"] },
},
},
usp45: {
name: "USP45",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
},
},
m32mgl: {
name: "M32 MGL",
slots: {
},
},
smaw: {
name: "SMAW",
slots: {
},
},
at4: {
name: "AT4",
slots: {
},
},
xm3: {
name: "XM3",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_precision_scope"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
},
},
citoricxs: {
name: "Citori CXS",
slots: {
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
},
},
hs12: {
name: "HS12",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
},
},
spas12: {
name: "SPAS-12",
slots: {
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
},
},
m1014: {
name: "M1014",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
},
},
m590: {
name: "M590",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip"] },
},
},
m870: {
name: "M870",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_sg_suppressor"] },
},
},
ak12: {
name: "AK12",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
ak74: {
name: "AK74",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
an94: {
name: "AN94",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
ar57: {
name: "AR57",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
aug: {
name: "AUG",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
aughbar: {
name: "AUGHBAR",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
ballista: {
name: "BALLISTA",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_wolf_scope", "vep:att_drake_scope", "vep:att_hawk_scope", "vep:att_precision_scope", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_rf_suppressor"] },
},
},
c14: {
name: "C14",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_wolf_scope", "vep:att_drake_scope", "vep:att_hawk_scope", "vep:att_precision_scope", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_rf_suppressor"] },
},
},
deserteagle: {
name: "DESERTEAGLE",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_hi_red", "vep:att_srs", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
},
},
g3: {
name: "G3",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_rf_suppressor"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
g36c: {
name: "G36C",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip"] },
},
},
g36k: {
name: "G36K",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip"] },
},
},
g41: {
name: "G41",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
glock17: {
name: "GLOCK17",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_moa_hg"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_glockstock"] },
},
},
glock18: {
name: "GLOCK18",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_moa_hg"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_glockstock"] },
},
},
hk416: {
name: "HK416",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
l96a1: {
name: "L96A1",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_wolf_scope", "vep:att_drake_scope", "vep:att_hawk_scope", "vep:att_precision_scope", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_rf_suppressor"] },
},
},
lamg: {
name: "LAMG",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
m16a1: {
name: "M16A1",
slots: {
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
scope: { prop: "vep:xatt_scope", items: ["vep:att_m16a3kit"] },
},
},
m1911a1: {
name: "M1911A1",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_moa_hg"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
},
},
m249: {
name: "M249",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
m4a1: {
name: "M4A1",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
m4a1mod1: {
name: "M4A1MOD1",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
m4sopmodii: {
name: "M4SOPMODII",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
m9: {
name: "M9",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_moa_hg"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_m9_stock"] },
},
},
m950: {
name: "M950",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
mk14ebr: {
name: "MK14EBR",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_wolf_scope", "vep:att_drake_scope", "vep:att_hawk_scope", "vep:att_precision_scope", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_rf_suppressor"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
mk23: {
name: "MK23",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_moa_hg"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
},
},
mk48: {
name: "MK48",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
mp5: {
name: "MP5",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
mp7: {
name: "MP7",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
p30l: {
name: "P30L",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_moa_hg"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_p30l_compensator", "vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
},
},
p90: {
name: "P90",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
rhino: {
name: "RHINO",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_hi_red", "vep:att_srs", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
},
},
ro635: {
name: "RO635",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip"] },
},
},
sl8: {
name: "SL8",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_wolf_scope", "vep:att_drake_scope", "vep:att_hawk_scope", "vep:att_precision_scope", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_rf_suppressor"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip"] },
},
},
star15: {
name: "STAR15",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip", "vep:att_m870modshotgun", "vep:att_ulg99cannon"] },
},
},
tmp: {
name: "TMP",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
uar10: {
name: "UAR10",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_wolf_scope", "vep:att_drake_scope", "vep:att_hawk_scope", "vep:att_precision_scope", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_rf_suppressor"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip", "vep:att_heragrip"] },
},
},
ump45: {
name: "UMP45",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
vector: {
name: "VECTOR",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_cantedrail", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake"] },
under: { prop: "vep:xatt_under", items: ["vep:att_foregrip", "vep:att_stubbygrip", "vep:att_foregrip_tan", "vep:att_stubbygriptan", "vep:att_shortgrip"] },
},
},
wa2000: {
name: "WA2000",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_wolf_scope", "vep:att_drake_scope", "vep:att_hawk_scope", "vep:att_precision_scope", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_rf_suppressor"] },
},
},
xm29: {
name: "XM29",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_suppressor", "vep:att_ar_muzzlebrake", "vep:att_ar_suppressor_tan"] },
},
},
xm7: {
name: "XM7",
slots: {
scope: { prop: "vep:xatt_scope", items: ["vep:att_holographic558", "vep:att_aimpoint", "vep:att_acog", "vep:att_delta", "vep:att_operatorreflex", "vep:att_hamr", "vep:att_specter", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa", "vep:att_eaglescope", "vep:att_hi_red", "vep:att_srs", "vep:att_spear", "vep:att_spearblack", "vep:att_hi_red_zoom"] },
muzzle: { prop: "vep:xatt_muzzle", items: ["vep:att_ar_muzzlebrake", "vep:att_xm7_suppressor"] },
},
},
viper: {
name: "TTI Viper",
slots: {
scope: { prop: "vep:vatt_scope", items: ["vep:att_moa_hg", "vep:att_holographic", "vep:att_holographic_em", "vep:att_aimpoint_t2", "vep:att_rspec", "vep:att_moa"] },
muzzle: { prop: "vep:vatt_muzzle", items: ["vep:att_smg_suppressor", "vep:att_smg_muzzlebrake", "vep:att_hp_suppressor", "vep:att_rf_suppressor", "vep:att_sg_suppressor", "vep:att_p30l_compensator", "vep:att_ak_suppressor"] },
},
},
};
function heldGunId(player) {
return player.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId;
}
function heldGun(player) {
const id = heldGunId(player);
if (!id || !id.startsWith("vep:")) return null;
const k = id.slice(4).replace(/_emp$/, "");
return k in BENCH_GUNS ? k : null;
}
function prop(player, p) {
try { return Number(player.getProperty(p) ?? 0); } catch { return 0; }
}
const BENCH_ID = "vep:workstation";
const BENCH_ENTITY = "vep:bench";
const MAGIC_TITLE = "§F§l§a§g§r§T§i§t§l§e§r§3";
const CONTAINER_SLOT = { scope: 5, muzzle: 2, under: 6 };
const OTHER_SLOTS = [0, 1, 3, 4];
const INFO_SLOTS = { name: 8, scope: 9, muzzle: 10, under: 11 };
const GUN_DISPLAY_SLOT = 26;
const CLEAR_SLOT = 7;
const CLEAR_ITEM = "vep:bench_clear";
const SPIN_INDEX = ["scarl", "ak47", "gm6lynx", "aa12", "ak12", "ak74", "an94", "ar57", "aug", "aughbar", "ballista", "c14", "deserteagle", "g3", "g36c", "g36k", "g41", "glock17", "glock18", "hk416", "l96a1", "lamg", "m16a1", "m1911a1", "m249", "m4a1", "m4a1mod1", "m4sopmodii", "m9", "m950", "mk14ebr", "mk23", "mk48", "mp5", "mp7", "p30l", "p90", "rhino", "ro635", "sl8", "star15", "tmp", "uar10", "ump45", "vector", "wa2000", "xm29", "xm7", "viper", "m870", "m590", "m1014", "spas12", "hs12", "citoricxs", "xm3", "at4", "smaw", "m32mgl", "usp45"];
const pretty = (id) => id.replace(/^vep:(att_)?/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
function infoStack(text) {
const it = new ItemStack(CLEAR_ITEM, 1);
it.nameTag = text;
return it;
}
function setInfo(inv, player, gun) {
const g = gun ? BENCH_GUNS[gun] : null;
inv.setItem(INFO_SLOTS.name, infoStack(g ? g.name : "No weapon"));
for (const key of SLOT_KEYS) {
let t = key[0].toUpperCase() + key.slice(1) + ": None";
if (g && g.slots[key]) {
const v = prop(player, g.slots[key].prop);
const id = v > 0 ? g.slots[key].items[v - 1] : null;
t = key[0].toUpperCase() + key.slice(1) + ": " + (id ? pretty(id) : "None");
}
inv.setItem(INFO_SLOTS[key], infoStack(t));
}
}
function clearUi(inv) {
inv.setItem(GUN_DISPLAY_SLOT, undefined);
inv.setItem(CLEAR_SLOT, undefined);
for (const i of Object.values(INFO_SLOTS)) inv.setItem(i, undefined);
}
const DISPLAY_PREFIX = "spin:";
const isDisplayTag = (tag) => typeof tag === "string" && tag.startsWith(DISPLAY_PREFIX);
const tracked = new Map();
function giveItem(player, itemId) {
const inv = player.getComponent("minecraft:inventory")?.container;
try {
const left = inv?.addItem(new ItemStack(itemId, 1));
if (left) player.dimension.spawnItem(left, player.location);
} catch {
try { player.dimension.spawnItem(new ItemStack(itemId, 1), player.location); } catch { }
}
}
function displayStack(gun) {
const it = new ItemStack("vep:" + gun, 1);
it.nameTag = DISPLAY_PREFIX + SPIN_INDEX.indexOf(gun) + ";";
return it;
}
function equip(player, gun, key, itemId) {
const slot = BENCH_GUNS[gun].slots[key];
if (!slot) return false;
const v = slot.items.indexOf(itemId) + 1;
if (v <= 0) return false;
const prev = prop(player, slot.prop);
if (prev > 0 && prev !== v && slot.items[prev - 1]) giveItem(player, slot.items[prev - 1]);
try { player.setProperty(slot.prop, v); } catch { }
player.playSound("random.click");
player.onScreenDisplay.setActionBar("§aAttachment equipped on " + BENCH_GUNS[gun].name);
return true;
}
function clearAll(player, gun) {
let n = 0;
for (const key of SLOT_KEYS) {
const slot = BENCH_GUNS[gun].slots[key];
if (!slot) continue;
const prev = prop(player, slot.prop);
if (prev > 0 && slot.items[prev - 1]) { giveItem(player, slot.items[prev - 1]); n++; }
try { player.setProperty(slot.prop, 0); } catch { }
}
player.playSound("random.click");
player.onScreenDisplay.setActionBar(n ? "§e" + n + " attachment" + (n > 1 ? "s" : "") + " removed from " + BENCH_GUNS[gun].name : "§7No attachments on this gun");
}
function findBench(dim, loc) {
return dim.getEntities({ type: BENCH_ENTITY, location: { x: loc.x + 0.5, y: loc.y + 0.5, z: loc.z + 0.5 }, maxDistance: 1.5 })[0];
}
function spawnBench(dim, loc) {
const e = dim.spawnEntity(BENCH_ENTITY, { x: loc.x + 0.5, y: loc.y - 0.05, z: loc.z + 0.5 });
e.nameTag = MAGIC_TITLE;
return e;
}
function removeBench(entity) {
try {
const inv = entity.getComponent("minecraft:inventory")?.container;
if (inv) {
clearUi(inv);
for (let i = 0; i < inv.size; i++) {
const it = inv.getItem(i);
if (it) entity.dimension.spawnItem(it, entity.location);
}
}
entity.remove();
} catch { }
}
world.afterEvents.playerPlaceBlock.subscribe(({ block }) => {
if (block.typeId !== BENCH_ID) return;
if (!findBench(block.dimension, block.location)) spawnBench(block.dimension, block.location);
});
world.afterEvents.playerBreakBlock.subscribe(({ block, brokenBlockPermutation }) => {
if (brokenBlockPermutation.type.id !== BENCH_ID) return;
const e = findBench(block.dimension, block.location);
if (e) removeBench(e);
});
system.runInterval(() => {
for (const dim of ["overworld", "nether", "the_end"].map((id) => world.getDimension(id))) {
let list = [];
try { list = dim.getEntities({ type: BENCH_ENTITY }); } catch { continue; }
for (const e of list) {
const b = dim.getBlock({ x: Math.floor(e.location.x), y: Math.floor(e.location.y + 0.5), z: Math.floor(e.location.z) });
if (b && b.typeId !== BENCH_ID) removeBench(e);
}
}
for (const player of world.getPlayers()) {
const inv = player.getComponent("minecraft:inventory")?.container;
if (!inv) continue;
for (let i = 0; i < inv.size; i++) {
const it = inv.getItem(i);
if (isDisplayTag(it?.nameTag)) inv.setItem(i, undefined);
else if (it?.typeId === CLEAR_ITEM && !tracked.has(player.id)) inv.setItem(i, undefined);
}
}
}, 20);
world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
const { block, player } = event;
if (block?.typeId !== BENCH_ID) return;
if (!heldGun(player)) {
event.cancel = true;
system.run(() => {
player.onScreenDisplay.setActionBar("§cHold a VEP weapon to modify it");
player.playSound("random.click");
});
return;
}
system.run(() => {
if (!findBench(block.dimension, block.location)) spawnBench(block.dimension, block.location);
});
});
world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
const { target, player } = event;
if (target?.typeId !== BENCH_ENTITY) return;
const gun = heldGun(player);
if (!gun) {
event.cancel = true;
system.run(() => {
player.onScreenDisplay.setActionBar("§cHold a VEP weapon to modify it");
player.playSound("random.click");
});
return;
}
system.runTimeout(() => {
const inv = target.getComponent("minecraft:inventory")?.container;
if (!inv) return;
inv.setItem(GUN_DISPLAY_SLOT, displayStack(gun));
inv.setItem(CLEAR_SLOT, new ItemStack(CLEAR_ITEM, 1));
setInfo(inv, player, gun);
const lastSeen = {};
for (const s of [...Object.values(CONTAINER_SLOT), ...OTHER_SLOTS]) lastSeen[s] = inv.getItem(s)?.typeId ?? null;
tracked.set(player.id, { entityId: target.id, dimensionId: player.dimension.id, loc: target.location, lastSeen });
}, 1);
});
system.runInterval(() => {
for (const [playerId, track] of tracked) {
const player = world.getPlayers().find((p) => p.id === playerId);
if (!player) { tracked.delete(playerId); continue; }
const dim = world.getDimension(track.dimensionId);
const entity = dim.getEntities({ type: BENCH_ENTITY, location: track.loc, maxDistance: 2 }).find((e) => e.id === track.entityId);
const inv = entity?.getComponent("minecraft:inventory")?.container;
if (!inv) { tracked.delete(playerId); continue; }
const gun = heldGun(player);
inv.setItem(GUN_DISPLAY_SLOT, gun ? displayStack(gun) : undefined);
setInfo(inv, player, gun);
if (inv.getItem(CLEAR_SLOT)?.typeId !== CLEAR_ITEM) {
const pinv = player.getComponent("minecraft:inventory")?.container;
let pressed = false;
if (pinv) {
for (let i = 0; i < pinv.size; i++) {
if (pinv.getItem(i)?.typeId === CLEAR_ITEM) { pinv.setItem(i, undefined); pressed = true; }
}
}
inv.setItem(CLEAR_SLOT, new ItemStack(CLEAR_ITEM, 1));
if (pressed) {
if (gun) clearAll(player, gun);
else player.onScreenDisplay.setActionBar("§cHold a VEP weapon to remove its attachments");
}
}
for (const s of OTHER_SLOTS) {
const t = inv.getItem(s)?.typeId ?? null;
if (t === track.lastSeen[s]) continue;
track.lastSeen[s] = t;
if (!t) continue;
player.onScreenDisplay.setActionBar("§cThat slot is not used on this weapon");
giveItem(player, t);
inv.setItem(s, undefined);
track.lastSeen[s] = null;
}
for (const [key, idx] of Object.entries(CONTAINER_SLOT)) {
const t = inv.getItem(idx)?.typeId ?? null;
if (t === track.lastSeen[idx]) continue;
track.lastSeen[idx] = t;
if (!t) continue;
const ok = gun && equip(player, gun, key, t);
if (!ok) {
player.onScreenDisplay.setActionBar(gun ? "§cThat doesn't fit this slot - declined" : "§cYou're no longer holding a VEP weapon");
giveItem(player, t);
}
inv.setItem(idx, undefined);
track.lastSeen[idx] = null;
}
const dx = player.location.x - track.loc.x, dy = player.location.y - track.loc.y, dz = player.location.z - track.loc.z;
if (dx * dx + dy * dy + dz * dz > 36) {
clearUi(inv);
tracked.delete(playerId);
}
}
}, 2);
world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity }) => {
if (hitEntity?.typeId !== BENCH_ENTITY || damagingEntity?.typeId !== "minecraft:player") return;
const dim = hitEntity.dimension;
const x = Math.floor(hitEntity.location.x), y = Math.floor(hitEntity.location.y + 0.5), z = Math.floor(hitEntity.location.z);
removeBench(hitEntity);
try { dim.runCommand("setblock " + x + " " + y + " " + z + " air destroy"); } catch { }
});
const SHARED = ["vep:xatt_scope", "vep:xatt_muzzle", "vep:xatt_under"];
const SHARED_KEY = { 'vep:xatt_scope': "scope", 'vep:xatt_muzzle': "muzzle", 'vep:xatt_under': "under" };
const NEW_GUNS = new Set(["aa12", "ak12", "ak74", "an94", "ar57", "aug", "aughbar", "ballista", "c14", "deserteagle", "g3", "g36c", "g36k", "g41", "glock17", "glock18", "hk416", "l96a1", "lamg", "m16a1", "m1911a1", "m249", "m4a1", "m4a1mod1", "m4sopmodii", "m9", "m950", "mk14ebr", "mk23", "mk48", "mp5", "mp7", "p30l", "p90", "rhino", "ro635", "sl8", "star15", "tmp", "uar10", "ump45", "vector", "wa2000", "xm29", "xm7", "m870", "m590", "m1014", "spas12", "hs12", "citoricxs", "xm3", "at4", "smaw", "m32mgl", "usp45"]);
const XDEF = {"aa12": {"scope": 5}, "ak12": {"scope": 5}, "ar57": {"muzzle": 1, "under": 6}, "ballista": {"scope": 19}, "c14": {"scope": 18, "muzzle": 1}, "g36k": {"scope": 2, "muzzle": 1, "under": 5}, "hk416": {"scope": 9, "muzzle": 3, "under": 4}, "l96a1": {"scope": 20}, "m249": {"scope": 3, "under": 1}, "m4a1mod1": {"scope": 9, "under": 3}, "m4sopmodii": {"scope": 8}, "mk14ebr": {"under": 1}, "mk23": {"muzzle": 1}, "p30l": {"muzzle": 1}, "p90": {"scope": 15}, "sl8": {"scope": 19}, "star15": {"scope": 13, "muzzle": 1}, "uar10": {"scope": 19}, "ump45": {"scope": 8, "muzzle": 1, "under": 1}, "vector": {"scope": 8, "under": 1}, "xm7": {"scope": 16}};
const defOf = (gun, p) => { const d = XDEF[gun]; return d ? (d[SHARED_KEY[p]] || 0) : 0; };
system.runInterval(() => {
for (const player of world.getPlayers()) {
const g = heldGun(player);
if (!g || !NEW_GUNS.has(g)) continue;
let owner;
try { owner = player.getDynamicProperty("vep:xown"); } catch { owner = undefined; }
if (owner === g) continue;
if (owner && BENCH_GUNS[owner]) {
for (const p of SHARED) {
const v = prop(player, p);
const slot = BENCH_GUNS[owner].slots[SHARED_KEY[p]];
if (v > 0 && v !== defOf(owner, p) && slot && slot.items[v - 1]) giveItem(player, slot.items[v - 1]);
try { player.setProperty(p, defOf(g, p)); } catch { }
}
} else {
for (const p of SHARED) { try { player.setProperty(p, defOf(g, p)); } catch { } }
}
try { player.setDynamicProperty("vep:xown", g); } catch { }
}
}, 5);
