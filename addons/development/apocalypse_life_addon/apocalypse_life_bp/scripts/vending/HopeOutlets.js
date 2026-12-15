import {world, BlockPermutation} from "@minecraft/server";

// This model's front faces north at zero rotation. Placement state points
// towards the wall (away from the customer). Site coordinates are the base.
const outlets=[
 [2442,2024,"south",0,-1,"stonebrick"],    // west gate, beside the newspaper kiosk
 [2488,2003,"north",0,1,"cobblestone"],    // southwest of fountain
 [2521,2005,"east",-1,0,"cobblestone"],    // outside the arcade, clear of the door
 [2348,2012,"north",0,1,"stone"]           // helicopter station, east of warp pads
];
const MACHINE="ab_ve:vending_machine", KEY="apoc_life:hope101_outlets_v1";
const complete=(1<<outlets.length)-1;
let installed;
function build(dim,site){
 const [x,z,dir,dx,dz,base]=site;
 const get=(x,y,z)=>dim.getBlock({x,y,z});
 const low=get(x,17,z),high=get(x,18,z);
 if(!low||!high)return false;
 if(low.typeId===MACHINE&&high.typeId===MACHINE)return true;
 if(!low.isAir||!high.isAir)return false;
 const floor=get(x,16,z)?.typeId;
 if(floor!=="minecraft:"+base && !(base==="stonebrick" && floor==="minecraft:stone_bricks"))return false;
 if(!get(x+dx,17,z+dz)?.isAir || !get(x+dx,18,z+dz)?.isAir)return false;
 if(dim.getPlayers({location:{x:x+.5,y:17.5,z:z+.5},maxDistance:1.6}).length)return false;
 const part=which=>BlockPermutation.resolve(MACHINE,{"block:part":which,"minecraft:cardinal_direction":dir});
 const lower=part("lower"),upper=part("upper");
 const air=low.permutation;
 low.setPermutation(lower);
 try{high.setPermutation(upper);}
 catch(error){if(low.typeId===MACHINE)low.setPermutation(air);throw error;}
 return true;
}
// Run with the existing surface sample. No extra interval, chunk loading or
// repeated replacements after an administrator has removed a machine.
export function installNearbyOutlets(dim,p){
 if(installed===complete)return true;
 if(dim.id!=="minecraft:overworld" || p.x<2300 || p.x>2570 || p.z<1950 || p.z>2075)return false;
 installed??=Number(world.getDynamicProperty(KEY)??0)&complete;
 for(let i=0;i<outlets.length;i++){
  const bit=1<<i;
  if(installed&bit)continue;
  const [x,z]=outlets[i];
  if((p.x-x)**2+(p.z-z)**2>40**2)continue;
  try{
   if(build(dim,outlets[i])){
    world.setDynamicProperty(KEY,installed|bit);
    installed|=bit;
   }
  }catch{} // A chunk may unload between the proximity test and the write.
 }
 return installed===complete;
}
