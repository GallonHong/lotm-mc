import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Config} from '../sapi_server_bp/scripts/config.js';
const source=readFileSync(new URL('../sapi_server_bp/scripts/main.js',import.meta.url),'utf8');
const ensure=Function('Config',source.slice(source.indexOf('function ensureDefaultAdmin'),source.indexOf('function initServerSystem'))+';return ensureDefaultAdmin')(Config);
const player=name=>({name,nameTag:'Meritedhyh',tags:new Set(),writes:0,
 hasTag(tag){return this.tags.has(tag)},addTag(tag){this.writes++;this.tags.add(tag)}});
for(const name of ['Meritedhyh','Meritedhyh2','meritedhyh','guest']){
 const p=player(name);ensure(p);ensure(p);
 assert.equal(p.tags.has('admin'),name==='Meritedhyh');
 assert.equal(p.writes,Number(name==='Meritedhyh'));
}
const other=player('existing');other.tags.add('admin');ensure(other);
assert(other.tags.has('admin'));
assert.match(source,/for \(const player of onlinePlayers\(\)\) \{\s*ensureDefaultAdmin\(player\)/);
assert.match(source,/playerSpawn\.subscribe[^}]*\}[^}]*if \(initialSpawn\) ensureDefaultAdmin\(player\)/);
console.log('Default admin name, reload, join and existing privileges passed');
