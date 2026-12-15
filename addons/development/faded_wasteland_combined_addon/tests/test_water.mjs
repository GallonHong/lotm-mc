import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const root = new URL("../faded_wasteland_combined_rp/", import.meta.url);
const json = name => JSON.parse(readFileSync(new URL(name, root), "utf8"));
const files = dir => readdirSync(new URL(dir, root)).filter(name => name.endsWith(".json"));
const ids = new Set();
for (const file of files("water/")) {
  const settings = json("water/" + file)["minecraft:water_settings"];
  const id = settings.description.identifier;
  assert.ok(id && !ids.has(id), file + ": missing or duplicate water identifier");
  ids.add(id);
  assert.ok(existsSync(new URL(settings.caustics.texture, root)), file + ": caustics texture missing");
}
const usage = new Map();
for (const file of files("biomes/")) {
  const components = json("biomes/" + file)["minecraft:client_biome"].components;
  const id = components["minecraft:water_identifier"]?.water_identifier;
  if (!id) continue;
  assert.ok(ids.has(id), file + ": unknown water identifier " + id);
  usage.set(id, (usage.get(id) || 0) + 1);
}
assert.deepEqual(new Set(usage.keys()), ids);
assert.equal(usage.get("faded_wasteland:water"), 30);
assert.equal(usage.get("faded_wasteland:ocean_water"), 9);
assert.equal(usage.get("faded_wasteland:river_water"), 1);
const waves = key => json("water/" + key + ".json")["minecraft:water_settings"].waves;
for(const id of ids){
 const w=waves(id.split(":")[1]);
 assert.ok(w.enabled && w.octaves>0 && w.octaves<=12 && w.sampleWidth>=0.01 && w.sampleWidth<=1);
}
assert(waves("ocean_water").depth>waves("water").depth && waves("water").depth>waves("river_water").depth);
assert(waves("river_water").depth>waves("swamp_water").depth);

console.log("Combined pack water references verified", Object.fromEntries(usage));
