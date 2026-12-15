import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../daily_events_bp/scripts/" + path, import.meta.url), "utf8");
import {regionalItem} from "../daily_events_bp/scripts/regionalSupply.js";
const { manager, registry } = Function("regionalItem",
 read("rewards/rewards.js").replace(/^export /gm, "") +
 read("rewards/RewardManager.js").replace(/^import .*$/gm, "").replace(/^export /gm, "") +
 "\nreturn {manager: RewardManager, registry: REWARD_REGISTRY}"
)(regionalItem);
const amounts = {
 "outpost_defense": [
  2000,
  1200
 ],
 "abandoned_clinic": [
  3000,
  1800
 ],
 "convoy_escort": [
  3500,
  2200
 ],
 "storm_rescue": [
  5000,
  3000
 ],
 "fogbound_hospital": [
  6500,
  4000
 ],
 "redhorn_industrial": [
  7500,
  4800
 ],
 "drowned_pumpstation": [
  8500,
  5500
 ],
 "siren_blackout": [
  11000,
  7500
 ],
 "mutation_gauntlet": [
  15000,
  10000
 ]
};
let paid;
manager.reserve = () => true;
manager.addCoins = (_, amount) => { paid = amount; };
manager.giveOrQueue = manager.log = () => {};
const player = { sendMessage() {} };
for (const [id,[first,repeat]] of Object.entries(amounts)) {
 for (const multiplier of [1,0.75,0.5]) {
  for (const initial of [true,false]) {
   paid = undefined;
   assert(manager.grantDungeon(player,"dungeon_"+id,"test","normal",initial,multiplier));
   assert.equal(paid, initial ? first : Math.max(1200,Math.floor(repeat*multiplier)), id);
  }
 }
}
manager.grantDungeon(player,"dungeon_mutation_gauntlet","test","nightmare",false,2);
assert.equal(paid,15000);
assert.equal(registry.dungeon_newcomer_valley.coins,2000);
console.log("9 dungeons, 54 payouts, upper bound and tutorial OK");
