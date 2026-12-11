import {system} from '@minecraft/server';
const flashLight = 'test_gun:shield_flash_light';
system.beforeEvents.startup.subscribe(({blockComponentRegistry}) => {
 blockComponentRegistry.registerCustomComponent('test_gun:expire_flash', {
  onTick({block}) {
   if (block.typeId === flashLight) block.setType('minecraft:air');
  }
 });
});

export function placeFlashLight(dim,pos) {
 // Match the lobby and death-level bounds in the Backrooms pack before editing a block.
 if (dim.id === 'minecraft:overworld') {
  const x = Math.floor(pos.x), z = Math.floor(pos.z);
  const lobby = x > 25000 && x < 32500 && z > 25000 && z < 32500;
  const deathLevel = x >= -131072 && x < -24961 && z > -131072 && z < -24961;
  if (lobby || deathLevel) return;
 }
 const block=dim.getBlock(pos);
 if (block?.isAir) block.setType(flashLight);
}
