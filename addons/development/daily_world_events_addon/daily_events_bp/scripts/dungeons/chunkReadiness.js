// Fixed delays do not prove that newly generated destination chunks are ready.
export function arenaColumns(origin, maxX = 130, maxZ = 130) {
 const columns = [];
 for (let x = Math.floor((origin.x - 2) / 16); x <= Math.floor((origin.x + maxX) / 16); x++) {
  for (let z = Math.floor((origin.z - 2) / 16); z <= Math.floor((origin.z + maxZ) / 16); z++) {
   columns.push({ x: x * 16 + 8, y: origin.y, z: z * 16 + 8 });
  }
 }
 return columns;
}

export function waitForArena(dimension, columns, schedule, onReady, onError, isCurrent = () => true) {
 // The maps are already baked. Retry only missing columns, then confirm
 // the full set on the next tick before checking the landing and restoring props.
 let elapsed=0, pending=columns, confirming=false;
 const poll=()=>{
  if(!isCurrent())return;
  const missing=[];
  for(const point of pending){
   try{if(dimension.getBlock(point))continue;}catch{}
   missing.push(point);
  }
  if(!missing.length&&confirming)return onReady();
  if(elapsed>=1200)return onError(new Error(`副本区块加载超时（${columns.length-missing.length}/${columns.length}），尚未入场。`));
  confirming=!missing.length;
  pending=confirming?columns:missing;
  const delay=Math.min(1200-elapsed,confirming?1:elapsed<20?2:elapsed<100?5:10);
  elapsed+=delay;
  schedule(poll,delay);
 };
 poll();
}

export function platformTiles(origin, platform) {
 if (!platform) return [];
 const tiles = [];
 for (let x = platform.min.x; x <= platform.max.x;) {
  const x2 = Math.min(platform.max.x, Math.floor((origin.x + x) / 16) * 16 + 15 - origin.x);
  for (let z = platform.min.z; z <= platform.max.z;) {
   const z2 = Math.min(platform.max.z, Math.floor((origin.z + z) / 16) * 16 + 15 - origin.z);
   tiles.push({ min: { x: origin.x + x, y: origin.y - 1, z: origin.z + z }, max: { x: origin.x + x2, y: origin.y - 1, z: origin.z + z2 } });
   z = z2 + 1;
  }
  x = x2 + 1;
 }
 return tiles;
}
