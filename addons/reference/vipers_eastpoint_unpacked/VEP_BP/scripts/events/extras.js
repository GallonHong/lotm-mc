// This Code Is By @dvixoofficial You Shameless Stealer

import { world, system } from '@minecraft/server';
import { BENCH_GUNS } from './bench.js';
const WEIGHT = {"vep:att_acog": 0.55, "vep:att_aimpoint": 0.3, "vep:att_aimpoint_t2": 0.3, "vep:att_ak_romgrip": 0.2, "vep:att_ak_suppressor": 0.5, "vep:att_ar_muzzlebrake": 0.18, "vep:att_ar_suppressor": 0.5, "vep:att_ar_suppressor_tan": 0.5, "vep:att_delta": 0.2, "vep:att_drake_scope": 0.95, "vep:att_eaglescope": 0.8, "vep:att_foregrip": 0.2, "vep:att_foregrip_tan": 0.2, "vep:att_gp25": 1.3, "vep:att_hamr": 0.7, "vep:att_hawk_scope": 1.1, "vep:att_heragrip": 0.25, "vep:att_hi_red": 0.75, "vep:att_holographic": 0.25, "vep:att_holographic558": 0.25, "vep:att_holographic_em": 0.25, "vep:att_hp_suppressor": 0.5, "vep:att_m203launcher": 1.4, "vep:att_moa": 0.2, "vep:att_moa_hg": 0.2, "vep:att_operatorreflex": 0.25, "vep:att_p30l_compensator": 0.18, "vep:att_rf_suppressor": 0.5, "vep:att_rspec": 0.35, "vep:att_scarl_iss": 0.5, "vep:att_sg_suppressor": 0.5, "vep:att_shortgrip": 0.12, "vep:att_smg_muzzlebrake": 0.18, "vep:att_smg_suppressor": 0.5, "vep:att_spear": 0.6, "vep:att_spearblack": 0.6, "vep:att_specter": 0.6, "vep:att_srs": 0.25, "vep:att_stubbygrip": 0.15, "vep:att_stubbygriptan": 0.15, "vep:att_wolf_scope": 0.9};
const ZOOM = {"vep:att_acog": 0.05, "vep:att_drake_scope": 0.05, "vep:att_eaglescope": 0.05, "vep:att_hamr": 0.05, "vep:att_hawk_scope": 0.05, "vep:att_hi_red": 0.05, "vep:att_spear": 0.05, "vep:att_spearblack": 0.05, "vep:att_specter": 0.05, "vep:att_wolf_scope": 0.05};
const BUILTIN_SCOPE = new Set(["gm6lynx"]);
const SCOPE_CH = {"holographic558": "1", "aimpoint": "2", "acog": "3", "delta": "4", "operatorreflex": "5", "hamr": "6", "specter": "7", "holographic": "8", "holographic_em": "9", "aimpoint_t2": "k", "rspec": "l", "moa": "n", "eaglescope": "r", "hi_red": "t", "srs": "u", "spear": "w", "spearblack": "x", "wolf_scope": "y", "drake_scope": "c", "hawk_scope": "d", "moa_hg": "q"};
const BASE_FOV = 70;
function heldGun(player) {
try {
const id = player.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId;
if (!id || !id.startsWith("vep:")) return null;
const name = id.slice(4).replace(/_emp$/, "");
return name in BENCH_GUNS ? name : null;
} catch { return null; }
}
function equipped(player, gun) {
const out = [];
const slots = BENCH_GUNS[gun]?.slots ?? {};
for (const key of Object.keys(slots)) {
const s = slots[key];
let idx = 0;
try { idx = player.getProperty(s.prop) ?? 0; } catch { }
if (idx > 0 && s.items[idx - 1]) out.push({ slot: key, id: s.items[idx - 1] });
}
return out;
}
export function scopeChar(player, gunName) {
const s = BENCH_GUNS[gunName]?.slots?.scope;
if (!s) return gunName === "gm6lynx" ? "h" : "";
let idx = 0;
try { idx = player.getProperty(s.prop) ?? 0; } catch { }
if (idx > 0) return SCOPE_CH[(s.items[idx - 1] ?? "").replace("vep:att_", "")] ?? "";
return gunName === "gm6lynx" ? "h" : "";
}
const st = new Map();
function S(p) { let s = st.get(p.id); if (!s) { s = { sig: "", fov: 0, held: null, mv: 0, put: 0, w: -1 }; st.set(p.id, s); } return s; }
function shake(p, intensity, seconds) { try { p.runCommand(`camerashake add @s ${intensity} ${seconds} rotational`); } catch { } }
system.runInterval(() => {
for (const p of world.getAllPlayers()) {
const s = S(p);
const gun = heldGun(p);
let heldId = null;
try { heldId = p.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId ?? null; } catch { }
if (gun && heldId !== s.held) shake(p, 0.03, 0.45);
s.held = heldId;
let mv = 0;
try { mv = p.getComponent("minecraft:mark_variant")?.value ?? 0; } catch { }
if (gun && (mv === 1 || mv === 2) && s.mv !== mv) shake(p, 0.022, mv === 1 ? 2.4 : 1.9);
s.mv = mv;
let put = 0;
try { put = p.getProperty("vep:putaway") ?? 0; } catch { }
if (put > 0 && s.put === 0) shake(p, 0.03, 0.4);
s.put = put;
if (gun) {
const eq = equipped(p, gun);
const w = eq.reduce((a, e) => a + (WEIGHT[e.id] ?? 0.3), 0);
const amp = w >= 2.4 ? 2 : w >= 1.6 ? 1 : w >= 1.0 ? 0 : -1;
if (amp >= 0 && system.currentTick % 10 === 0) { try { p.addEffect("slowness", 30, { amplifier: amp, showParticles: false }); } catch { } }
const sig = gun + ":" + eq.map(e => e.id).join(",");
if (sig !== s.sig) {
s.sig = sig;
if (eq.length) { try { p.sendMessage(`§7Attachments: ${eq.length} | weight ${w.toFixed(2)} kg` + (amp >= 0 ? ` | speed -${(amp + 1) * 15}%` : "")); } catch { } }
}
} else s.sig = "";
let target = 0;
if (gun && p.isSneaking) {
const sc = equipped(p, gun).find(e => e.slot === "scope");
const z = sc ? (ZOOM[sc.id] ?? 0) : (BUILTIN_SCOPE.has(gun) ? 0.05 : 0);
if (z > 0) target = Math.round(BASE_FOV * (1 - z) * 10) / 10;
}
if (target !== s.fov) {
s.fov = target;
try { p.runCommand(target > 0 ? `camera @s fov_set ${target} 0.12 in_out_sine` : "camera @s fov_clear 0.12 in_out_sine"); } catch { }
}
}
}, 2);
world.afterEvents.playerLeave.subscribe((e) => st.delete(e.playerId));
