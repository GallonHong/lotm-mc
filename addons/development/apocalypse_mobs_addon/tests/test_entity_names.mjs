import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const texts = join(root, "apocalypse_mobs_rp", "texts");
const read = file => readFileSync(file, "utf8").replace(/^\uFEFF/, "");
const json = file => JSON.parse(read(file));
const expected = new Set();
for (const [folder, type] of [
  ["apocalypse_mobs_bp/entities", "minecraft:entity"],
  ["apocalypse_mobs_rp/entity", "minecraft:client_entity"],
]) {
  const dir = join(root, folder);
  for (const file of readdirSync(dir, {recursive:true}).filter(f => f.endsWith(".json"))) {
    const {identifier, is_spawnable} = json(join(dir, file))[type].description;
    expected.add(`entity.${identifier}.name`);
    if (is_spawnable) expected.add(`item.spawn_egg.entity.${identifier}.name`);
  }
}
const swarm = "entity.apoc:infected_city_swarm.name";
assert.ok(expected.has(swarm));
const locales = json(join(texts, "languages.json"));
assert.ok(locales.includes("zh_CN") && locales.includes("en_US"));
for (const locale of locales) {
  const entries = new Map();
  for (const line of read(join(texts, locale + ".lang")).split(/\r?\n/)) {
    const split = line.indexOf("=");
    if (split < 1) continue;
    entries.set(line.slice(0, split), line.slice(split+1).split("##")[0].trim());
  }
  for (const key of expected) {
    const name = entries.get(key);
    assert.ok(name && !name.includes(key) && !name.includes("\uFFFD"), `${locale} missing usable ${key}`);
  }
  if (locale === "zh_CN") assert.equal(entries.get(swarm), "城市感染者");
  if (locale === "en_US") assert.equal(entries.get(swarm), "City Infected");
}
console.log(`Verified ${expected.size} entity and spawn egg names in ${locales.join(", ")}`);
