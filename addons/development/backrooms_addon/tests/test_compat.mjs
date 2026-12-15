import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isProtectedTeammate } from "../../test_guns_2d_addon/test_guns_bp/scripts/feature/utils/teamRules.js";
import { isBackroomsLocked } from "../../sapi_server_addon/sapi_server_bp/scripts/modules/match_access.js";
import { LIMINAL } from "../backrooms_bp/scripts/roomStream.js";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const active = new Set();
const logs = [];
const system = {
  currentTick: 0,
  beforeEvents: {
    startup: {
      subscribe(fn) {
        fn({ dimensionRegistry: { registerCustomDimension: (id) => active.add(id) } });
      },
    },
  },
};
Function(
  "system",
  "console",
  read("../backrooms_dimension_bp/scripts/main.js").replace(/^import .*$/gm, ""),
)(system, { warn() {}, error: (e) => assert.fail(e) });
assert.deepEqual([...active], [LIMINAL]);
const guns = "../../test_guns_2d_addon/test_guns_bp/scripts/feature/";
const code = read(guns + "ui.js")
  .replace(/^import .*$/gm, "")
  .replaceAll("export function ", "function ");
const { tickVitals, showAmmoActionBar } = Function(
  "hudApi",
  "DamageHandler",
  code + ";return {tickVitals,showAmmoActionBar}",
)(
  { system },
  {
    estimateArmorPoints() {
      return 28;
    },
  },
);
const tags = new Set(["br_mind:76:" + encodeURIComponent("§e不要回头 6秒")]);
const p = {
  id: "a",
  typeId: "minecraft:player",
  dimension: { id: LIMINAL },
  hasTag: (t) => tags.has(t),
  getTags: () => [...tags],
  getComponent: (k) => (k === "minecraft:health" ? { currentValue: 49, effectiveMax: 96 } : { currentValue: 20 }),
  onScreenDisplay: { setActionBar: (text) => logs.push(text) },
};
const q = { ...p, id: "b" };
assert(isBackroomsLocked(p));
assert(isProtectedTeammate(p, q));
assert(!isProtectedTeammate(p, p));
for (const mob of [
  "bacteria",
  "smiler",
  "death_entity",
  "zombie_faceling",
  "skeleton_faceling",
  "creeper_faceling",
]) {
  const target = { ...q, typeId: "xp_backrooms:" + mob };
  assert.equal(isProtectedTeammate(p, target), false, mob);
  assert.equal(isProtectedTeammate(target, p), false, mob);
}
tickVitals(p, true, 0);
showAmmoActionBar(p, "当前装备\n弹药 11/20");
const rows = logs.at(-1).split("\n");
assert.equal(rows[0], "49/96");
assert.equal(rows.length, 13);
assert.equal(rows.at(-1), "弹药 11/20");
assert(rows[6].includes("理智 76/100") && rows[6].includes("不要回头 6秒"));
p.dimension = { id: "minecraft:overworld" };
p.location = { x: 27800, y: 65, z: 27800 };
q.dimension = p.dimension;
assert(!isProtectedTeammate(p, q));
assert(!isBackroomsLocked(p));
tickVitals(p, false, 20);
assert(!logs.at(-1).includes("理智"));
const hud = JSON.parse(read("../../apocalypse_ui_addon/apocalypse_ui_rp/ui/hud_screen.json"));
const mind = hud.apoc_vitals.controls.find((c) => c.backrooms_sanity).backrooms_sanity;
assert(mind.clips_children && mind.controls[0].mind.offset[1] === -60);
const menu = read("../../sapi_server_addon/sapi_server_bp/scripts/modules/server_menu.js");
assert(menu.includes("if (!brUnlocked)"));
assert(menu.includes("scriptevent apoc_backrooms:enter"));
const creature = read("../backrooms_bp/entities/mob/death_entity.bp_entity.json");
assert.match(creature, /"minecraft:collision_box":\s*\{\s*"height": 1.9, "width": 0.85/);
assert.match(creature, /"deals_damage": "yes"/);
console.log("Dimension registration, eligibility, six hostile families, PvP isolation and HUD separation passed.");
