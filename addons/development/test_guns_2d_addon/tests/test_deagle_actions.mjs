import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const js=f=>read('test_guns_bp/scripts/feature/'+f+'.js').replace(/^import .*$/gm,'').replaceAll('export ','');
const system={currentTick:5};
const visuals=Function('GUNS','system',js('gunVisuals')+';return GunVisuals')(GUNS,system);
const gun=GUNS.find(g=>g.id==='test_gun:deagle');
const props={},sounds=[],stop=[];
const player={id:'test',selectedSlotIndex:0,setProperty:(k,v)=>props[k]=v,playSound:k=>sounds.push(k),runCommand:k=>stop.push(k)};
const rp=f=>JSON.parse(read('test_guns_rp/'+f+'.json'));
const desc=rp('entity/player.entity')['minecraft:client_entity'].description;
const clips=rp('animations/hx_webley.animation').animations;
const defs=rp('sounds/sound_definitions').sound_definitions;
for(const ammo of [0,5]){
 const reload=Function('GunVisuals','getCurrentAmmo', 'const pvpCanOperate=()=>true,valleyLoanSlot=()=>false,countAmmoInInventory=()=>7,EpicGunPassives={clearPlayer(){}},pvpMatch=()=>0,isPvpParticipant=()=>false,hasValleyReserve=()=>false;'+js('reload')+';return ReloadManager')(visuals,()=>ammo);
 for(const inspect of [true,false]){
  const key=inspect?(ammo?'inspect':'inspect_empty'):(ammo?'reload_tactical':'reload_empty');
  if(inspect)visuals.inspect(player,gun,ammo);else assert(reload.startReload(player,gun));
  const packet=props['test_gun:visual_action'];
  assert.equal(packet%64,10);
  assert.equal((packet>>6)&7,inspect?5:2);
  assert.equal(props['test_gun:scroll_empty'],!ammo);
  const action=clips[desc.animations['hx10_'+key]];
  assert(action && Object.keys(action.sound_effects).length);
  for(const cue of Object.values(action.sound_effects)) assert(defs[desc.sound_effects[cue.effect]]);
  assert.equal((packet>>9)&255,inspect?50:ammo?84:170);
  if(inspect)visuals.fire(player,gun);else reload.cancelReload(player);
  assert.equal((props['test_gun:visual_action']>>6)&7,inspect?1:0);
 }
}
console.log('Deagle: 4 action packets, audio, cancellation, geometry passed.');
