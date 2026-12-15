import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const data=f=>JSON.parse(file(f));
const bp='test_guns_bp/',rp='test_guns_rp/';
const src=file(bp+'scripts/feature/baizhanEngine.js'),system={currentTick:0};
const part=(start,end)=>src.slice(src.indexOf(' static '+start+'('),src.indexOf(' static '+end+'('));
const engine=new Function('system','BaizhanWear','RecoilManager','GunVisuals',`return class {
 static players=new Map(); static pending=new Map(); static burns=new Map();
 static mountVisible(){} static removeSession(){} static rotateSession(){}
 ${part('releaseBrace','same')}
 ${part('retrieve','aim')}
}`)(system,{settle(){}},{clearPlayer(){}},{reset(){}});
const pl=data(bp+'entities/player.json')['minecraft:entity'];
const active=new Set(),player={id:'p',triggerEvent(id){
 const evt=pl.events[id];
 for(const k of evt.add?.component_groups??[])active.add(k);
 for(const k of evt.remove?.component_groups??[])active.delete(k);
}};
for(const mode of ['retrieve','clear']){
 const s={player,mount:{readyAt:20}};engine.players.set(player.id,s);
 system.currentTick=19;engine.updateBrace(s);assert.equal(active.size,0);
 system.currentTick=20;engine.updateBrace(s);
 assert.equal(pl.component_groups[[...active][0]]['minecraft:knockback_resistance'].value,1);
 engine[mode](mode==='clear'?player:s);assert.equal(active.size,0);
}
player.triggerEvent('test_gun:baizhan_brace');engine.releaseBrace(player);assert.equal(active.size,0);
for(const camera of [true,false]){
 const desc=camera?data(rp+'entity/player.entity.json')['minecraft:client_entity'].description:data(rp+'attachables/ak47_commander.json')['minecraft:attachable'].description;
 const rc=data(rp+'render_controllers/'+(camera?'tg3d_camera_legendary':'tg3d_trio')+'.render_controllers.json').render_controllers['controller.render.tg3d.'+(camera?'camera':'trio')+'.ak47_commander'];
 const textures=rc.arrays.textures['Array.star_finishes'];assert.equal(textures.length,19);
 for(const t of textures)assert(readFileSync(new URL('../'+rp+desc.textures[t.split('.')[1]]+'.png',import.meta.url)).length>100);
 const model=f=>data(rp+'models/entity/tg3d_trio/'+(camera?'camera_':'')+f+'.geo.json')['minecraft:geometry'][0];
 const a=model('ak47_commander'),b=model('inspect_shell');
 assert.equal(b.description.identifier,desc.geometry.star_sweep);
 assert.deepEqual(a.bones.map(x=>x.name),b.bones.map(x=>x.name));
 for(const bone of b.bones)if(bone.poly_mesh)for(const poly of bone.poly_mesh.polys)for(const p of poly)assert(bone.poly_mesh.uvs[p[2]]);
}
console.log('Brace activation, retrieval, clear, reset and both 18-stage inspection resources passed.');
