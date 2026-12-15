// Room templates are the original 16x16 pieces. The void dimension has no biome
// passes. Keep the layout stable regardless of who reaches a chunk first.
export const LIMINAL = "apoc_backrooms:liminal";
export const FLOOR = 32;
export const EDGE = 25008,
  END = 32496;
const NODE = "xp_backrooms:node_property";
const WALL = "xp_backrooms:lobby_striped_wallpaper";
const LARGE = [
  ["rare", 22, 2, 1],
  ["rare", 33, 2, 2],
  ["rare", 34, 2, 2],
  ["rare", 35, 2, 2],
  ["rare", 36, 2, 2],
  ["large", 0, 3, 1],
  ["large", 1, 4, 1],
  ["large", 2, 2, 2],
  ["large", 3, 4, 2],
  ["large", 4, 4, 2],
  ["large", 5, 4, 4],
  ["large", 6, 3, 1],
  ["large", 7, 4, 2],
  ["large", 8, 4, 4],
  ["large", 9, 4, 4],
  ["large", 10, 4, 3],
  ["large", 11, 4, 2],
  ["large_open", 0, 3, 1],
  ["large_open", 1, 4, 4],
];
const RARE = Array.from({ length: 38 }, (_, i) => i).filter((i) => i !== 22 && (i < 33 || i > 36));

export function chunk(v) {
  return Math.floor(v / 16) * 16;
}
export function inLobby(pos) {
  return pos.x >= EDGE && pos.x < END + 16 && pos.z >= EDGE && pos.z < END + 16;
}
function mix(x, z, seed) {
  let h = Math.imul(x, 0x85ebca6b) ^ Math.imul(z, 0xc2b2ae35) ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}
export function roomName(x, z, seed) {
  if (x <= EDGE || z <= EDGE || x >= END || z >= END) return "border";
  const cellX = Math.floor(x / 64),
    cellZ = Math.floor(z / 64);
  const group = mix(cellX, cellZ, seed);
  if (
    group % 100 < 30 &&
    cellX * 64 > EDGE &&
    cellZ * 64 > EDGE &&
    cellX * 64 + 48 < END &&
    cellZ * 64 + 48 < END
  ) {
    const [kind, id, w, h] = LARGE[(group >>> 8) % LARGE.length];
    const dx = (x - cellX * 64) / 16,
      dz = (z - cellZ * 64) / 16;
    if (dx < w && dz < h) return kind + "/" + id + "/" + dx + "_" + dz;
  }
  const roll = mix(x, z, seed ^ 0xab12) % 1000;
  const id = mix(x, z, seed ^ 0x7ade);
  // A central locker room per ordinary 4x4 cell. Leave authored multi-piece rooms intact.
  // The additional random slots keep isolated corridors from following a fixed grid.
  if (group % 100 >= 30 && x % 64 === 16 + ((group >>> 12) & 1) * 16 &&
      z % 64 === 16 + ((group >>> 13) & 1) * 16) return "locker/" + (id % 64);
  if (roll < 22) return "rare/" + RARE[id % RARE.length];
  if (roll < 100) return "locker/" + (id % 64);
  if (roll < 189) return "office/" + (id % 8);
  if (roll < 211) return "hole/" + (id % 8);
  if (roll < 275) return "pillar/" + (id % 15);
  if (roll < 366) return "open/" + (id % 24);
  // The original catalog skips basic/128 and ends at basic/192.
  const number = id % 192;
  return "basic/" + (number >= 128 ? number + 1 : number);
}
export function deathName(node) {
  return node.buildType.slice(6) + "/" + node.structX + "_" + node.structZ;
}
const offsets = [];
for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) offsets.push([x * 16, z * 16]);
offsets.sort(([x, z], [a, b]) => x * x + z * z - a * a - b * b);
export function neighborhood(pos, deathNodes) {
  const x = chunk(pos.x),
    z = chunk(pos.z),
    result = [];
  for (const [dx, dz] of offsets) {
    const a = x + dx,
      b = z + dz;
    if (deathNodes) {
      const node = deathNodes.find((n) => n.x === a && n.z === b);
      if (node)
        result.push({ x: a, z: b, death: deathName(node), near: Math.max(Math.abs(dx), Math.abs(dz)) <= 16 });
    } else if (inLobby({ x: a, z: b })) {
      result.push({ x: a, z: b, near: Math.max(Math.abs(dx), Math.abs(dz)) <= 16 });
    }
  }
  return result;
}

// Reads may fail at the edge of the simulation distance. Never mark an
// unloaded room generated. Markers in the map, not process memory, own rooms.
export function createStream(world, seed, hooks) {
  const cache = new Set();
  const key = ({ x, z }) => x + "," + z;
  const remember = (k) => {
    if (cache.size >= 1024) cache.delete(cache.values().next().value);
    cache.add(k);
  };
  function finish(dim, room, marker, name) {
    const { x, z, death } = room;
    const cmd = dim.getBlock({ x: x + 15, y: marker.location.y, z });
    if (!cmd) return false;
    if (cmd.typeId === "minecraft:repeating_command_block") {
      // Templates contain their entities already. Consume the old second-spawn
      // command immediately and run the native loot/decoration pass just once.
      if (!death && !hooks.dark(room)) hooks.light(dim, room, marker, name);
      hooks.decorate(room, name);
      cmd.setType("minecraft:bedrock");
    }
    return true;
  }
  function generate(dim, room) {
    const { x, z, death } = room;
    const name = death || roomName(x, z, seed);
    const k = key(room);
    if (cache.has(k)) return true;
    const spot = { x, y: FLOOR + (death ? 10 : 32), z };
    let block = dim.getBlock(spot);
    if (!block) return false;
    const border = name === "border";
    if (block.typeId !== (border ? WALL : NODE)) {
      world.structureManager.place(
        "xp_backrooms:" + (death ? "death/" : "lobby/") + name,
        dim,
        { x, y: FLOOR, z },
        { includeBlocks: true, includeEntities: true },
      );
      block = dim.getBlock(spot);
    }
    if (!block || block.typeId !== (border ? WALL : NODE)) return false;
    if (!border && !finish(dim, room, block, name)) return false;
    remember(k);
    return true;
  }
  return { generate, known: (room) => cache.has(key(room)), clear: () => cache.clear() };
}

// Check the two head spaces and real floor before releasing movement.
export function landing(dim, pos, returning = false) {
  const x = Math.floor(pos.x),
    z = Math.floor(pos.z),
    y = Math.floor(pos.y);
  const offsets = returning ? [0, 1, -1, 2, -2, 3, -3] : [0];
  for (const dy of offsets)
    for (let radius = 0; radius <= (returning ? 2 : 5); radius++) {
      for (let dx = -radius; dx <= radius; dx++)
        for (let dz = -radius; dz <= radius; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
          const v = { x: x + dx, y: y + dy, z: z + dz };
          try {
            const floor = dim.getBlock({ ...v, y: v.y - 1 });
            if (
              !floor ||
              floor.isAir ||
              floor.isLiquid ||
              floor.isSolid === false ||
              /(_phased|:void_hole|:fire|:cactus|:magma|:campfire|:lava)$/.test(floor.typeId)
            )
              continue;
            if (dim.getBlock(v)?.isAir && dim.getBlock({ ...v, y: v.y + 1 })?.isAir)
              return { x: v.x + 0.5, y: v.y, z: v.z + 0.5 };
          } catch {}
        }
    }
}
