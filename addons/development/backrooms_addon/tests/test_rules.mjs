import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createDirector, RULES } from "../backrooms_bp/scripts/expeditionRules.js";
import { FLOOR, LIMINAL, roomName, chunk, deathName, neighborhood } from "../backrooms_bp/scripts/roomStream.js";
const source = readFileSync(new URL("../backrooms_bp/scripts/main.js", import.meta.url), "utf8");
const catalog = new Set();
const template = (key) => {
  assert(
    existsSync(new URL("../backrooms_bp/structures/xp_backrooms/" + key + ".mcstructure", import.meta.url)),
    key,
  );
};
for (let x = 25008; x <= 32496; x += 16)
  for (let z = 25008; z <= 32496; z += 16) {
    const name = roomName(x, z, 73);
    catalog.add(name);
    const [kind, id, piece] = name.split("/");
    if (piece) {
      const [dx, dz] = piece.split("_").map(Number);
      assert.equal(roomName(x - 16 * dx, z - 16 * dz, 73), kind + "/" + id + "/0_0");
    }
  }
for (const name of catalog) template("lobby/" + name);
assert.equal(catalog.size, 488, "all 487 rooms plus border must be reachable");
template("fall_tunnel");
const layoutStart = source.indexOf("re=[{x:0,z:7");
const layoutEnd = source.indexOf(',gp="xp_backrooms:teleportation.phasing"', layoutStart);
const [grid, choices] = Function(
  "S",
  "rn",
  "let " + source.slice(layoutStart, layoutEnd) + ";return [re,$o]",
)({}, {});
assert.equal(grid.length, 64);
const layouts = new Set();
for (const profile of choices) {
  const nodes = grid.map((node) => ({
    x: -25088 + 16 * node.x,
    z: -25088 + 16 * node.z,
    structX: node.x,
    structZ: node.z,
    buildType: profile.spawn.nodes.includes(node)
      ? "death_spawn"
      : profile.exit.node === node
        ? "death_exit"
        : "death_base",
  }));
  assert.equal(nodes.filter((n) => n.buildType === "death_exit").length, 1);
  for (const n of nodes) {
    layouts.add(deathName(n));
    template("death/" + deathName(n));
    assert(neighborhood({ x: n.x + 8, z: n.z + 8 }, nodes).some((q) => q.x === n.x && q.z === n.z && q.near));
  }
}
assert.equal(layouts.size, 84);
assert.equal(chunk(-25089), -25104);
assert.equal(FLOOR, 32);
assert(source.includes("enterPhasedGateway(player,r)") && source.includes("enterPhasedGateway(p,b)"));
assert(!source.includes("entity.teleport({x:s.x"));
assert(!source.includes('getDimension("minecraft:overworld").setBlockType'));
assert(!source.includes("testfor @s[hasitem="));
assert(!source.includes("this.dimension.setWeather("));
assert(!source.includes("gameRules.commandBlocksEnabled="));
assert(!existsSync(new URL("../backrooms_bp/feature_rules/lobby.fr.json", import.meta.url)));
const brTouches = Function(
  "isTraveling",
  source.slice(source.indexOf("function brTouches("), source.indexOf("function gatewayReturnPoint(")) +
    ";return brTouches;",
)((p) => p.travel);
const hit = { location: { x: 5.5, y: 65, z: 6.5 }, isValid: true, getVelocity: () => ({ y: -0.1 }) };
const block = { x: 5, y: 64, z: 6 };
assert(brTouches(hit, block));
hit.location.y = 62.1;
assert(!brTouches(hit, block));
hit.location.y = 62.7;
assert(brTouches(hit, block));
hit.location.x = 6.4;
assert(!brTouches(hit, block));
hit.location.x = 5.5;
hit.travel = true;
assert(!brTouches(hit, block));
for (const name of ["stone", "deepslate", "dirt", "gravel", "grass", "sand"]) {
  const def = readFileSync(
    new URL("../backrooms_bp/blocks/functional/gateway/" + name + ".json", import.meta.url),
    "utf8",
  );
  assert(def.includes("xp_backrooms:entry_gateway.player_teleportation") && def.includes("minecraft:tick"));
}
function harness(roll = 0) {
  let tick = 0,
    team = false,
    armor = false,
    room = { is_lit: true },
    play = true;
  const logs = [],
    loot = [],
    alarms = [],
    lost = [],
    cues = [],
    props = new Map(),
    tags = new Set();
  const a = {
    id: "1",
    location: { x: 1, y: 34, z: 1 },
    yaw: 179,
    getRotation() {
      return { y: this.yaw };
    },
    getViewDirection() {
      return { x: 0, z: 1 };
    },
    sendMessage: (m) => logs.push(m),
    playSound: (...x) => cues.push(x),
    getDynamicProperty: (k) => props.get(k),
    setDynamicProperty: (k, v) => props.set(k, v),
    getTags: () => [...tags],
    hasTag: (k) => tags.has(k),
    addTag: (k) => tags.add(k),
    removeTag: (k) => tags.delete(k),
  };
  const friend = { ...a, id: "2", getTags: () => [], addTag() {}, removeTag() {}, setDynamicProperty() {} };
  const api = {
    now: () => tick,
    clock: () => 1e6 + tick * 50,
    near: () => (team ? [a, friend] : [a]),
    eligible: () => play,
    room: () => room,
    suit: () => armor,
    give: (p, c) => loot.push(c),
    encounter: () => cues.push("encounter"),
    attract: (p, dark) => alarms.push([tick, dark]),
    lost: (p) => {
      lost.push(p.id);
      controller.pause(p);
    },
    darkness: () => cues.push("dark"),
    discover: () => true,
  };
  const controller = createDirector(api, () => roll);
  controller.join(a);
  controller.join(friend);
  function advance(steps, walk = false) {
    for (let i = 0; i < steps; i++) {
      tick += 5;
      if (walk) a.location = { ...a.location, x: a.location.x + 0.7 };
      controller.tick(a);
    }
  }
  return {
    a,
    props,
    controller,
    advance,
    logs,
    cues,
    loot,
    alarms,
    lost,
    tags,
    team: () => (team = true),
    armor: () => (armor = true),
    creative: () => (play = false),
    dark: () => (room = { is_lit: false }),
    rare: () => (room = { origin: { x: 100, z: 100 }, type: "rare", is_lit: true }),
    sanity: () => props.get("apoc_backrooms:sanity"),
  };
}
for (let index = 0; index < RULES.length; index++) {
  for (const fails of [true, false]) {
    const h = harness(index / 5 + 0.01);
    const start = 4 * (95 + Math.floor((index / 5 + 0.01) * 71));
    h.advance(start + 16, true);
    assert(
      h.logs.some((log) => log.includes(RULES[index].title)),
      h.logs.join(","),
    );
    // Silence violations begin immediately after the grace period.
    if (index === 0 && !fails) continue;
    if (index === 1) h.a.yaw = fails ? 0 : -177;
    if (index === 2 && fails) continue;
    if (index === 3 && fails) h.controller.noise(h.a, 15, "locker");
    h.advance(4 * RULES[index].seconds, index === 4 && !fails);
    if (fails) {
      assert.deepEqual(h.loot, []);
      assert(h.logs.find((x) => x.includes("违反规则")));
    } else {
      assert.equal(h.loot.length, 1);
      assert(h.loot[0] >= 3 && h.loot[0] <= 6);
      if (index === 2) assert(h.cues.includes("dark"));
    }
  }
}
{
  const h = harness(0);
  h.advance(380, true);
  h.advance(76);
  assert.deepEqual(h.loot, [3]);
  h.advance(1250);
  assert.equal(h.loot.length, 1, "standing still cannot farm more tickets");
  h.controller.noise(h.a, 80, "explosion");
  h.advance(4);
  assert(h.alarms.length > 0);
  h.controller.hurt(h.a);
  const before = h.sanity();
  h.controller.hurt(h.a);
  assert.equal(h.sanity(), before);
  h.controller.almond(h.a);
  assert.equal(h.sanity(), Math.min(100, before + 25));
  h.controller.almond(h.a);
  assert.equal(h.sanity(), 100);
  assert([...h.tags].some((t) => t.startsWith("br_mind:100:")));
  h.controller.deathExit(h.a);
  assert.equal(h.loot.length, 1);
  h.controller.pause(h.a);
  h.controller.deathExit(h.a);
  h.controller.deathExit(h.a);
  assert.deepEqual(h.loot, [3, 15]);
}
{
  const a = harness(),
    b = harness();
  b.armor();
  b.team();
  a.dark();
  b.dark();
  a.advance(240);
  b.advance(240);
  assert(a.sanity() < b.sanity());
  a.advance(3600);
  assert.deepEqual(a.lost, ["1"]);
  assert.deepEqual(a.loot, []);
  const c = harness();
  c.rare();
  c.advance(12);
  assert.deepEqual(c.loot, [5]);
  const d = harness();
  d.creative();
  d.rare();
  d.advance(1000, true);
  assert.deepEqual(d.loot, []);
}
console.log(
  "487 lobby rooms, 84 death variants, six gateways, five anomalies, sanity, noise and ticket limits passed.",
);

{
  const h = harness();
  h.tags.add("apoc_water:uncanny");
  h.advance(1);
  assert.equal(h.sanity(), 95);
  assert(!h.tags.has("apoc_water:uncanny"));
  h.advance(8);
  assert.equal(h.sanity(), 95, "one successful swim costs sanity only once");
}

assert(source.includes('o.type!=="locker"&&Math.random()>'), "dedicated locker rooms must retain lockers");
for (let seed = 0; seed < 128; seed++) {
  for (const [x,z] of [[26624,28928],[26560,28800]]) {
    const names=Array.from({length:16},(_,i)=>roomName(x+i%4*16,z+Math.floor(i/4)*16,seed));
    assert(names.some(n=>n.startsWith("locker/") || n.split("/").length===3));
  }
}

{
  const h = harness(0);
  h.creative();
  h.a.yaw=0;
  h.a.getGameMode=()=>"Creative";
  h.advance(381,true);
  assert(h.logs.some(m=>m.includes("后室广播")));
  assert(h.cues.some(c=>c[0]==="xp_backrooms:block.damp_carpet.step" && c[1].location.z < 1));
  h.advance(90);
  assert.deepEqual(h.loot,[]);
  const observer = harness(0);
  observer.a.getGameMode=()=>"Spectator";
  observer.advance(1000,true);
  assert.deepEqual(observer.cues,[]);
  assert.equal(observer.sanity(),100);
  const idle = harness(0);
  idle.advance(380);
  assert.deepEqual(idle.cues,[]);
}

{
  const h = harness(0);
  h.advance(219,true);
  assert(!h.cues.includes("encounter"));
  h.advance(6,true);
  assert.equal(h.cues.filter(x=>x==="encounter").length,1);
  h.advance(120,true);
  assert.equal(h.cues.filter(x=>x==="encounter").length,1);
  const creative=harness(0);
  creative.creative();
  creative.advance(300,true);
  assert(!creative.cues.includes("encounter"));
}
