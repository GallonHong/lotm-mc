// Cap only the final bundle, after zone and city grants. Do not reroll keys,
// blueprint chances or currency. Named rare bonuses take priority over filler.
const caps = {
 loot_crate_scavenger:[1,2], loot_crate_common:[1,2], loot_crate_rare:[2,2],
 loot_crate_epic:[2,3], loot_crate_legendary:[3,3], loot_crate_mythic:[2,2],
 entity_loot_crate_common:[1,2], entity_loot_crate_advanced:[1,2], entity_loot_crate_insured:[2,2]
};
const high = new Set(["nano","superalloy","quantum","biofiber","dark_crystal","titan_core","mutation"]
 .map(name=>"test_gun:part_"+name));
const special = id => id==="daily:mythic_supply_key" || id.includes("blueprint") || id==="test_gun:ump45" ||
 id==="test_gun:mp5k_relay" || id.startsWith("apoc_island:diving_");
export function trimCrate(bundle, city=false, rng=Math.random) {
 const range=caps[bundle?.id];
 if(!range)return bundle;
 const cap=range[0]===range[1]?range[0]:rng()<(bundle.id==="entity_loot_crate_common" ? .75 : .5)?range[0]:range[1];
 const protectedItems=[], materials=[], other=[];
 const priority=[];
 for(const row of bundle.items){
  if(special(row.id)){protectedItems.push(row);continue;}
  row.amount=Math.max(1,Math.floor(row.amount*.6));
  if(high.has(row.id))priority.push(row);
  else if(row.id.startsWith("test_gun:part_"))materials.push(row);
  else other.push(row);
 }
 // Gold/red take the first ordinary slots. Preserve the city's guaranteed
 // grade and give food, ammo and basic resources a chance even at a one-slot cap.
 const kept=priority.slice(0,cap);
 function take(pool){
  const n=Math.floor(rng()*pool.length);
  kept.push(pool[n]);
  pool[n]=pool[pool.length-1];
  pool.pop();
 }
 if(materials.length && kept.length<cap && (city || (!kept.length && cap>1)))take(materials);
 while(kept.length<cap && materials.length+other.length){
  const group=rng()*(materials.length+other.length)<materials.length?materials:other;
  take(group);
 }
 bundle.items=kept.concat(protectedItems);
 return bundle;
}
