import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as rooms from "../backrooms_bp/scripts/roomStream.js";
import { clearMind } from "../backrooms_bp/scripts/expeditionRules.js";
const read = (name) => readFileSync(new URL("../backrooms_bp/scripts/" + name + ".js", import.meta.url), "utf8");
const code = read("expeditions")
  .replace(/^import .*$/gm, "")
  .replaceAll("export function ", "function ");
const { LIMINAL, FLOOR } = rooms;
const OVER = "minecraft:overworld";
const signal = () => {
  const list = [];
  return {
    subscribe(f) {
      list.push(f);
    },
    emit(e) {
      for (const f of list) f(e);
    },
  };
};
const events = () =>
  Object.fromEntries(
    ["entityDie", "entityHurt", "playerLeave", "playerSpawn", "playerDimensionChange"].map((n) => [n, signal()]),
  );
function harness() {
  let serial = 0,
    fixtures = 0,
    cityAvailable = true,
    blocked = false;
  const timers = new Map(),
    players = [],
    log = [],
    props = new Map(),
    trace = [],
    blocks = new Map(),
    loads = [];
  const mapKey = ({ x, y, z }) => [Math.floor(x), Math.floor(y), Math.floor(z)].join();
  const system = {
    currentTick: 0,
    run: (f) => f(),
    runInterval(f, interval) {
      timers.set(++serial, { f, interval });
      return serial;
    },
    clearRun: (id) => timers.delete(id),
  };
  function dim(id) {
    return {
      id,
      heightRange: { min: -64, max: 320 },
      getBlock(pos) {
        const k = mapKey(pos);
        if (id === LIMINAL && blocked) return;
        const name =
          blocks.get(id + k) || (id === OVER && Math.floor(pos.y) === 69 ? "minecraft:stone" : "minecraft:air");
        return {
          typeId: name,
          isAir: name === "minecraft:air",
          isSolid: name !== "minecraft:air",
          isLiquid: false,
          location: pos,
          setType(type) {
            blocks.set(id + k, type);
          },
        };
      },
      getTopmostBlock: () => (id === OVER ? { location: { x: 10, y: 69, z: 20 } } : undefined),
    };
  }
  const overworld = dim(OVER),
    liminal = dim(LIMINAL);
  const set = (v, name) => blocks.set(LIMINAL + mapKey(v), name);
  const world = {
    beforeEvents: events(),
    afterEvents: events(),
    getAllPlayers: () => players,
    getDefaultSpawnLocation: () => ({ x: 10, y: 70, z: 20 }),
    getDimension(id) {
      if (id === LIMINAL && cityAvailable) return liminal;
      if (id === OVER) return overworld;
      throw new Error("not registered");
    },
    getDynamicProperty: (k) => props.get(k),
    setDynamicProperty: (k, v) => props.set(k, v),
    structureManager: {
      place(name, d, pos) {
        assert.equal(d.id, LIMINAL);
        if (name.endsWith("fall_tunnel")) {
          fixtures++;
          set({ x: pos.x + 1, y: pos.y, z: pos.z + 1 }, "xp_backrooms:damp_carpet");
          set({ x: pos.x + 1, y: pos.y + 52, z: pos.z + 1 }, "minecraft:black_concrete");
          return;
        }
        const death = name.includes("death/");
        loads.push({ name, tick: system.currentTick, pos });
        const marker = { ...pos, y: pos.y + (death ? 10 : 32) };
        set(marker, "xp_backrooms:node_property");
        set({ ...marker, x: marker.x + 15 }, "minecraft:repeating_command_block");
        for (let x = 0; x < 16; x++)
          for (let z = 0; z < 16; z++)
            set({ x: pos.x + x, y: pos.y + 1, z: pos.z + z }, "xp_backrooms:damp_carpet");
      },
    },
  };
  const environment = { world, system, ...rooms, clearMind, InputPermissionCategory: { Camera: 1, Movement: 2 } };
  const api = Function(
    ...Object.keys(environment),
    code + ";return {startExpeditions,enterLobby,enterDeath,isTraveling,returnHome,active};",
  )(...Object.values(environment));
  api.startExpeditions({
    init() {},
    legacy() {},
    dark: () => false,
    light() {},
    decorate() {},
    pause() {},
    detach() {},
    clearVisuals() {},
    remove() {},
    phase: (p) => log.push("fall:" + p.id),
    arrive: (p) => log.push("ready:" + p.id),
    tick() {},
    lobbyLocation: () => ({ x: 28520, z: 28520 }),
  });
  function player(id, x = 12) {
    const data = new Map(),
      tags = new Set(),
      control = new Map();
    const p = {
      id,
      isValid: true,
      typeId: "minecraft:player",
      location: { x, y: 70, z: 13 },
      dimension: overworld,
      health: 20,
      getDynamicProperty: (k) => data.get(k),
      setDynamicProperty: (k, v) => data.set(k, v),
      getTags: () => [...tags],
      hasTag: (k) => tags.has(k),
      addTag: (k) => tags.add(k),
      removeTag: (k) => tags.delete(k),
      getComponent: () => ({ currentValue: p.health }),
      getSpawnPoint: () => null,
      inputPermissions: {
        isPermissionCategoryEnabled: (k) => control.get(k) ?? true,
        setPermissionCategory: (k, v) => control.set(k, v),
      },
      get canMove() {
        return control.get(2) ?? true;
      },
      sendMessage: (m) => log.push(m),
      playSound: (sound) => log.push(sound),
      camera: { fade() {}, clear() {} },
      clearVelocity() {},
      teleport(pos, opt = {}) {
        this.location = { ...pos };
        this.dimension = opt.dimension || this.dimension;
        trace.push({ ...pos, id, dim: this.dimension.id });
      },
    };
    players.push(p);
    return p;
  }
  function advance(n) {
    for (let i = 0; i < n; i++) {
      system.currentTick++;
      for (const { f, interval } of [...timers.values()]) if (system.currentTick % interval === 0) f();
    }
  }
  function reconnect(p) {
    world.afterEvents.playerLeave.emit({ playerId: p.id });
    world.afterEvents.playerSpawn.emit({ player: p });
  }
  function hurt(p, src) {
    const ev = { hurtEntity: p, damageSource: src, cancel: false };
    world.beforeEvents.entityHurt.emit(ev);
    return ev.cancel;
  }
  return {
    api,
    world,
    log,
    trace,
    loads,
    player,
    advance,
    timers,
    reconnect,
    hurt,
    blocked: (v) => (blocked = v),
    disable: () => (cityAvailable = false),
    fixtures: () => fixtures,
  };
}
{
  const h = harness(),
    p = h.player("A"),
    q = h.player("B", 34);
  assert(h.api.enterLobby(p));
  assert(!h.api.enterLobby(p));
  assert(h.api.enterLobby(q));
  assert.equal(p.dimension.id, LIMINAL);
  assert(!p.canMove);
  h.advance(45);
  assert(h.log.includes("fall:A") && h.log.includes("fall:B"));
  assert(!p.canMove);
  h.advance(125);
  assert(p.canMove && q.canMove);
  assert.equal(p.location.y, FLOOR + 2);
  assert.equal(h.fixtures(), 1);
  assert.equal(h.loads.length, 25);
  assert.equal(new Set(h.loads.map((item) => item.tick)).size, h.loads.length);
  const ys = h.trace.filter((t) => t.id === "A" && t.y > FLOOR + 40).map((t) => t.y);
  assert(ys.length > 8 && Math.max(...ys) - Math.min(...ys) > 35, "flight and creative use the same full tunnel");
  assert(h.hurt(p, { damagingEntity: q }));
  assert(h.hurt(p, { damagingProjectile: { getComponent: () => ({ owner: q }) } }));
  assert(!h.hurt(p, { damagingEntity: { typeId: "xp_backrooms:bacteria" } }));
  assert(!h.hurt(p, { damagingEntity: p }));
  h.reconnect(p);
  h.advance(35);
  assert(p.canMove && h.log.filter((e) => e === "fall:A").length === 1, "no replay on clean resume");
  assert.equal(h.loads.length, 25);
  assert(h.api.returnHome(p));
  assert(!h.api.returnHome(p));
  h.advance(4);
  assert.equal(p.dimension.id, OVER);
  assert.equal(p.location.x, 12.5);
  assert(p.canMove);
  assert(!h.hurt(p, { damagingEntity: q }));
  assert(!p.hasTag("apoc_backrooms:in_backrooms"));
  assert.equal(q.dimension.id, LIMINAL);
  assert(q.canMove);
  assert(h.api.returnHome(q));
  h.advance(4);
  assert.equal(q.location.x, 34.5);
  assert.equal(h.timers.size, 0);
  assert(h.api.enterLobby(p));
  h.advance(150);
  assert.equal(h.loads.length, 25, "marker reuse after idle");
}
{
  const h = harness(),
    p = h.player("missing");
  h.disable();
  assert.equal(h.api.enterLobby(p), false);
  assert(p.canMove && p.dimension.id === OVER);
  assert.equal(h.timers.size, 0);
  assert(!p.hasTag("apoc_backrooms:in_backrooms"));
}
{
  const h = harness(),
    p = h.player("admission");
  for (const tag of ["pvp:participant", "weekly:admission", "extract:admission", "daily_in_dungeon"]) {
    p.addTag(tag);
    assert(!h.api.enterLobby(p));
    p.removeTag(tag);
  }
  h.blocked(true);
  h.api.enterLobby(p);
  h.advance(420);
  assert.equal(p.dimension.id, OVER);
  assert(p.canMove);
  assert.equal(h.timers.size, 0);
}
for (const time of [2, 40]) {
  const h = harness(),
    p = h.player("reenter");
  h.api.enterLobby(p);
  h.advance(time);
  h.reconnect(p);
  h.advance(12);
  assert.equal(p.dimension.id, OVER);
  assert(p.canMove);
  assert.equal(h.timers.size, 0);
}
{
  const h = harness(),
    p = h.player("chase");
  h.api.enterLobby(p);
  h.advance(120);
  const nodes = [];
  let count = 0;
  for (let x = 0; x < 8; x++)
    for (let z = 0; z < 8; z++)
      nodes.push({ x: -26000 + x * 16, z: -26000 + z * 16, structX: x, structZ: z, buildType: "death_base" });
  assert(
    h.api.enterDeath(p, { x: -25992, y: FLOOR + 2, z: -25992 }, nodes, () => {
      count++;
      p.teleport({ x: -25992, y: FLOOR + 2, z: -25992 });
    }),
  );
  h.advance(60);
  assert.equal(count, 1);
  assert.equal(p.dimension.id, LIMINAL);
  h.reconnect(p);
  h.advance(12);
  assert.equal(p.dimension.id, OVER);
  assert(p.canMove);
  assert.equal(h.timers.size, 0);
}
{
  const h = harness(),
    p = h.player("respawn");
  h.api.enterLobby(p);
  h.advance(120);
  p.health = 0;
  h.world.afterEvents.entityDie.emit({ deadEntity: p });
  p.health = 20;
  p.dimension = h.world.getDimension(OVER);
  p.location = { x: 99, y: 70, z: 97 };
  h.world.afterEvents.playerSpawn.emit({ player: p });
  h.advance(30);
  assert.equal(p.location.x, 99);
  assert(p.canMove);
  assert.equal(h.timers.size, 0);
}
console.log(
  "Dimension travel, simultaneous arrivals, tunnel, return and recovery, PvP guard, timeout and room reuse passed.",
);
