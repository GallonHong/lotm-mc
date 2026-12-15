import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makePrinter, printResult } from "../backrooms_bp/scripts/printer.js";
import { roomOffsets } from "../backrooms_bp/scripts/roomOffsets.js";
const raw = readFileSync(new URL("../backrooms_bp/scripts/main.js", import.meta.url), "utf8");
assert(!raw.includes("tickPrinterEntities") && !raw.includes("getPrinterEntityAt"));
assert.equal(Object.keys(roomOffsets).length, 487);
assert.equal(
  Object.entries(roomOffsets).filter(([name, v]) => name.startsWith("locker/") && v.lockers.length).length,
  64,
);
const flags = {},
  records = new Map(),
  output = [],
  messages = [];
let now = 100,
  active = false,
  item,
  sanity = 100,
  noise = 0,
  writeOK = true,
  failOutput = false;
class Stack {
  constructor(typeId, amount) {
    Object.assign(this, { typeId, amount, maxAmount: typeId === "xp_backrooms:bottle_of_pain" ? 1 : 64 });
  }
  clone() {
    return new Stack(this.typeId, this.amount);
  }
  getLore() {
    return [];
  }
  getDynamicPropertyIds() {
    return [];
  }
}
const world = {
  getDynamicProperty: (k) => records.get(k),
  setDynamicProperty: (k, v) => records.set(k, v),
  getEntity: () => player,
};
const block = {
  location: { x: 200, y: 34, z: 50 },
  isValid: true,
  dimension: {
    id: "apoc_backrooms:liminal",
    spawnItem(stack) {
      if (failOutput) throw Error("unloaded");
      output.push(stack);
    },
  },
  permutation: { getState: () => active, withState: (_, v) => v },
  setPermutation: (v) => (active = v),
};
const player = {
  id: "p",
  isValid: true,
  dimension: block.dimension,
  getGameMode: () => (flags.creative ? "Creative" : "Survival"),
  sendMessage: (m) => messages.push(m),
  getComponent: () => ({
    getEquipment: () => item,
    setEquipment(k, x) {
      if (writeOK) item = x;
      return writeOK;
    },
  }),
};
const rules = {
  canPrint: () => sanity >= 20,
  print(p, c) {
    sanity -= c;
    noise += 40;
  },
};
const machine = () =>
  makePrinter(
    world,
    Stack,
    rules,
    () => now,
    () => 0,
  );
const start = () => machine().start({ player, block }),
  finish = () => machine().tick({ block });
for (const id of [
  "test_gun:dbss",
  "test_gun:baizhan",
  "test_gun:blueprint_dbss",
  "minecraft:shulker_box",
  "xp_backrooms:almond_water",
  "vol_arcade:core_ticket",
  "new:unknown",
]) {
  const copy = (item = new Stack(id, 1));
  start();
  assert.equal(item, copy);
  assert(!active);
}
assert(messages[0].includes("拒绝被复制"));
item = new Stack("minecraft:bread", 4);
item.nameTag = "custom";
start();
assert(!active);
item = new Stack("test_gun:ammo_rifle", 9);
start();
assert(!active);
item = new Stack("minecraft:bread", 4);
flags.creative = true;
start();
flags.creative = false;
assert(!active);
sanity = 19;
start();
assert(!active);
sanity = 100;
block.dimension.id = "minecraft:overworld";
start();
assert(!active);
block.dimension.id = "apoc_backrooms:liminal";
writeOK = false;
start();
assert(!active);
assert.equal(item.amount, 4);
writeOK = true;
for (let i = 0; i < 3; i++) {
  block.location.x += 1;
  player.id = "player"+i;
  now += 10;
  start();
  start();
  assert(active);
  assert.equal(item.amount, 3 - i);
  finish();
  assert.equal(output.length, i);
  now += 5000;
  failOutput = true;
  finish();
  assert(active);
  failOutput = false;
  finish();
  finish();
  assert.equal(output.length, i + 1);
  assert.equal(output.at(-1).amount, 2);
}
assert.equal(noise, 120);
assert.equal(sanity, 91);
block.location.z += 99;
player.id="anotherPlayer";
start();
assert(!active);
assert.equal(item.amount, 1);
now = 1800110;
start();
assert(active);
assert.equal(item, undefined);
const counts = {};
for (let i = 0; i < 100; i++) {
  const res = printResult("minecraft:bread", () => (i + 0.5) / 100);
  counts[res.type] = (counts[res.type] || 0) + 1;
}
assert.deepEqual(Object.values(counts), [70, 10, 10, 7, 3]);
assert.throws(() => printResult("test_gun:dbss"));
console.log(
  "Printer restrictions, rollback, restart, duplicate callbacks, sliding cooldown and all 100 probability bins passed.",
);
