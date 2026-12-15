import assert from 'node:assert/strict';
import {advanceFronts,freshFronts} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
for(const [n,seconds] of [[1,6],[2,4],[3,3],[4,3]]){
 const m={points:freshFronts(),remaining:600,score:{red:0,blue:0}};
 function tick(red,blue){
  const before=JSON.stringify(m),next=advanceFronts(m,[{red,blue}]);
  assert.equal(JSON.stringify(m),before);Object.assign(m,next);
 }
 for(let i=1;i<seconds;i++){tick(n,0);assert.equal(m.points[0].owner,null);}
 tick(n,0);assert.equal(m.points[0].owner,'red');assert.equal(m.score.red,1);
 tick(4,1);assert.equal(m.score.red,1);
 tick(0,2);assert.equal(m.score.red,1);
 tick(0,2);tick(0,2);tick(0,2);assert.equal(m.score.blue,1);
 m.score.blue=299;tick(0,1);assert(m.finished);assert.equal(m.score.blue,300);
}
console.log('1–4 occupants, freeze, recapture, instant win and immutable snapshots passed.');
