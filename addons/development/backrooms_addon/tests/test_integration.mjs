import * as printer from "../backrooms_bp/scripts/printer.js";
import * as offsets from "../backrooms_bp/scripts/roomOffsets.js";
// Load the actual pack entry, including the vendor bundle, with a minimal server.
// This exercises registration and travel wiring; it does not render the game.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as room from "../backrooms_bp/scripts/roomStream.js";
import * as rules from "../backrooms_bp/scripts/expeditionRules.js";
const { LIMINAL, FLOOR } = room;
const read = (f) => readFileSync(new URL("../backrooms_bp/scripts/" + f + ".js", import.meta.url), "utf8");
let rejectBonus = false;
const props = new Map(),
  signals = () =>
    new Proxy(
      {},
      {
        get(target, k) {
          return (target[k] ??= {
            listeners: [],
            subscribe(f) {
              this.listeners.push(f);
              return f;
            },
            emit(e) {
              for (const f of this.listeners) f(e);
            },
            unsubscribe() {},
          });
        },
      },
    );
const fns = new Map();
let tick = 0,
  serial = 0;
function set(fn, after, delay = 0) {
  fns.set(++serial, { fn, next: tick + after, delay });
  return serial;
}
const system = {
  beforeEvents: signals(),
  afterEvents: signals(),
  get currentTick() {
    return tick;
  },
  run: (f) => set(f, 1),
  runInterval: (f, n) => set(f, n || 1, n || 1),
  runTimeout: (f, n) => set(f, n || 1),
  clearRun: (id) => fns.delete(id),
  waitTicks: (n) => new Promise((resolve) => set(resolve, n)),
  runJob: () => 1,
  clearJob() {},
  serverSystemInfo: { memoryTier: 4 },
  sendScriptEvent() {},
};
const blocks = new Map(),
  players = [],
  sent = [],
  played = [],
  commands = [];
const key = (id, loc) => [id, Math.floor(loc.x), Math.floor(loc.y), Math.floor(loc.z)].join();
class Dim {
  constructor(id) {
    this.id = id;
    this.heightRange = { min: -64, max: 320 };
  }
  getPlayers() {
    return players.filter((p) => p.dimension === this);
  }
  getBlockFromRay() {}
  getEntitiesFromRay() {
    return [];
  }
  getEntities() {
    return [];
  }
  getBlocks() {
    return { getBlockLocationIterator: () => [] };
  }
  getBlock(location) {
    const k = key(this.id, location);
    if (!blocks.has(k)) {
      const names = {};
      const v = {
        ...location,
        dimension: this,
        isValid: true,
        location,
        typeId: this.id === "minecraft:overworld" && location.y === 70 ? "minecraft:stone" : "minecraft:air",
        get isSolid() {
          return !this.isAir;
        },
        get isAir() {
          return this.typeId === "minecraft:air";
        },
        matches(id) {
          return v.typeId === id;
        },
        setType(name) {
          this.typeId = name;
        },
        setPermutation(perm) {
          this.permutation = perm;
        },
        permutation: {
          getState: (n) => names[n],
          withState(n, r) {
            names[n] = r;
            return this;
          },
        },
      };
      blocks.set(k, v);
    }
    return blocks.get(k);
  }
  spawnParticle() {}
  fillBlocks() {
    return {
      getSpan() {
        return { x: 0, y: 0, z: 0 };
      },
    };
  }
  playSound() {}
  runCommand() {
    return { successCount: 1 };
  }
}
const ds = new Map(
  ["minecraft:overworld", "minecraft:nether", "minecraft:the_end", LIMINAL].map((id) => [id, new Dim(id)]),
);
const dim = ds.get(LIMINAL),
  over = ds.get("minecraft:overworld");
const world = {
  beforeEvents: signals(),
  afterEvents: signals(),
  getAllPlayers: () => players,
  getPlayers: () => players,
  getEntity: (id) => players.find((p) => p.id === id),
  getDimension: (id) => ds.get(id.includes(":") ? id : "minecraft:" + id),
  getDynamicProperty: (k) => props.get(k),
  getDynamicPropertyIds: () => [...props.keys()],
  setDynamicProperty: (k, v) => props.set(k, v),
  gameRules: {},
  sendMessage: (t) => sent.push(t),
  getDifficulty: () => 2,
  getDefaultSpawnLocation: () => ({ x: 120, y: 71, z: 101 }),
  getAbsoluteTime: () => tick,
  getTimeOfDay: () => 10,
  scoreboard: { getObjective() {} },
  structureManager: {
    getWorldStructureIds() {
      return [];
    },
    getPackStructureIds() {
      return [];
    },
    place(name, d, { x, y, z }) {
      assert.equal(d, dim);
      const at = (a, b, c) => d.getBlock({ x: x + a, y: y + b, z: z + c });
      if (name === "xp_backrooms:fall_tunnel") {
        at(1, 52, 1).setType("minecraft:black_concrete");
        at(1, 0, 1).setType("xp_backrooms:damp_carpet");
        played.push(name);
        return;
      }
      const [, kind, index] = name.split("/");
      const level = name.includes("death/") ? 10 : 32;
      const marker = at(0, level, 0);
      marker.setType("xp_backrooms:node_property");
      marker.permutation.withState("xp_backrooms:node.is_lit", false).withState("xp_backrooms:node.type", kind);
      at(15, level, 0).setType("minecraft:repeating_command_block");
      for (const n of [14, 15]) {
        const id = at(15, level, n);
        id.setType("xp_backrooms:node_index_property");
        for (const m of [0, 1])
          id.permutation
            .withState("xp_backrooms:node.index_bit." + m + ".is_empty", false)
            .withState("xp_backrooms:node.index_bit." + m + ".value", String(index || 0)[0]);
      }
      for (let dx = 0; dx < 16; dx++)
        for (let dz = 0; dz < 16; dz++) at(dx, 1, dz).setType("xp_backrooms:damp_carpet");
    },
  },
};
const params = {
  world,
  system,
  TicksPerSecond: 20,
  Direction: { North: "North", South: "South", West: "West", East: "East", Up: "Up", Down: "Down" },
  InputPermissionCategory: { Camera: 1, Movement: 2 },
  EntityComponentTypes: { Health: "minecraft:health" },
  MemoryTier: { SuperHigh: 4 },
  Player: class Player {},
  ItemStack: class ItemStack {
    constructor(typeId, amount) {
      if (rejectBonus && typeId !== "vol_arcade:core_ticket") throw Error("mock missing loot");
      Object.assign(this, { typeId, amount });
    }
    isStackableWith(other) {
      return other.typeId === this.typeId;
    }
    clone() {
      return this;
    }
  },
  BlockPermutation: { resolve: (id, states) => ({ type: { id }, typeId: id, getState: (k) => states[k] }) },
  BlockVolume: class BlockVolume {},
  GameMode: { Survival: "Survival", Creative: "Creative", Spectator: "Spectator" },
  GameRule: {},
  Dimension: Dim,
};
const native = new Proxy(params, {
  get(t, k) {
    return (t[k] ??= new Proxy(class Stub {}, {
      get(target, prop) {
        return target[prop] ?? (prop === "componentId" ? k : String(prop));
      },
    }));
  },
});
const modules = {
  "./printer.js":printer,"./roomOffsets.js":offsets,
  "@minecraft/server": native,
  "@minecraft/server-ui": native,
  "./roomStream.js": room,
  "./expeditionRules.js": rules,
};
const context = vm.createContext({ console: { warn() {}, log() {}, error() {}, debug() {} }, imports: modules });
function load(file, suffix) {
  const code = read(file)
    .replace(
      /import\s*\{([^{}]+)\}\s*from\s*"([^"]+)";?/g,
      (_, names, mod) => "const {" + names.replaceAll(/\s+as\s+/g, ":") + "}=imports[" + JSON.stringify(mod) + "];",
    )
    .replaceAll(/import"[^"]+";/g, "")
    .replaceAll("export function", "function");
  return vm.runInContext("(function(){'use strict';" + code + ";return {" + suffix + "}})()", context, {
    filename: file,
    timeout: 4000,
    displayErrors: false,
  });
}
modules["./apocalypseRuntime.js"] = load(
  "apocalypseRuntime",
  "backroomsPlayers,startBackroomsPopulation,updateBackroomsCounts,hasBackroomsSmilers,startBackroomsBoats,loadedBackroomsBoats",
);
modules["./expeditions.js"] = load(
  "expeditions",
  "startExpeditions,enterLobby,enterDeath,isLiminal,liminalDimension,isTraveling,returnHome,active",
);
const main = load("main", "L,V,brRules,enterPhasedGateway,brFinishChase,Be,Wo,brTouches,brCaptured,brCanCatch,Ye,brPocket,Rr,Pt,Zt,Te");
const blocksRegistered = new Set();
system.beforeEvents.startup.emit({
  blockComponentRegistry: { registerCustomComponent: (id) => blocksRegistered.add(id) },
  itemComponentRegistry: { registerCustomComponent() {} },
  customCommandRegistry: { registerCommand() {}, registerEnum() {} },
});
world.afterEvents.worldLoad.emit({});
function advance(n) {
  for (let i = 0; i < n; i++) {
    tick++;
    for (const [id, t] of [...fns])
      if (t.next <= tick && fns.has(id)) {
        t.delay ? (t.next = tick + t.delay) : fns.delete(id);
        t.fn();
      }
  }
}
props.set("apoc_backrooms:layout_seed", 73);
advance(12);
assert.equal(main.L.dimension, dim);
assert.equal(main.V.dimension, dim);
console.log("Backrooms pack start ok", blocksRegistered.size);
assert(blocksRegistered.has("xp_backrooms:entry_gateway.player_teleportation"));
const tags = new Set(),
  data = new Map(),
  bag = [];
const inventory = { size: 36, getItem: (i) => bag[i], setItem: (i, v) => (bag[i] = v), addItem(item) { if (bag.length >= this.size) return item; bag.push(item); } };
const p = Object.assign(new native.Player(), {
  typeId: "minecraft:player",
  name: "Runner",
  id: "44",
  isValid: true,
  location: { x: 102.5, y: 71, z: 120.5 },
  dimension: over,
  getGameMode: () => "Survival",
  getVelocity: () => ({ x: 0, y: 0, z: 0 }),
  getRotation: () => ({ x: 0, y: 0 }),
  getHeadLocation() {
    return this.location;
  },
  getBlockFromViewDirection() {},
  getEntitiesFromViewDirection: () => [],
  getViewDirection: () => ({ x: 0, y: 0, z: 1 }),
  getTags: () => [...tags],
  addTag: (t) => tags.add(t),
  removeTag: (t) => tags.delete(t),
  hasTag: (t) => tags.has(t),
  getDynamicProperty: (k) => data.get(k),
  setDynamicProperty: (k, v) => data.set(k, v),
  getSpawnPoint: () => null,
  getComponent: (k) => ({
    currentValue: 20,
    effectiveMax: 20,
    getEquipment: () => undefined,
    container: inventory,
    setCurrentValue() {},
  }),
  sendMessage: (t) => sent.push(t),
  runCommand: (t) => {
    commands.push(t);
    return { successCount: 0 };
  },
  playSound: (t) => played.push(t),
  playMusic() {},
  stopMusic() {},
  getEffects: () => [],
  getEffect() {},
  removeEffect() {},
  addEffect() {},
  camera: { clear() {}, fade() {} },
  inputPermissions: { setPermissionCategory() {} },
  onScreenDisplay: { resetHudElementsVisibility() {}, setActionBar: (t) => sent.push(t) },
  clearVelocity() {},
  teleport(pos, opts = {}) {
    this.location = { x: pos.x, y: pos.y, z: pos.z };
    if (opts.dimension) this.dimension = opts.dimension;
  },
});
const send = (id) =>
  system.afterEvents.scriptEventReceive.emit({ id: "apoc_backrooms:" + id, sourceEntity: p, message: "" });
send("enter");
assert.equal(p.dimension, over);
assert(sent.some((m) => String(m).includes("尚未解锁")));
players.push(p);
const block = over.getBlock({ x: 102, y: 70, z: 120 });
block.setType("xp_backrooms:stone_phased");
assert(main.brTouches(p, block.location));
await main.enterPhasedGateway(p, block);
assert.equal(p.dimension, dim);
assert(!tags.has("apoc_backrooms:unlocked"));
advance(130);
assert(main.L.isInLobby(p));
assert(tags.has("apoc_backrooms:unlocked"));
assert(played.includes("xp_backrooms:intro.wind"));
assert(played.includes("xp_backrooms:intro.land"));
assert(played.includes("xp_backrooms:fall_tunnel"));
assert.equal(bag[0]?.typeId, "xp_backrooms:spectral_visor");
assert(tags.has("apoc_backrooms:in_backrooms"));
assert([...tags].some((t) => t.startsWith("br_mind:")));
send("extract");
advance(40);
p.location.x += 4;
advance(10);
assert.equal(p.dimension, dim);
send("extract");
advance(201);
assert.equal(p.dimension, over);
advance(4);
assert(!tags.has("apoc_backrooms:in_backrooms"));
assert(tags.has("apoc_backrooms:unlocked"));
send("enter");
advance(140);
assert(main.L.isInLobby(p));
assert.equal(bag.length, 1);
console.log(
  "Real gate, first unlock, duplicate gift guard, animation, interrupted extraction, 10s beacon and unlocked menu passed.",
);

main.L.leave(p, false);
main.V.join(p, true, { location: p.location, dimension: p.dimension });
advance(18);
assert(main.V.isInDeathLevel(p, true), "chase must start after streaming spawn");
const destination = main.Wo.get(p.id).find((n) => n.buildType === "death_exit");
assert(destination);
assert.equal(main.brFinishChase(p, p.location), false, "reaching the spawn door is not an escape");
assert.equal(bag.length, 1);
p.teleport({ x: destination.x + 7.5, y: FLOOR + 2, z: destination.z + 8.5 });
advance(24);
assert(main.brFinishChase(p, p.location));
assert(!main.brFinishChase(p, p.location));
advance(8);
assert.equal(p.dimension, over);
assert.equal(bag[1]?.typeId, "vol_arcade:core_ticket");
assert(bag[1].amount >= 15 && bag[1].amount <= 25);
assert(!main.Be.has(p.id) && !main.Wo.has(p.id));
console.log("Real chase grid, spawn guard, exit-only game tickets and chase cleanup passed.");

send("enter");
advance(130);
const lock = dim.getBlock(p.location);
lock.typeId = "xp_backrooms:metal_locker";
const listeners = world.afterEvents.playerInteractWithBlock.listeners;
const useLocker = listeners.find((fn) => fn.toString().includes("trySearchLocker"));
assert(useLocker);
const before = bag.length;
rejectBonus = true;
useLocker({ player: p, block: lock });
assert.equal(bag.length, before + 1);
assert.equal(bag.at(-1).typeId, "vol_arcade:core_ticket");
useLocker({ player: p, block: lock });
assert.equal(bag.length, before + 1);
rejectBonus = false;
console.log("Missing optional loot cannot cancel game tickets or duplicate payouts.");

main.L.leave(p, false);
main.V.join(p, true, {location:p.location,dimension:p.dimension});
advance(18);
const originalComponent=p.getComponent;
const slots=new Map([0,8,9,12,35,36].map(i=>[i,{typeId:"slot"+i}]));
const emitted=[];
p.getComponent=(name)=>name==="minecraft:inventory"?{container:{
  size:37,getItem:i=>slots.get(i),setItem:(i,item)=>item?slots.set(i,item):slots.delete(i),
}}:originalComponent.call(p,name);
dim.spawnItem=(item,pos)=>{
  if(item.typeId==="slot12")throw Error("spawn failed");
  emitted.push(item.typeId);
};
for (const mode of ["Spectator","Creative"]){
  p.getGameMode=()=>mode;
  assert(!main.brCanCatch(p));
  assert(!main.brCaptured(p));
  assert.equal(slots.size,6);
}
p.getGameMode=()=>"Adventure";
assert(main.brCanCatch(p));
assert(main.brCaptured(p));
assert(!main.brCaptured(p));
assert.deepEqual(emitted,["slot9","slot35"]);
assert.deepEqual([...slots.keys()].sort((a,b)=>a-b),[0,8,12,36]);
advance(20);
assert.equal(p.dimension,over);
console.log("Capture mode guards, insurance boundaries, rollback and safe return passed.");

for(let x=26080;x<26400;x+=160) {
  let dark=0;
  for(let i=0;i<100;i++){
    const pos={x:x+(i%10)*16,z:28800+Math.floor(i/10)*16};
    if(main.brPocket(pos)){assert(main.Rr(pos));dark++;}
  }
  assert.equal(dark,16);
}
assert.equal(main.Zt.spawnIntervalStandard.min,2000);
assert.equal(main.Zt.spawnIntervalStandard.max,3600);
const getNode=main.L.getNodeAt;
main.L.getNodeAt=pos=>({is_lit:!main.brPocket(pos)});
let core=0,edge=0;
for(let i=0;i<100;i++){
  const info=main.L.getDarknessInfo({x:26080+(i%10)*16,y:34,z:28800+Math.floor(i/10)*16});
  if(info.isDark){if(info.isDarknessEdge)edge++;else core++;}
}
assert.equal(core,12);
assert.equal(edge,4);
main.L.getNodeAt=getNode;

// No nearby target: no view ray. Reuse the candidates and respect the first wall.
let rays=0,wall;
const eye={
  dimension:{getEntities:()=>assert.fail("duplicate query")},
  getHeadLocation:()=>({x:0,y:35,z:0}),
  getViewDirection:()=>({x:0,y:0,z:1}),
  getBlockFromViewDirection:()=>{rays++;return wall},
  getDynamicProperty:()=>false,id:"view-test",
};
const nearby=[{isValid:true,location:{x:0,y:34,z:7}}];
assert.equal(main.Te.getSmilerWithinView(eye,30,[]),undefined);
assert.equal(rays,0);
assert.equal(main.Te.getSmilerWithinView(eye,30,nearby),nearby[0]);
wall={block:{location:{x:0,y:35,z:3}},faceLocation:{x:0,y:0,z:0}};
assert.equal(main.Te.getSmilerWithinView(eye,30,nearby),undefined);
main.Te.handleTakedownSequenceEffects(eye);
console.log("Shared smiler candidates, wall occlusion, and idle query guards passed.");
