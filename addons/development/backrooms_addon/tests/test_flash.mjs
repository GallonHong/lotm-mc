import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
const feature="../../test_guns_2d_addon/test_guns_bp/scripts/feature/";
const code=read(feature+"utils/flashLight.js").replace(/^import .*$/m,"").replace("export function","function");
let expire;
const flash=Function("system",code+";return placeFlashLight")({
  beforeEvents:{startup:{subscribe:fn=>fn({blockComponentRegistry:{registerCustomComponent:(_,event)=>expire=event.onTick}})}}
});
const seen=[],pos={x:0,y:35,z:2};
const room={id:"apoc_backrooms:liminal",getBlock:()=>assert.fail("room block accessed"),
  spawnParticle:(name,v)=>{assert.equal(v,pos);seen.push(name)}};
flash(room,pos);
flash(room,pos,"flame");
assert.deepEqual(seen,["xp_backrooms:shield_flash","xp_backrooms:heat_flash"]);
for(const name of seen){
  const fx=JSON.parse(read("../backrooms_rp/particles/apoc_"+name.split(":")[1]+".particle.json")).particle_effect;
  assert.equal(fx.description.identifier,name);
  assert.equal(fx.description.basic_render_parameters.material,"particles_add");
  assert(fx.components["minecraft:emitter_lifetime_once"]);
  assert.equal(fx.components["minecraft:emitter_rate_instant"].num_particles,1);
}
const block={isAir:true,setType(id){this.typeId=id}};
const over={id:"minecraft:overworld",getBlock:()=>block};
flash(over,pos);
assert.equal(block.typeId,"test_gun:shield_flash_light");
expire({block});
assert.equal(block.typeId,"minecraft:air");
block.typeId="minecraft:stone";
block.isAir=false;
flash(over,pos,"flame");
expire({block});
assert.equal(block.typeId,"minecraft:stone");
console.log("Room flashes never access blocks. Overworld placement and expiration passed.");
