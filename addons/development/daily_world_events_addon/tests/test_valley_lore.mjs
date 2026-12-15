import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../daily_events_bp/' + path, import.meta.url), 'utf8');
const scenes = JSON.parse(read('dialogue/lore_dialogues.json'))['minecraft:npc_dialogue'].scenes;
const table = new Map(scenes.map(s => [s.scene_tag, s]));
assert.equal(table.size, scenes.length, 'duplicate scene tag');
const edges = new Map();
for (const { scene_tag: tag, npc_name: name, text, buttons } of scenes) {
 assert(text.trim() && name.trim(), tag);
 assert(buttons.length > 0 && buttons.length <= 6, tag);
 assert.equal(new Set(buttons.map(b => b.name)).size, buttons.length, tag);
 const targets = buttons.map(button => {
  assert(button.name.trim(), tag);
  assert.equal(button.commands.length, 1, tag);
  if(button.name==="主线与区域委托"){
   assert(/^lore_(forest|swamp)_main$/.test(tag));
   assert.equal(button.commands[0],"/execute as @initiator run scriptevent hope:board "+tag.split("_")[1]);
   return null;
  }
  const match = /^\/dialogue open @s @initiator (lore_\w+)$/.exec(button.commands[0]);
  assert(match, tag);
  assert.equal(table.get(match[1])?.npc_name, name, tag + ' -> ' + match[1]);
  return match[1];
 });
 edges.set(tag, targets.filter(Boolean));
}

function reachable(root) {
 const seen = new Set([root]);
 for (const tag of seen) for (const next of edges.get(tag)) seen.add(next);
 return seen;
}
const main = read('scripts/main.js');
const reachableTags = new Set();
const legacy = {
 '101': ['city', 'backrooms', 'backrooms_detail', 'vending', 'arcade'],
 forest: ['lore', 'land', 'seasons'],
 swamp: ['lore', 'combat', 'survival']
};
for (const [npc, topics] of Object.entries(legacy)) {
 const root = 'lore_' + npc + '_main';
 const entity = JSON.parse(read('entities/lore_npc_' + npc + '.json'))['minecraft:entity'];
 assert(entity.components['minecraft:npc'], npc);
 assert(main.includes(entity.description.identifier) && main.includes(root), root);
 const visible = reachable(root);
 for (const topic of topics) assert(visible.has('lore_' + npc + '_' + topic), topic);
 for (const tag of visible) {
  assert(reachable(tag).has(root), tag + ' cannot return');
  reachableTags.add(tag);
 }
}
assert.equal(reachableTags.size, table.size, 'unreachable scene');
assert.match(table.get('lore_101_backrooms').text, /市政府三楼.*半夜闹鬼/s);
assert.match(table.get('lore_101_valley').text, /陆远.*墨镜.*白胶布/s);
for (const tag of ['lore_101_ferry', 'lore_swamp_ticket']) assert.match(table.get(tag).text, /陈默/);
assert.doesNotMatch(JSON.stringify(scenes), /警笛头|Siren Head|最后一位旅客|失声城区/i);
console.log('Native lore passed:', table.size, 'scenes,', [...edges.values()].flat().length, 'buttons, 3 NPCs.');
