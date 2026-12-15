import {parts} from "../regionalSupply.js";

// Each entry is a material slot. Keep non-material rolls (including key-gated blueprints).
const citySlots={
 scavenger:[ [1,2,.12] ],
 common:[ [1,2,.20] ],
 rare:[ [2,3,.15] ],
 epic:[ [3] ],
 legendary:[ [3],[4] ],
 mythic:[ [4,5,.15] ]
};
const salvage=["tape","nylon","electronics","sewing_kit"];
export function citySupply(bundle,tier,rng=Math.random){
 const slots=citySlots[tier];
 if(!slots)return bundle;
 bundle.coins=Math.floor(bundle.coins*.5);
 bundle.items=bundle.items.filter(row=>!row.id.startsWith("test_gun:part_"));
 for(const [base,higher,chance] of slots){
  const grade=chance && rng()<chance ? higher : base;
  const pool=tier==="scavenger" && grade===1 ? salvage : parts[grade];
  const id="test_gun:part_"+pool[Math.floor(rng()*pool.length)];
  const row=bundle.items.find(i=>i.id===id);
  if(row)row.amount++;
  else bundle.items.push({id,amount:1});
 }
 return bundle;
}
