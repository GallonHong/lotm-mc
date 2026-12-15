import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const bp = new URL('../test_guns_bp/', import.meta.url);
const read = name => readFileSync(new URL(name, bp), 'utf8');
const json = name => JSON.parse(read(name));
const file = 'recipe_dbss.json';
const recipe = json('recipes/' + file)['minecraft:recipe_shapeless'];
assert.equal(recipe.description.identifier, 'test_gun:recipe_dbss');
assert.deepEqual(recipe.tags, ['crafting_table']);
assert.deepEqual(recipe.result, {item: 'test_gun:dbss', count: 1});
const grid = recipe.ingredients.map(i=>i.item);
assert.deepEqual(grid, ['test_gun:blueprint_dbss','test_gun:part_mech_chip','test_gun:part_plasma_core',
 'test_gun:part_superalloy','test_gun:part_biofiber','test_gun:part_dark_crystal','test_gun:part_mutation']);
for (const id of new Set([...grid, recipe.result.item])) {
 if (!id.startsWith('test_gun:')) continue;
 const item = json('items/' + id.split(':')[1] + '.json')['minecraft:item'];
 assert.equal(item.description.identifier, id);
}
// A competing shaped, mirrored or shapeless recipe would have to use the same print.
for (const other of readdirSync(new URL('recipes/', bp))) {
 if (other === file || !other.endsWith('.json')) continue;
 assert.doesNotMatch(read('recipes/' + other), /"test_gun:(?:blueprint_dbss|recipe_dbss|dbss)"/, other);
}
console.log('DBSS mythic crafting grid, custom items, exclusive blueprint and unique recipe passed.');
