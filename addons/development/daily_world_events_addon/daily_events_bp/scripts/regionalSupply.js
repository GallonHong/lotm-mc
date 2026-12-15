// Quality is rolled separately from blueprints. Specialties select only within the rolled grade.
const odds=[null,[85,100],[40,95,100],[15,60,98,100],[5,25,80,100],[0,10,55,97,100],[0,5,35,92,100]];
export const parts=[["barrel","receiver","stock","fabric_rag","mechanical","plastic"],["sewing_kit","drum_mag","shield_frame","nylon","tape","electronics"],["heavy_barrel","kevlar_sheet","ceramic_plate","armor_plate","tungsten_bolt","military_fcu","circuit","coating"],["mech_chip","tech_data","iit","exo_core","plasma_core","deflection_generator","ion_thruster"],["nano","superalloy","quantum","biofiber"],["dark_crystal","titan_core","mutation"]];
const local={
 "营地外围":["mechanical","fabric_rag"],"101开发区":["plastic","mechanical"],
 "秋日森林":["nylon","fabric_rag"],"茅斯沼泽":["plastic","tape"],
 "沙石堡":["mechanical","coating"],"科技会":["electronics","circuit"],
 "白树高地":["ceramic_plate","kevlar_sheet"],"多贝雪山":["tungsten_bolt"],
 "密斯卡大学":["tech_data","mech_chip"],"远星城":["military_fcu","ion_thruster"],
 "茅斯沼泽深腹":["kevlar_sheet","coating"],"圣托帕尼":["biofiber"],
 "夏尔镇码头":["superalloy"],"夏尔镇核电站":["quantum","nano"]
};
const plans=[null,null,["arx","scarh","rpk","svd","deagle"],["m82","m1014_ward","pkm","usas12"],["ak47_commander","kc17_creation","type19_scroll"]];
const pick=list=>list[Math.floor(Math.random()*list.length)];
export function regionalItem(level,preferred="",plan=false,random=Math.random()){
 if(plan && level>=3){
  const grade=level===3?2:level===4?(random<.65?2:3):random<(level===6 ? .07 : .02)?4:3;
  return "test_gun:blueprint_"+pick(plans[grade]);
 }
 const rank=odds[level].findIndex(cut=>random*100<cut);
 const pool=parts[rank];
 const match=local[preferred]?.find(k=>pool.includes(k)) || (preferred.startsWith("test_gun:part_")&&pool.includes(preferred.slice(14))?preferred.slice(14):null);
 return "test_gun:part_"+(match&&Math.random()<.55?match:pick(pool));
}
export function scaleLoot(bundle,level,specialty="",rolls=0){
 if(!bundle || !odds[level])return bundle;
 bundle.coins=Math.round((bundle.coins||0)*[0,65,85,100,115,135,160][level]/100);
 // Keep the original roll count, key cost and medical / ammunition slots.
 const merged=new Map();
 // Existing parts count towards the supply guarantee, preserving supplies and key rewards.
 const dropped=bundle.items.filter(i=>i.id.startsWith("test_gun:part_")).length;
 for(let i=dropped;i<rolls;i++)bundle.items.push({id:"test_gun:part_mechanical",amount:1});
 for(const item of bundle.items){
  let row=item;
  const plan=item.id.startsWith("test_gun:blueprint_");
  if((plan && bundle.id!=="loot_crate_scavenger") || item.id.startsWith("test_gun:part_")){
   const id=regionalItem(level,specialty||item.id,plan);
   row={id,amount:id.startsWith("test_gun:blueprint_")||parts[4].includes(id.slice(14))?1:item.amount};
  }
  const key=row.id+"|"+(row.name||"");
  const prev=merged.get(key);
  if(prev)prev.amount=Math.min(64,prev.amount+row.amount);
  else merged.set(key,{...row});
 }
 bundle.items=[...merged.values()];
 return bundle;
}
