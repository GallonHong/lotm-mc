import { clearMind } from "./expeditionRules.js";
import { world, system, InputPermissionCategory } from "@minecraft/server";
import { LIMINAL, FLOOR, chunk, inLobby, createStream, neighborhood, landing } from "./roomStream.js";

const ORIGIN = "apoc_backrooms:return_v2",
  INSIDE = "apoc_backrooms:in_backrooms";
const OVERWORLD = "minecraft:overworld";
const allowed = new Set([OVERWORLD, "minecraft:nether", "minecraft:the_end"]);
const busy = [
  "weekly:admission",
  "weekly:participant",
  "extract:admission",
  "apoc_extraction_active",
  "pvp:admission",
  "pvp:participant",
  "daily_in_dungeon",
];
const active = new Map();
let hooks,
  stream,
  timer,
  cursor = 0;
const attempt = (fn) => {
  try {
    return fn();
  } catch {
    return undefined;
  }
};
const validPoint = (v) =>
  v && [v.x, v.y, v.z].every(Number.isFinite) && Math.abs(v.x) < 29999000 && Math.abs(v.z) < 29999000;
const point = (v) => ({ x: v.x, y: v.y, z: v.z });
const alive = (p) => p?.isValid && (p.getComponent("minecraft:health")?.currentValue ?? 1) > 0;
export function liminalDimension() {
  return attempt(() => world.getDimension(LIMINAL));
}
export function isLiminal(p) {
  return p?.dimension?.id === LIMINAL;
}
export function isTraveling(p) {
  return !!active.get(p?.id)?.stage;
}
function directory() {
  const dim = liminalDimension();
  if (!dim || dim.id !== LIMINAL || dim.heightRange.min > FLOOR || dim.heightRange.max < FLOOR + 94) return;
  if (!stream) {
    let seed = world.getDynamicProperty("apoc_backrooms:layout_seed");
    if (!Number.isInteger(seed)) {
      seed = Math.floor(Math.random() * 2147483647);
      world.setDynamicProperty("apoc_backrooms:layout_seed", seed);
    }
    stream = createStream(world, seed, hooks);
  }
  return dim;
}
function spawn(p, forceWorld = false) {
  const bed = !forceWorld && attempt(() => p.getSpawnPoint());
  if (bed && allowed.has(bed.dimension?.id) && validPoint(bed)) return { id: bed.dimension.id, pos: point(bed) };
  const v = world.getDefaultSpawnLocation();
  // Some worlds use a sentinel for spawn Y. Resolve the column after it loads.
  return { id: OVERWORLD, pos: { x: v.x, y: v.y >= -60 && v.y < 315 ? v.y : 100, z: v.z }, surface: true };
}
function readOrigin(p) {
  const val = attempt(() => JSON.parse(p.getDynamicProperty(ORIGIN)));
  return val && allowed.has(val.id) && validPoint(val.pos) ? val : undefined;
}
function save(s, stage) {
  s.stage = stage;
  s.since = system.currentTick;
  s.p.setDynamicProperty(ORIGIN, JSON.stringify({ ...s.origin, stage, death: !!s.nodes }));
}
function permission(p, type, value) {
  attempt(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory[type], value));
}
function begin(s) {
  const p = s.p;
  active.set(p.id, s);
  if (timer === undefined) timer = system.runInterval(pump, 2);
  if (!p.hasTag(INSIDE)) p.addTag(INSIDE);
  permission(p, "Movement", false);
  attempt(() => p.clearVelocity());
  attempt(() =>
    p.camera.fade({
      fadeColor: { red: 0, green: 0, blue: 0 },
      fadeTime: { fadeInTime: 0.12, holdTime: 1.1, fadeOutTime: 0.45 },
    }),
  );
}
function unlock(p, origin) {
  permission(p, "Camera", origin?.camera !== false);
  permission(p, "Movement", origin?.move !== false);
  attempt(() => p.camera.clear());
  attempt(() => p.onScreenDisplay.resetHudElementsVisibility());
}
function forget(s) {
  active.delete(s.id);
  attempt(() => hooks.remove(s.id, s.p));
  if (!active.size) {
    if (timer !== undefined) system.clearRun(timer);
    timer = undefined;
    stream?.clear();
  }
}
function clear(p, s) {
  if (s) forget(s);
  attempt(() => p.removeTag(INSIDE));
  attempt(() => clearMind(p));
  attempt(() => p.removeTag("apoc_backrooms:shot"));
  attempt(() => p.setDynamicProperty(ORIGIN, undefined));
  attempt(() => p.setDynamicProperty("apoc_backrooms:sanity", undefined));
  attempt(() => p.setDynamicProperty("apoc_backrooms:notice", undefined));
  attempt(() => hooks.clearVisuals(p));
  unlock(p, s?.origin);
}
function state(p, origin) {
  return { id: p.id, p, origin, stage: "", rooms: [], key: "", retry: 0 };
}
function queue(s, pos) {
  const key = chunk(pos.x) + ":" + chunk(pos.z);
  if (s.key !== key) {
    s.key = key;
    s.rooms = neighborhood(pos, s.nodes);
    s.pending = s.rooms.filter(room=>!stream.known(room));
  }
}
function transfer(s, target, nodes) {
  const dim = directory();
  if (!dim) throw new Error("后室维度未注册或高度范围不兼容");
  s.nodes = nodes;
  s.target = point(target);
  s.key = "";
  s.retry = 0;
  save(s, "enter");
  begin(s);
  hooks.pause(s.p);
  queue(s, target);
  if (!s.rooms.length) throw new Error("没有可用房间");
  s.nextTick = undefined;
  s.hold = { x: target.x, y: FLOOR + 48, z: target.z };
  s.p.teleport(s.hold, { dimension: dim });
  attempt(() => s.p.playSound("xp_backrooms:teleportation.phasing", { volume: 0.55 }));
}
export function enterLobby(p, opts = {}) {
  if (!alive(p)) return false;
  let s = active.get(p.id);
  if (
    s?.stage ||
    (!s && (!allowed.has(p.dimension.id) || busy.some((k) => p.hasTag(k)))) ||
    (s && !opts.skipExistingCheck)
  )
    return false;
  if (!directory()) {
    p.sendMessage("§c[后室] 独立维度未就绪，请确认启用配套维度包和 Beta API，完全退出世界后再进入。");
    return false;
  }
  if (!s) {
    const get = (k) => attempt(() => p.inputPermissions.isPermissionCategoryEnabled(InputPermissionCategory[k]));
    const pos = validPoint(opts.loc) ? opts.loc : p.location;
    s = state(p, {
      id: p.dimension.id,
      pos: point(pos),
      move: get("Movement") !== false,
      camera: get("Camera") !== false,
    });
  }
  try {
    const candidate = opts.enterAtLocation;
    // Keep nearby teammates together when they use the menu from the same staging area.
    const team = p.getTags().find((tag) => tag.startsWith("sapi_team_"));
    let nearby;
    if (!candidate && team && !isLiminal(p))
      for (const mate of active.values()) {
        if (
          mate.nodes ||
          mate.stage === "return" ||
          mate.origin.id !== s.origin.id ||
          !mate.p.isValid ||
          !mate.p.hasTag(team) ||
          system.currentTick - mate.since > 600
        )
          continue;
        const a = s.origin.pos,
          b = mate.origin.pos;
        if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 12) {
          nearby = mate.target;
          break;
        }
      }
    const dest =
      candidate && inLobby(candidate) ? candidate : nearby || hooks.lobbyLocation(opts.loc || s.origin.pos);
    transfer(s, { x: Math.floor(dest.x) + 0.5, y: FLOOR + 2, z: Math.floor(dest.z) + 0.5 });
    return true;
  } catch (err) {
    fault(s, err);
    return false;
  }
}
export function enterDeath(p, pos, nodes, loaded) {
  const s = active.get(p.id);
  if (!s || s.stage || !alive(p) || !isLiminal(p)) return false;
  try {
    s.loaded = loaded;
    transfer(s, pos, nodes);
    return true;
  } catch (err) {
    fault(s, err);
    return false;
  }
}
function fault(s, err) {
  console.warn("[Backrooms] " + String(err));
  if (!s.p.isValid) {
    forget(s);
    return;
  }
  if (!isLiminal(s.p) && s.stage !== "return") {
    clear(s.p, s);
    return;
  }
  returnHome(s.p, "§c[后室] 房间加载失败，正在安全返回。");
}
function sendHome(s) {
  const dest = s.destination,
    dim = world.getDimension(dest.id);
  const { min, max } = dim.heightRange;
  const pos = { ...dest.pos, y: Math.max(min + 2, Math.min(max - 3, dest.pos.y)) };
  s.hold = { ...pos, y: Math.min(max - 3, pos.y + 4) };
  s.p.teleport(s.hold, { dimension: dim });
}
export function returnHome(p, message) {
  if (!p?.isValid) return false;
  let s = active.get(p.id);
  if (s?.stage === "return") return false;
  if (!s && !isLiminal(p) && !readOrigin(p)) return false;
  s = s || state(p, readOrigin(p) || spawn(p));
  if (!alive(p)) {
    forget(s);
    return false;
  }
  if (message) attempt(() => p.sendMessage(message));
  attempt(() => hooks.detach(p));
  s.nodes = undefined;
  s.loaded = undefined;
  s.retry = 0;
  s.destination = s.origin;
  save(s, "return");
  begin(s);
  attempt(() => sendHome(s));
  return true;
}
function tryLand(s, age) {
  const { p, destination: d } = s;
  if (p.dimension.id === d.id && s.hold) {
    const dim = p.dimension;
    const probe = attempt(() => dim.getBlock(s.hold));
    if (probe) {
      let target = !d.surface && landing(dim, d.pos, true);
      if (!target && (age > 16 || d.surface)) {
        const top = attempt(() => dim.getTopmostBlock({ x: Math.floor(d.pos.x), z: Math.floor(d.pos.z) }));
        if (top && !top.isLiquid && top.location.y < dim.heightRange.max - 2)
          target = landing(dim, { ...top.location, y: top.location.y + 1 }, true);
      }
      if (target) {
        p.teleport(target, { dimension: dim });
        p.clearVelocity();
        clear(p, s);
        p.sendMessage("§a[后室] 已安全离开。");
        return;
      }
    }
    hold(s);
  }
  if (age >= 80 || (age >= 12 && p.dimension.id !== d.id)) {
    if (s.retry >= 2) {
      // Never release someone over a void. Keep the persisted origin on failure.
      if (isLiminal(p)) {
        s.retry = 0;
        s.since = system.currentTick;
        attempt(() => sendHome(s));
        return;
      }
      const safe = attempt(() => landing(p.dimension, p.location, true));
      if (safe) {
        p.teleport(safe);
        clear(p, s);
        return;
      }
      emergency(s);
      return;
    }
    s.destination = spawn(p, ++s.retry > 1);
    s.since = system.currentTick;
    attempt(() => sendHome(s));
  }
}
function emergency(s) {
  const p = s.p;
  const dest = spawn(p, true);
  const dim = world.getDimension(OVERWORLD);
  const spot = {
    x: Math.floor(dest.pos.x),
    y: Math.min(dim.heightRange.max - 4, Math.max(80, Math.floor(dest.pos.y) + 8)),
    z: Math.floor(dest.pos.z),
  };
  if (p.dimension.id === OVERWORLD && attempt(() => dim.getBlock(spot))) {
    for (let y = spot.y; y < dim.heightRange.max - 3; y++) {
      const floor = dim.getBlock({ ...spot, y });
      if (
        !floor?.isAir ||
        !dim.getBlock({ ...spot, y: y + 1 })?.isAir ||
        !dim.getBlock({ ...spot, y: y + 2 })?.isAir
      )
        continue;
      floor.setType("minecraft:stone");
      p.teleport({ ...spot, x: spot.x + 0.5, y: y + 1, z: spot.z + 0.5 });
      clear(p, s);
      p.sendMessage("§e[后室] 返回点不可用，已在世界出生点上方生成应急落脚处。");
      return;
    }
  }
  s.retry = 0;
  s.destination = dest;
  s.since = system.currentTick;
  attempt(() => sendHome(s));
}
function hold(s) {
  const p = s.p;
  p.clearVelocity();
  if (Math.abs(p.location.y - s.hold.y) > 0.3) p.teleport(s.hold);
}
// Every entrance uses the same 3x53 original tunnel. It occupies a separate
// band above the generated rooms, so no room, container or player-built block
// needs to be cut out and restored after an interrupted transition.
function startFall(s, safe) {
  const { p, target } = s,
    dim = p.dimension;
  const base = { x: chunk(target.x) + 7, y: FLOOR + 40, z: chunk(target.z) + 7 };
  const roof = dim.getBlock({ ...base, x: base.x + 1, z: base.z + 1, y: base.y + 52 });
  if (!roof) return;
  if (roof.typeId !== "minecraft:black_concrete") {
    world.structureManager.place("xp_backrooms:fall_tunnel", dim, base, {
      includeBlocks: true,
      includeEntities: false,
    });
  }
  if (dim.getBlock({ ...base, x: base.x + 1, z: base.z + 1 })?.typeId !== "xp_backrooms:damp_carpet") return;
  s.hold = { x: base.x + 1.5, y: base.y + 45, z: base.z + 1.5 };
  s.landing = safe;
  save(s, "fall");
  p.teleport(s.hold);
  p.clearVelocity();
  attempt(() => hooks.phase(p, target));
  attempt(() => p.playSound("xp_backrooms:intro.wind", { volume: 0.32 }));
}
function continueFall(s, age) {
  const { p, hold: top } = s;
  if (age < 14) {
    hold(s);
    return;
  }
  // Survival uses gravity. Flying, levitating or slow-falling players follow the
  // same accelerating drop without changing their original game mode.
  const t = age - 14;
  const expected = top.y - Math.min(43, 0.032 * t * t);
  if (
    p.location.y > expected + 2 ||
    Math.abs(p.location.x - top.x) > 0.46 ||
    Math.abs(p.location.z - top.z) > 0.46
  ) {
    p.teleport({ ...top, y: Math.min(p.location.y, expected) });
  }
  if (p.location.y > top.y - 41 && t < 44) return;
  const safe = landing(p.dimension, s.landing);
  if (!safe) throw new Error("落地点已被占用");
  p.clearVelocity();
  p.teleport(safe);
  p.clearVelocity();
  attempt(() => p.runCommand("stopsound @s xp_backrooms:intro.wind"));
  hooks.arrive(p, s.origin);
  save(s, "");
  unlock(p, s.origin);
}
function arrive(s) {
  const { p, target, nodes } = s;
  if (nodes) {
    save(s, "");
    unlock(p, s.origin);
    s.loaded();
    s.loaded = undefined;
  } else {
    const safe =
      landing(p.dimension, target) ||
      landing(p.dimension, { x: chunk(target.x) + 8, y: FLOOR + 2, z: chunk(target.z) + 8 });
    if (!safe) {
      if (++s.retry > 3) throw new Error("房间没有安全落点");
      const pos = { x: target.x + 16, y: FLOOR + 2, z: target.z };
      s.target = pos;
      s.hold = { ...pos, y: FLOOR + 48 };
      p.teleport(s.hold);
      queue(s, pos);
      return;
    }
    if (s.resume) {
      p.teleport(safe);
      p.clearVelocity();
      hooks.arrive(p, s.origin);
      save(s, "");
      unlock(p, s.origin);
      s.resume = false;
    } else startFall(s, safe);
  }
}
function pump() {
  const sessions = [...active.values()];
  if (!sessions.length) return;
  // One new template per tick pair for the entire server, rotating fairly.
  let budget = 1;
  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[(cursor + i) % sessions.length],
      p = s.p;
    try {
      // Skip alternate pump passes only for settled exploration. Keep streaming,
      // transitions, chase and the director on their existing schedules.
      if (!s.stage && !s.nodes && !s.pending?.length && system.currentTick < (s.nextTick || 0)
          && system.currentTick < (s.nextCheck || 0)) continue;
      s.nextCheck = system.currentTick + 4;
      if (!alive(p)) {
        forget(s);
        continue;
      }
      const age = system.currentTick - s.since;
      if (s.stage === "return") {
        tryLand(s, age);
        continue;
      }
      if (!isLiminal(p)) {
        if (s.stage && age < 12) continue;
        clear(p, s);
        continue;
      }
      if (s.stage === "fall") {
        continueFall(s, age);
        continue;
      }
      if (s.stage) {
        if (age > 400) {
          fault(s, "入场等待超时");
          continue;
        }
        hold(s);
      } else {
        if (p.location.y < FLOOR - 10) {
          returnHome(p, "§e[后室] 已脱离地图边界，正在返回。");
          continue;
        }
        queue(s, p.location);
        if (!s.rooms.length) {
          returnHome(p, "§e[后室] 你已离开有效区域。");
          continue;
        }
      }
      if (budget && s.pending.length) {
        // Neighbours can complete the same room; never re-scan a settled 5x5 window.
        while (s.pending.length && stream.known(s.pending[0])) s.pending.shift();
        const next = s.pending.shift();
        if (next) {
          budget--;
          try {
            if (!stream.generate(p.dimension, next)) s.pending.push(next);
          } catch (err) {
            if (!String(err).toLowerCase().includes("unloaded")) throw err;
            s.pending.push(next);
          }
        }
      }
      if (s.stage && age >= 12 && !s.pending.some(room=>room.near)) arrive(s);
      if (!s.stage && system.currentTick >= (s.nextTick || 0)) {
        s.nextTick = Math.max(s.nextTick || 0, system.currentTick - 1) + 5;
        hooks.tick(p, !!s.nodes);
      }
    } catch (err) {
      if (s.stage === "return") {
        if (system.currentTick - s.since > 100) attempt(() => emergency(s));
      } else fault(s, err);
    }
  }
  cursor = (cursor + 1) % sessions.length;
}
function recover(p) {
  if (!alive(p) || active.has(p.id)) return;
  const prior = readOrigin(p),
    legacy = hooks.legacy(p);
  if (!isLiminal(p) && !prior && !legacy) {
    if (p.hasTag(INSIDE)) p.removeTag(INSIDE);
    return;
  }
  const s = state(p, prior || legacy || spawn(p));
  if (!isLiminal(p) && !legacy && prior?.stage !== "return") {
    // A genuine death/respawn or a completed external teleport takes priority.
    clear(p, s);
    return;
  }
  if (
    isLiminal(p) &&
    prior &&
    !prior.stage &&
    !prior.death &&
    inLobby(p.location) &&
    p.location.y >= FLOOR &&
    p.location.y < FLOOR + 34 &&
    directory()
  ) {
    try {
      s.resume = true;
      transfer(s, point(p.location));
      return;
    } catch (err) {
      fault(s, err);
      return;
    }
  }
  active.set(p.id, s);
  returnHome(p, "§e[后室] 检测到上次探索中断，正在恢复安全位置。");
}
function cancelPlayerDamage(ev) {
  const p = ev.hurtEntity;
  if (p?.typeId !== "minecraft:player") return;
  if (
    isTraveling(p) ||
    (ev.damageSource?.cause === "fall" &&
      isLiminal(p) &&
      system.currentTick - (active.get(p.id)?.since ?? -100) < 20)
  ) {
    ev.cancel = true;
    return;
  }
  if (!isLiminal(p)) return;
  const source = ev.damageSource;
  const attacker = source?.damagingEntity;
  const owner = attempt(
    () => (source?.damagingProjectile || attacker)?.getComponent("minecraft:projectile")?.owner,
  );
  if ([attacker, owner].some((a) => a?.typeId === "minecraft:player" && a.id !== p.id)) ev.cancel = true;
}
export function startExpeditions(adapter) {
  hooks = adapter;
  world.beforeEvents.entityHurt.subscribe(cancelPlayerDamage);
  world.afterEvents.playerLeave.subscribe(({ playerId }) => {
    const s = active.get(playerId);
    if (s) forget(s);
  });
  world.afterEvents.entityDie.subscribe(({ deadEntity: p }) => {
    if (p?.typeId !== "minecraft:player") return;
    const s = active.get(p.id);
    if (s) forget(s);
  });
  world.afterEvents.playerSpawn.subscribe(({ player: p }) => system.run(() => recover(p)));
  world.afterEvents.playerDimensionChange?.subscribe(({ player: p }) =>
    system.run(() => {
      if (!p?.isValid || !isLiminal(p) || active.has(p.id)) return;
      recover(p);
    }),
  );
  system.run(() => {
    hooks.init();
    for (const p of world.getAllPlayers()) recover(p);
  });
}
