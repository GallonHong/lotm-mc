import assert from 'node:assert/strict';
import {resolveBlockRaycastHit as resolve} from '../test_guns_bp/scripts/feature/utils/raycastUtils.js';

const faces=[['Down','y',-1],['Up','y',1],['North','z',-1],['South','z',1],['West','x',-1],['East','x',1]];
let count=0;
for(const [i,[name,axis,sign]] of faces.entries()){
 for(const location of [{x:2074,y:5,z:1354},{x:-280,y:-20,z:-179},{x:0,y:0,z:0}]){
  for(const face of [name,i,'Direction.'+name,faces[i^1][0],undefined]){
   for(const offset of [0,.0001,.9999,1]){
    for(const speed of [1,.00003]){
     const faceLocation={x:.5,y:.5,z:.5};faceLocation[axis]=offset;
     const dir={x:.3,y:.05,z:-.1};dir[axis]=-sign*speed;
     const result=resolve({face,block:{location},faceLocation},dir);
     assert.equal(result.faceNormal[axis],sign);
     const outside=location[axis]+(sign>0?1:0);
     assert((result.effectOrigin[axis]-outside)*sign>.1);
     const length=Math.hypot(dir.x,dir.y,dir.z);
     for(const key of ['x','y','z']){
      assert.equal(result.surface[key],location[key]+faceLocation[key]);
      assert.equal(result.visual[key],result.surface[key]-dir[key]/length*.03);
     }
     count++;
    }
   }
  }
 }
}
const slab=resolve({face:'Up',block:{location:{x:-8,y:3,z:1}},faceLocation:{x:.65,y:.5,z:.23}},{x:0,y:-1,z:0});
assert(Math.abs(slab.effectOrigin.y-3.63)<.0001);
const old=resolve({face:'West',block:{location:{x:-8,y:3,z:1}}},{x:.1,y:0,z:1});
assert(old.effectOrigin.x<-8.1);
assert.equal(resolve(null,{}),null);
console.log(count+' face, negative coordinate, grazing and seam cases passed, plus slab and missing data fallbacks.');
