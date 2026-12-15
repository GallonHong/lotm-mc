import { DUNGEON_EPIC_BLUEPRINTS } from "./rewards.js";
const blue=["part_military_fcu","part_ceramic_plate","part_kevlar_sheet","part_heavy_barrel","part_circuit","part_coating"];
const purple=["part_mech_chip","part_tech_data","part_ion_thruster","part_exo_core","part_plasma_core"];
const gold=["part_nano","part_superalloy","part_quantum","part_biofiber"];
export function convoyReward(level,random=Math.random){
 const tier=level>=5?2:level===4?1:0;
 const int=n=>Math.floor(random()*n);
 const pick=pool=>pool[int(pool.length)];
 const coins=[300,500,800][tier]+int([201,301,401][tier]);
 const items=[];
 const material=pool=>items.push({id:"test_gun:"+pick(pool),amount:1});
 const amount=tier===0?1:1+int(2);
 for(let i=0;i<amount;i++)material(tier===2 || (tier===1 && random()<.4)?purple:blue);
 items.push(random()<.5?{id:"test_gun:ammo_rifle",amount:8+tier*4}:{id:"ab_ve:first_aid",amount:1});
 if(random()<[.02,.04,.06][tier])items.push({...pick(DUNGEON_EPIC_BLUEPRINTS)});
 if(tier && random()<(tier===1 ? .03 : .08))material(gold);
 return {id:"imperial_supply",items,coins};
}
