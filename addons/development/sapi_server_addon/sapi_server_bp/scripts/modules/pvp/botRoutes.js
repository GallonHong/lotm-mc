import { roads,posts } from './roads.generated.js';
import { ORIGIN } from './district.generated.js';
// Reverse shortest paths from each goal. Only the static survey is stored.
const connectors=Object.values(posts).flat().map(line=>line.slice().reverse());
function graph(routes){
const vertices=new Map(),edges=new Map(),destinations=new Map();
function vertex(x,y,z){
 const key=(x*320+y)*320+z;
 if(vertices.has(key))return vertices.get(key);
 const v={x:x+ORIGIN[0]+.5,y:y+ORIGIN[1],z:z+ORIGIN[2]+.5};
 vertices.set(key,v);edges.set(v,new Set());
 return v;
}
for(const road of [...routes,...connectors]){
 let [x,y,z]=road[0],v=vertex(x,y,z);
 if((x===47&&z===3||x===48&&z===76)&&y===0)destinations.set(v,null);
 for(let i=1;i<road.length;i++){
  const [a,b,c]=road[i];
  while(x!==a||y!==b||z!==c){
   x+=Math.sign(a-x);y+=Math.sign(b-y);z+=Math.sign(c-z);
   const next=vertex(x,y,z);
   edges.get(v).add(next);edges.get(next).add(v);v=next;
  }
 }
 destinations.set(v,null);
}
// One reverse breadth-first traversal per objective. A bot interrupted by a
// rescue can rejoin at any block, including a road leading to another point.
for(const goal of destinations.keys()){
 const via=new Map([[goal,null]]),queue=[goal];
 for(let i=0;i<queue.length;i++)for(const v of edges.get(queue[i])){
  if(via.has(v))continue;
  via.set(v,queue[i]);queue.push(v);
 }
 destinations.set(goal,via);
}
return destinations;
}
const lanes=[0,1,2].map(i=>graph(roads.filter(([k])=>k===i).map(([,r])=>r)));
const walking=graph(roads.map(([,r])=>r));
const cost=(a,b)=>(a.x-b.x)**2+9*(a.y-b.y)**2+(a.z-b.z)**2;
// Static roads. Look at nearby columns first and preserve BFS tie order.
const localIndex=new WeakMap();
function nearest(via,from){
 let grid=localIndex.get(via);
 if(!grid){
  grid=new Map();let rank=0;
  for(const v of via.keys()){
   const key=Math.floor(v.x/8)+','+Math.floor(v.z/8);
   if(!grid.has(key))grid.set(key,[]);
   grid.get(key).push({v,rank:rank++});
  }
  localIndex.set(via,grid);
 }
 let best=Infinity,start,first=Infinity;
 const x=Math.floor(from.x/8),z=Math.floor(from.z/8);
 for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
  const bucket=grid.get(i+','+j);
  if(bucket)for(const {v,rank} of bucket){
   const d=cost(v,from);
   if(d<best||d===best&&rank<first){best=d;start=v;first=rank;}
  }
 }
 // Outside these cells the horizontal distance alone is at least eight blocks.
 if(best<64)return start;
 best=Infinity;
 for(const v of via.keys()){
  const d=cost(v,from);
  if(d<best){best=d;start=v;}
 }
 return start;
}
export function route(from,to,lane=-1){
 const destinations=lanes[lane]||walking;
 const path=[];
 for(const [goal,via] of destinations){
  if(cost(goal,to)>1)continue;
  const start=nearest(via,from);
  for(let v=start;v;v=via.get(v))path.push(v);
  break;
 }
 path.push({x:to.x,y:to.y,z:to.z});
 return path;
}

// Ground-checked perimeter paths from the center; reverse the same stairs when recalled.
export function patrolPath(id,index){
 return (posts[id]?.[index]||[]).map(([x,y,z])=>({x:x+ORIGIN[0]+.5,y:y+ORIGIN[1],z:z+ORIGIN[2]+.5}));
}
