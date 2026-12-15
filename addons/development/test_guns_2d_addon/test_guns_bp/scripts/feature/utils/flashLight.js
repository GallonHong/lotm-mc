import {system} from '@minecraft/server';
const flashLight = 'test_gun:shield_flash_light';
system.beforeEvents.startup.subscribe(({blockComponentRegistry}) => {
 blockComponentRegistry.registerCustomComponent('test_gun:expire_flash', {
  onTick({block}) {
   if (block.typeId === flashLight) block.setType('minecraft:air');
  }
 });
});

export function placeFlashLight(dim,pos,source='shield') {
 // The liminal room stream owns its blocks. Never touch its light map.
 if (dim.id === 'apoc_backrooms:liminal') {
  dim.spawnParticle(source==='flame' ? 'xp_backrooms:heat_flash' : 'xp_backrooms:shield_flash',pos);
  return;
 }
 const block=dim.getBlock(pos);
 if (block?.isAir) block.setType(flashLight);
}
