// This Code Is By @dvixoofficial You Shameless Stealer


import { world, system, ItemStack } from '@minecraft/server';
const RECIPES = [["vep:usp45", "USP45", 1, "Guns", [["iron_ingot", 6], ["copper_ingot", 2], ["redstone", 1], ["gunpowder", 2]]],["vep:m32mgl", "M32 MGL", 1, "Guns", [["iron_ingot", 24], ["copper_ingot", 6], ["redstone", 6], ["gunpowder", 10]]],["vep:smaw", "SMAW", 1, "Guns", [["iron_ingot", 24], ["copper_ingot", 6], ["redstone", 6], ["gunpowder", 10]]],["vep:at4", "AT4", 1, "Guns", [["iron_ingot", 24], ["copper_ingot", 6], ["redstone", 6], ["gunpowder", 10]]],["vep:xm3", "XM3", 1, "Guns", [["iron_ingot", 24], ["copper_ingot", 6], ["redstone", 6], ["gunpowder", 10]]],["vep:citoricxs", "Citori CXS", 1, "Guns", [["iron_ingot", 12], ["copper_ingot", 3], ["redstone", 3], ["gunpowder", 4]]],["vep:hs12", "HS12", 1, "Guns", [["iron_ingot", 12], ["copper_ingot", 3], ["redstone", 3], ["gunpowder", 4]]],["vep:spas12", "SPAS-12", 1, "Guns", [["iron_ingot", 12], ["copper_ingot", 3], ["redstone", 3], ["gunpowder", 4]]],["vep:m1014", "M1014", 1, "Guns", [["iron_ingot", 12], ["copper_ingot", 3], ["redstone", 3], ["gunpowder", 4]]],["vep:m590", "M590", 1, "Guns", [["iron_ingot", 12], ["copper_ingot", 3], ["redstone", 3], ["gunpowder", 4]]],["vep:m870", "M870", 1, "Guns", [["iron_ingot", 12], ["copper_ingot", 3], ["redstone", 3], ["gunpowder", 4]]],["vep:aa12","AA12",1,"Guns",[["iron_ingot",12],["copper_ingot",3],["redstone",3],["gunpowder",4]]],["vep:ak12","AK12",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:ak47","AK-47",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:ak74","AK74",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:an94","AN94",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:ar57","AR57",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:aug","AUG",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:aughbar","AUGHBAR",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:ballista","BALLISTA",1,"Guns",[["iron_ingot",20],["gold_ingot",4],["redstone",6],["diamond",2]]],["vep:c14","C14",1,"Guns",[["iron_ingot",20],["gold_ingot",4],["redstone",6],["diamond",2]]],["vep:deserteagle","DESERTEAGLE",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:g3","G3",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:g36c","G36C",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:g36k","G36K",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:g41","G41",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:glock17","GLOCK17",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:glock18","GLOCK18",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:gm6lynx","GM6 Lynx",1,"Guns",[["iron_ingot",20],["gold_ingot",4],["redstone",6],["diamond",2]]],["vep:hk416","HK416",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:javelin","JAVELIN",1,"Guns",[["iron_ingot",32],["diamond",4],["redstone",8],["gunpowder",16]]],["vep:l96a1","L96A1",1,"Guns",[["iron_ingot",20],["gold_ingot",4],["redstone",6],["diamond",2]]],["vep:lamg","LAMG",1,"Guns",[["iron_ingot",24],["gold_ingot",3],["redstone",6],["gunpowder",8]]],["vep:m134","M134 Minigun",1,"Guns",[["iron_ingot",32],["diamond",4],["redstone",8],["gunpowder",16]]],["vep:m16a1","M16A1",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:m1911a1","M1911A1",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:m249","M249",1,"Guns",[["iron_ingot",24],["gold_ingot",3],["redstone",6],["gunpowder",8]]],["vep:m4a1","M4A1",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:m4a1mod1","M4A1MOD1",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:m4sopmodii","M4SOPMODII",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:m9","M9",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:m950","M950",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:mk14ebr","MK14EBR",1,"Guns",[["iron_ingot",16],["gold_ingot",3],["redstone",5],["diamond",1]]],["vep:mk23","MK23",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:mk48","MK48",1,"Guns",[["iron_ingot",24],["gold_ingot",3],["redstone",6],["gunpowder",8]]],["vep:mp5","MP5",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:mp7","MP7",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:p30l","P30L",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:p90","P90",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:rhino","RHINO",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:ro635","RO635",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:scarl","SCAR-L Tactical",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:sl8","SL8",1,"Guns",[["iron_ingot",16],["gold_ingot",3],["redstone",5],["diamond",1]]],["vep:star15","STAR15",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:tmp","TMP",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:uar10","UAR10",1,"Guns",[["iron_ingot",16],["gold_ingot",3],["redstone",5],["diamond",1]]],["vep:ump45","UMP45",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:vector","VECTOR",1,"Guns",[["iron_ingot",10],["copper_ingot",3],["redstone",3],["gunpowder",2]]],["vep:viper","TTI Viper",1,"Guns",[["iron_ingot",6],["copper_ingot",2],["redstone",2]]],["vep:wa2000","WA2000",1,"Guns",[["iron_ingot",20],["gold_ingot",4],["redstone",6],["diamond",2]]],["vep:xm29","XM29",1,"Guns",[["iron_ingot",32],["diamond",4],["redstone",8],["gunpowder",16]]],["vep:xm7","XM7",1,"Guns",[["iron_ingot",14],["gold_ingot",2],["redstone",4],["gunpowder",4]]],["vep:12gauge","12 Gauge Shell",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:338lapua",".338 Lapua Bullet",10,"Ammo",[["iron_ingot",2],["gunpowder",2]]],["vep:357magnum",".357 Magnum Bullet",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:40mm","40mm Grenade",10,"Ammo",[["iron_ingot",2],["gunpowder",2]]],["vep:45acp",".45 ACP",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:46x30mm","4.6x30mm Bullet",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:50ae",".50 AE Bullet",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:50bmg",".50 BMG Bullet",10,"Ammo",[["iron_ingot",2],["gunpowder",2]]],["vep:545x39mm","5.45x39mm Bullet",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:556x45mm","5.56x45mm",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:57x28mm","5.7x28mm Bullet",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:68x51mm","6.8x51mm Bullet",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:762x39mm","7.62x39mm Bullet",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:762x51mm","7.62x51mm",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:9mm","9mm Bullet",30,"Ammo",[["copper_ingot",1],["gunpowder",1]]],["vep:javelin_rocket","Javelin Missile",1,"Ammo",[["iron_ingot",4],["gunpowder",4],["redstone",1]]],["vep:att_acog","ACOG",1,"Attachments",[["glass",2],["iron_ingot",3],["gold_ingot",1],["redstone",1]]],["vep:att_aimpoint","Aimpoint",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_aimpoint_t2","Aimpoint T2",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_ak_romgrip","AK ROM Grip",1,"Attachments",[["iron_ingot",2],["copper_ingot",1]]],["vep:att_ak_suppressor","AK Suppressor",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_ar_muzzlebrake","AR Muzzle Brake",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_ar_suppressor","AR Suppressor",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_ar_suppressor_tan","AR Suppressor (Tan)",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_delta","Delta Sight",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_drake_scope","Drake Scope",1,"Attachments",[["glass",2],["iron_ingot",4],["gold_ingot",2],["diamond",1]]],["vep:att_eaglescope","Eagle Scope",1,"Attachments",[["glass",2],["iron_ingot",3],["gold_ingot",1],["redstone",1]]],["vep:att_foregrip","Foregrip",1,"Attachments",[["iron_ingot",2],["copper_ingot",1]]],["vep:att_foregrip_tan","Foregrip (Tan)",1,"Attachments",[["iron_ingot",2],["copper_ingot",1]]],["vep:att_gp25","GP-25 Launcher",1,"Attachments",[["iron_ingot",8],["gunpowder",4],["redstone",1]]],["vep:att_hamr","HAMR",1,"Attachments",[["glass",2],["iron_ingot",3],["gold_ingot",1],["redstone",1]]],["vep:att_hawk_scope","Hawk Scope",1,"Attachments",[["glass",2],["iron_ingot",4],["gold_ingot",2],["diamond",1]]],["vep:att_heragrip","Hera Grip",1,"Attachments",[["iron_ingot",2],["copper_ingot",1]]],["vep:att_hi_red","Hi-Red Scope",1,"Attachments",[["glass",2],["iron_ingot",3],["gold_ingot",1],["redstone",1]]],["vep:att_holographic","Holographic Sight",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_holographic558","Holographic 558",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_holographic_em","Holographic EM Sight",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_hp_suppressor","HP Suppressor",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_m203launcher","M203 Launcher",1,"Attachments",[["iron_ingot",8],["gunpowder",4],["redstone",1]]],["vep:att_moa","MOA Sight",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_moa_hg","MOA Red Dot",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_operatorreflex","Operator Reflex",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_p30l_compensator","P30L Compensator",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_rf_suppressor","RF Suppressor",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_rspec","RSPEC Sight",1,"Attachments",[["glass",1],["iron_ingot",1],["redstone",1]]],["vep:att_scarl_iss","SCAR-L ISS Suppressor",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_sg_suppressor","SG Suppressor",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_shortgrip","Short Grip",1,"Attachments",[["iron_ingot",2],["copper_ingot",1]]],["vep:att_smg_muzzlebrake","SMG Muzzle Brake",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_smg_suppressor","SMG Suppressor",1,"Attachments",[["iron_ingot",4],["copper_ingot",2]]],["vep:att_spear","Spear Scope",1,"Attachments",[["glass",2],["iron_ingot",4],["gold_ingot",2],["diamond",1]]],["vep:att_spearblack","Spear Scope (Black)",1,"Attachments",[["glass",2],["iron_ingot",4],["gold_ingot",2],["diamond",1]]],["vep:att_specter","Specter",1,"Attachments",[["glass",2],["iron_ingot",3],["gold_ingot",1],["redstone",1]]],["vep:att_srs","SRS Sight",1,"Attachments",[["glass",2],["iron_ingot",3],["gold_ingot",1],["redstone",1]]],["vep:att_stubbygrip","Stubby Grip",1,"Attachments",[["iron_ingot",2],["copper_ingot",1]]],["vep:att_stubbygriptan","Stubby Grip (Tan)",1,"Attachments",[["iron_ingot",2],["copper_ingot",1]]],["vep:att_wolf_scope","Wolf Scope",1,"Attachments",[["glass",2],["iron_ingot",4],["gold_ingot",2],["diamond",1]]]].map(([id, name, n, cat, cost]) => ({ id, name, n, cat, cost }));
const V = (x) => "vep:" + x;
const GM = V("gunmetal_ingot"), GN = V("gunmetal_nugget"), GI = V("guninternals"), PR = V("processor"), MO = V("motor"), RR = V("railriser");
function newCost(r) {
const iron = (r.cost.find((c) => c[0] === "iron_ingot") || [0, 0])[1];
if (r.cat === "Guns") {
if (r.id === "vep:aa12") return [[GM, 8], [GI, 2], [PR, 1], [MO, 1]];
if (iron <= 6) return [[GM, 4], [GI, 1], ["iron_ingot", 2]];
if (iron <= 10) return [[GM, 6], [GI, 1], [PR, 1]];
if (iron <= 14) return [[GM, 10], [GI, 2], [PR, 1], [RR, 1]];
if (iron <= 16) return [[GM, 12], [GI, 2], [PR, 1], [RR, 2]];
if (iron <= 20) return [[GM, 14], [GI, 3], [PR, 2], [RR, 2]];
if (iron <= 24) return [[GM, 18], [GI, 3], [PR, 2], [MO, 1]];
return [[GM, 24], [GI, 4], [PR, 3], [MO, 2]];
}
if (r.cat === "Ammo") {
if (r.n >= 30) return [[GN, 1], ["gunpowder", 1]];
if (r.n >= 10) return [[GN, 2], ["gunpowder", 2]];
return [[GM, 1], ["gunpowder", 4], ["redstone", 1]];
}
const g = r.cost.find((c) => c[0] === "glass");
const has = (k) => r.cost.some((c) => c[0] === k);
if (has("gunpowder")) return [[GM, 4], [GI, 1], ["gunpowder", 4]];
if (g && g[1] >= 2 && (has("diamond"))) return [["glass", 2], [GM, 3], [PR, 1], [RR, 1]];
if (g && g[1] >= 2) return [["glass", 2], [GM, 2], [PR, 1]];
if (g) return [["glass", 1], [GM, 1], ["redstone", 1]];
if (iron >= 4) return [[GM, 2], ["iron_ingot", 1]];
return [[GM, 1], ["iron_ingot", 1]];
}
for (const r of RECIPES) r.cost = newCost(r);
const fullId = (id) => (id.includes(":") ? id : "minecraft:" + id);
const ING_RE = /^\u00a7[ac]x\d+$/;
const BLOCK = "vep:printer";
const ENT = "vep:printer_ent";
const TITLE = "§F§l§a§g§r§T§i§t§l§e§r§4";
const TOKEN = "vep:bench_clear";
const PAGE = 18, PREV = 18, NEXT = 19, CRAFT = 20, NAME_SLOT = 21, LINE0 = 22, PAGE_SLOT = 26;
const PAGES = Math.ceil(RECIPES.length / PAGE);
const sessions = new Map();
const pretty = (id) => id.replace(/^[a-z_]+:/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
function tok(text, lore) {
const it = new ItemStack(TOKEN, 1);
it.nameTag = text;
if (lore) it.setLore([lore]);
return it;
}
function cell(gi) {
const r = RECIPES[gi];
try {
const it = new ItemStack(r.id, 1);
it.nameTag = "§f" + r.name;
it.setLore(["pc:" + gi]);
return it;
} catch { return tok("§c" + r.name, "pc:" + gi); }
}
function countOf(player, id) {
const inv = player.getComponent("minecraft:inventory")?.container;
let n = 0;
if (!inv) return 0;
for (let i = 0; i < inv.size; i++) {
const it = inv.getItem(i);
if (it && it.typeId === fullId(id)) n += it.amount;
}
return n;
}
function take(player, id, amount) {
const inv = player.getComponent("minecraft:inventory")?.container;
for (let i = 0; i < inv.size && amount > 0; i++) {
const it = inv.getItem(i);
if (!it || it.typeId !== fullId(id)) continue;
const k = Math.min(amount, it.amount);
amount -= k;
if (it.amount - k <= 0) inv.setItem(i, undefined);
else { it.amount -= k; inv.setItem(i, it); }
}
}
function give(player, id, n) {
const inv = player.getComponent("minecraft:inventory")?.container;
try {
const left = inv?.addItem(new ItemStack(id, n));
if (left) player.dimension.spawnItem(left, player.location);
} catch {
try { player.dimension.spawnItem(new ItemStack(id, n), player.location); } catch { }
}
}
function fill(inv, s, player) {
for (let i = 0; i < PAGE; i++) {
const gi = s.page * PAGE + i;
inv.setItem(i, gi < RECIPES.length ? cell(gi) : undefined);
}
inv.setItem(PREV, tok("<", "pb:prev"));
inv.setItem(NEXT, tok(">", "pb:next"));
inv.setItem(CRAFT, tok("CRAFT", "pb:craft"));
const r = s.sel >= 0 ? RECIPES[s.sel] : null;
inv.setItem(NAME_SLOT, tok(r ? "§e" + r.name + (r.n > 1 ? " x" + r.n : "") : "§8Pick an item"));
for (let j = 0; j < 4; j++) {
const c = r ? r.cost[j] : null;
let ing;
if (c) {
try { ing = new ItemStack(fullId(c[0]), 1); ing.nameTag = (countOf(player, c[0]) >= c[1] ? "\u00a7a" : "\u00a7c") + "x" + c[1]; }
catch { ing = tok(pretty(c[0]) + " " + c[1]); }
}
inv.setItem(LINE0 + j, ing);
}
inv.setItem(PAGE_SLOT, tok("§f" + (RECIPES[s.page * PAGE]?.cat ?? "") + " " + (s.page + 1) + "/" + PAGES));
}
function clearUi(inv) {
for (let i = 0; i < inv.size; i++) inv.setItem(i, undefined);
}
function craft(player, s) {
const r = s.sel >= 0 ? RECIPES[s.sel] : null;
if (!r) { player.onScreenDisplay.setActionBar("§cPick an item first"); return; }
for (const [c, n] of r.cost) {
if (countOf(player, c) < n) { player.onScreenDisplay.setActionBar("§cMissing " + pretty(c) + " x" + n); player.playSound("note.bass"); return; }
}
for (const [c, n] of r.cost) take(player, c, n);
give(player, r.id, r.n);
player.playSound("random.anvil_use");
player.onScreenDisplay.setActionBar("§aPrinted " + r.name + (r.n > 1 ? " x" + r.n : ""));
}
function findPrinter(dim, loc) {
return dim.getEntities({ type: ENT, location: { x: loc.x + 0.5, y: loc.y + 0.5, z: loc.z + 0.5 }, maxDistance: 1.5 })[0];
}
function spawnPrinter(dim, loc) {
const e = dim.spawnEntity(ENT, { x: loc.x + 0.5, y: loc.y - 0.05, z: loc.z + 0.5 });
e.nameTag = TITLE;
return e;
}
function removePrinter(entity) {
try {
const inv = entity.getComponent("minecraft:inventory")?.container;
if (inv) clearUi(inv);
entity.remove();
} catch { }
}
world.afterEvents.playerPlaceBlock.subscribe(({ block }) => {
if (block.typeId !== BLOCK) return;
if (!findPrinter(block.dimension, block.location)) spawnPrinter(block.dimension, block.location);
});
world.afterEvents.playerBreakBlock.subscribe(({ block, brokenBlockPermutation }) => {
if (brokenBlockPermutation.type.id !== BLOCK) return;
const e = findPrinter(block.dimension, block.location);
if (e) removePrinter(e);
});
world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
const { block } = event;
if (block?.typeId !== BLOCK) return;
system.run(() => {
if (!findPrinter(block.dimension, block.location)) spawnPrinter(block.dimension, block.location);
});
});
world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
const { target, player } = event;
if (target?.typeId !== ENT) return;
system.runTimeout(() => {
const inv = target.getComponent("minecraft:inventory")?.container;
if (!inv) return;
const s = { entityId: target.id, dimensionId: player.dimension.id, loc: target.location, page: 0, sel: -1, tick: 0 };
sessions.set(player.id, s);
fill(inv, s, player);
}, 1);
});
system.runInterval(() => {
for (const [pid, s] of sessions) {
const player = world.getPlayers().find((p) => p.id === pid);
if (!player) { sessions.delete(pid); continue; }
const dim = world.getDimension(s.dimensionId);
const entity = dim.getEntities({ type: ENT, location: s.loc, maxDistance: 2 }).find((e) => e.id === s.entityId);
const inv = entity?.getComponent("minecraft:inventory")?.container;
const pinv = player.getComponent("minecraft:inventory")?.container;
if (!inv || !pinv) { sessions.delete(pid); continue; }
let dirty = false;
for (let i = 0; i < pinv.size; i++) {
const it = pinv.getItem(i);
if (!it) continue;
const lore = it.getLore()[0];
const isIng = ING_RE.test(it.nameTag ?? "");
if (!isIng && (!lore || (!lore.startsWith("pc:") && !lore.startsWith("pb:")))) continue;
pinv.setItem(i, undefined);
dirty = true;
if (isIng) { }
else if (lore.startsWith("pc:")) { s.sel = Number(lore.slice(3)); player.playSound("random.click"); }
else if (lore === "pb:prev") { s.page = (s.page + PAGES - 1) % PAGES; player.playSound("random.click"); }
else if (lore === "pb:next") { s.page = (s.page + 1) % PAGES; player.playSound("random.click"); }
else if (lore === "pb:craft") craft(player, s);
}
s.tick++;
if (dirty || s.tick % 10 === 0) fill(inv, s, player);
else {
for (let i = 0; i <= CRAFT; i++) {
if (inv.getItem(i)) continue;
if (i < PAGE && s.page * PAGE + i >= RECIPES.length) continue;
fill(inv, s, player);
break;
}
}
const dx = player.location.x - s.loc.x, dy = player.location.y - s.loc.y, dz = player.location.z - s.loc.z;
if (dx * dx + dy * dy + dz * dz > 36) { clearUi(inv); sessions.delete(pid); }
}
}, 2);
system.runInterval(() => {
for (const dim of ["overworld", "nether", "the_end"].map((id) => world.getDimension(id))) {
let list = [];
try { list = dim.getEntities({ type: ENT }); } catch { continue; }
for (const e of list) {
const b = dim.getBlock({ x: Math.floor(e.location.x), y: Math.floor(e.location.y + 0.5), z: Math.floor(e.location.z) });
if (b && b.typeId !== BLOCK) removePrinter(e);
}
}
for (const player of world.getPlayers()) {
if (sessions.has(player.id)) continue;
const inv = player.getComponent("minecraft:inventory")?.container;
if (!inv) continue;
for (let i = 0; i < inv.size; i++) {
const it = inv.getItem(i);
const lore = it ? it.getLore()[0] : undefined;
if ((lore && (lore.startsWith("pc:") || lore.startsWith("pb:"))) || (it && ING_RE.test(it.nameTag ?? ""))) inv.setItem(i, undefined);
}
}
}, 20);
world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity }) => {
if (hitEntity?.typeId !== ENT || damagingEntity?.typeId !== "minecraft:player") return;
const dim = hitEntity.dimension;
const x = Math.floor(hitEntity.location.x), y = Math.floor(hitEntity.location.y + 0.5), z = Math.floor(hitEntity.location.z);
removePrinter(hitEntity);
try { dim.runCommand("setblock " + x + " " + y + " " + z + " air destroy"); } catch { }
});
