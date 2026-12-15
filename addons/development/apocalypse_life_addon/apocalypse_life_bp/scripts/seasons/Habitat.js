// Stateless climate plus a bounded cache of real world columns. All coordinates
// are stable when the observer turns or another observer enters the cell.
const WATER=new Set(["minecraft:water","minecraft:flowing_water","minecraft:seagrass","minecraft:tall_seagrass","minecraft:kelp","minecraft:kelp_plant","minecraft:bubble_column"]);
const AIR=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function hash(x,z){
 let v=Math.imul(x|0,0x1f1f1f1f)^Math.imul(z|0,0x6c8e9cf5);
 v=Math.imul(v^(v>>>16),0x45d9f3b);
 return ((v^(v>>>16))>>>0)/4294967296;
}
export function windAt(x,z,tick,season,weather){
 const s=tick/20;
 const a=1.7*Math.sin(s/154)+0.58*Math.sin(s/41)+x*.00047+z*.00024;
 const dx=Math.cos(a),dz=Math.sin(a);
 // A moving front independent of distance from the world's origin.
 const front=(x*.83+z*.55)*.053-s*.68;
 const gust=Math.pow(Math.max(0,Math.cos(front+.52*Math.sin(s/17))),5);
 const strength=clamp(({spring:.32,summer:.2,fall:.59,winter:.48})[season]+weather*.19+.12*Math.sin(s/26)+gust*.62,.08,1.45);
 return {x:dx*strength,z:dz*strength,strength,gust,rot:90-a*180/Math.PI};
}
export const BUDGETS={
 low:    {cells:3,reads:24,tops:8,fx:8,people:5,sounds:3,coasts:2,detail:0},
 normal: {cells:6,reads:48,tops:14,fx:16,people:10,sounds:6,coasts:4,detail:1},
 high:   {cells:9,reads:72,tops:22,fx:25,people:16,sounds:9,coasts:6,detail:2}
};
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
const skyPlant=/leaves|vine|azalea|flower|grass|fern|poppy|tulip|dandelion|daisy|orchid|lilac|rose_bush|cornflower|allium|peony|bush|lily|sapling/;
const soil=/grass_block|^minecraft:grass$|dirt|moss_block|podzol|mud|mycelium|rooted_dirt/;
const plant=/flower|poppy|tulip|dandelion|daisy|orchid|lilac|rose_bush|cornflower|allium|peony|lily_of_the_valley/;
const canopy=/leaves|azalea/;
export function landKind(id){
 if(WATER.has(id))return "water";
 if(canopy.test(id))return "tree";
 if(soil.test(id))return "grass";
 if(plant.test(id))return "flower";
 if(skyPlant.test(id))return "grass";
 if(/snow|ice$/.test(id))return "snow";
 if(/:sand$|red_sand$|gravel|sandstone/.test(id))return "sand";
 if(/glass/.test(id))return "glass";
 if(/concrete|stone|planks|bricks|terracotta|hardened_clay|quartz|asphalt|slab|copper|iron_block/.test(id))return "hard";
 return "other";
}
export function biome(name,p){
 if(/快乐101|私人营地|^营地$/.test(name))return "town";
 if(/沼泽/.test(name))return "marsh";
 if(/雪山|白树高地/.test(name))return "alpine";
 if(/森林/.test(name))return "forest";
 if(/沙石堡|科技会/.test(name))return "arid";
 if(/离岛|夏尔镇|圣托帕尼|码头/.test(name) ||
    (p.x>=960&&p.x<2757&&p.z>=3320&&p.z<4864) || (p.x-306)**2+(p.z-3775)**2<=128**2)return "coast";
 return "wild";
}
export class Habitat {
 constructor(){this.tiles=new Map();this.shore=new Map();}
 reset(){this.tiles.clear();this.shore.clear();}
 begin(dim,now,limits){
  this.dim=dim;this.now=now;
  this.b={...limits};
  // Bound expiry work too. TTL is checked on access even if a map is full.
  for(const cache of [this.tiles,this.shore]){
   let budget=16;
   for(const [k,row] of cache){
    if(!budget-- || row.until>now)break;
    cache.delete(k);
   }
  }
 }
 put(map,key,row,limit){
  if(map.size>=limit)map.delete(map.keys().next().value);
  map.set(key,row);
  return row;
 }
 read(x,y,z){
  if(this.b.reads<=0)return;
  this.b.reads--;
  try{return this.dim.getBlock({x:Math.floor(x),y:Math.floor(y),z:Math.floor(z)})?.typeId;}catch{}
 }
 top(x,z){
  if(this.b.tops<=0)return;
  this.b.tops--;
  try{
   const b=this.dim.getTopmostBlock({x:Math.floor(x),z:Math.floor(z)});
   if(!b||b.isValid===false||!b.typeId)return;
   const y=b.y??b.location?.y;
   if(Number.isFinite(y))return {x:Math.floor(x)+.5,y,z:Math.floor(z)+.5,id:b.typeId,kind:landKind(b.typeId)};
  }catch{}
 }
 // Probe one earth-fixed 5x5 patch. A new sample inside it is selected only on expiry.
 tile(gx,gz){
  const k=gx+","+gz;
  let a=this.tiles.get(k);
  if(a && a.until>this.now)return a;
  if(a)this.tiles.delete(k);
  const seed=hash(gx,gz),phase=Math.floor(this.now/620+seed);
  const x=gx*5+Math.floor(hash(gx+phase,gz+5)*5);
  const z=gz*5+Math.floor(hash(gz-phase,gx+1)*5);
  a=this.top(x,z);
  if(!a)return;
  a.seed=seed;a.until=this.now+480+Math.floor(seed*200);
  return this.put(this.tiles,k,a,768);
 }
 // A height query may stop at the bed. Promote a cached column only after
 // observing both the liquid and an exposed air block at the same X/Z.
 surface(a,level){
  if(a.kind==="water" || a.y>=level || a.checkedUntil>this.now || this.b.reads<6)return a;
  const {x,z}=a;
  // Skip dry slopes in a single read. A low step can sit below the water.
  let id=this.read(x,a.y+1,z);
  if(!id)return a;
  if(!WATER.has(id)){a.checkedUntil=this.now+100;return a;}
  let y=level;
  if(y!==a.y+1)id=this.read(x,y,z);
  for(let n=0;n<3 && AIR.has(id) && y>a.y+1;n++)id=this.read(x,--y,z);
  if(WATER.has(id)&&AIR.has(this.read(x,y+1,z))){
   a.y=y;a.kind="water";a.id=id;a.edgeUntil=0;a.next=0;
  }else if(id)a.checkedUntil=this.now+100;
  return a;
 }
 // Continue along a confirmed bank. Each side is tried independently, and
 // every new segment must pass the same wet, dry and headroom probes.
 follow(edge,side){
  if(this.b.reads<18)return;
  const {nx,nz}=edge,y=Math.floor(edge.y);
  const x=edge.x-nz*side*4-nx*2,z=edge.z+nx*side*4-nz*2;
  if(!WATER.has(this.read(x,y,z)))return;
  const index=nx===1?0:nz===1?1:nx===-1?2:3;
  return this.edge({x,y,z,kind:"water",seed:index/4,until:edge.until});
 }
 // A bank can bend or climb. Follow one wet column to its first dry neighbour,
 // then check a fan offshore instead of requiring a ruler-straight shoreline.
 edge(a){
  if(a.kind!=="water")return;
  if(a.edgeUntil>this.now)return a.edge;
  if(this.b.reads<15)return;
  const {x,y,z}=a, start=Math.floor(a.seed*4);
  for(let j=0;j<4;j++){
   const [nx,nz]=dirs[(start+j)%4];
   const sample=(d,w=0,h=0)=>this.read(x+nx*d-nz*w,y+h,z+nz*d+nx*w);
   const tip=sample(5);
   if(!tip||WATER.has(tip)||AIR.has(tip))continue;
   let dist=1,land;
   while(dist<=5){
    land=dist===5?tip:sample(dist);
    if(!WATER.has(land))break;
    dist++;
   }
   if(!land || !["sand","hard","grass","snow"].includes(landKind(land)))continue;
   const off=dist-1,px=x+off*nx,pz=z+off*nz;
   const key=[Math.floor(px/4),Math.floor(pz/4),y].join(",");
   let edge=this.shore.get(key);
   if(!edge || edge.until<=this.now){
    if(!WATER.has(sample(off-2))||!WATER.has(sample(off-5))||
       !WATER.has(sample(off-7))||
       !AIR.has(sample(off,0,1))||!AIR.has(sample(off-4,0,1)))continue;
    // At a diagonal cut the water at the exact lip may touch land on one side.
    if(!WATER.has(sample(off-4,-2))||!WATER.has(sample(off-4,2)))continue;
    if(this.b.reads<3)return;
    const flat=AIR.has(sample(dist,0,1));
    const wide=WATER.has(sample(off,-1)) && WATER.has(sample(off,1));
    if(edge)this.shore.delete(key);
    edge={x:px,y:y+.97,z:pz,nx,nz,flat,wide,sides:0,until:this.now+600,
     seed:hash(Math.floor(px/24),Math.floor(pz/24))};
    this.put(this.shore,key,edge,112);
   }
   a.edge=edge;a.edgeUntil=Math.min(edge.until,a.until);
   return edge;
  }
  if(this.b.reads>0){a.edge=undefined;a.edgeUntil=this.now+160;}
 }
 // Probe from a beach too. This catches submerged plants and coastlines
 // where a height lookup on the sea side returns the bottom of the shallows.
 fromBank(top,phase){
  if(this.b.reads<17)return;
  const [dx,dz]=dirs[phase%4],x=top.x+dx*4,z=top.z+dz*4;
  for(let h=-1;h<=3;h++){
   const y=top.y-h,id=this.read(x,y,z);
   if(!id)return;
   if(WATER.has(id)){
    if(!AIR.has(this.read(x,y+1,z)))return;
    return this.edge({x,y,z,kind:"water",seed:((phase+2)%4)/4,until:this.now+160});
   }
   if(!AIR.has(id))return;
  }
 }
 // Look down the side of an actual canopy or roof. Never place a drop or
 // a sunbeam inside the leaf block, eave, or glass.
 lip(a,wind){
  if(a.lipUntil>this.now)return a.lip;
  if(this.b.reads<7)return;
  const order=Math.abs(wind.x)>Math.abs(wind.z)?(wind.x>=0?0:2):(wind.z>=0?1:3);
  for(let i=0;i<4;i++){
   const [dx,dz]=dirs[(order+i)%4];
   for(let d=1;d<=3;d++){
    const x=a.x+d*dx,z=a.z+d*dz;
    const t=this.read(x,a.y,z);
    if(!t)return;
    if(AIR.has(t)){
     if(!AIR.has(this.read(x,a.y-1,z)))break;
     let gap=1;
     for(let h=2;h<=5;h++){
      const b=this.read(x,a.y-h,z);
      if(!b)return;
      if(!AIR.has(b))break;
      gap++;
     }
     if(gap>=2){
      a.lipUntil=this.now+180;
      return a.lip={x:x-.39*dx,y:a.y+.12,z:z-.39*dz,dx,dz,gap};
     }
     break;
    }
    if(landKind(t)!==a.kind)break;
   }
  }
  a.lip=undefined;a.lipUntil=this.now+120;
 }
}
