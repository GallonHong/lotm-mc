import assert from 'node:assert/strict';
import {lobbyTier,rankLine,settleRank} from '../sapi_server_bp/scripts/modules/pvp/ranking.js';
const user=(points=0)=>{
 let value=JSON.stringify({points});
 return {id:'one',typeId:'minecraft:player',getDynamicProperty:()=>value,
  setDynamicProperty(key,v){assert.equal(key,'sapi:street_rank_v1');value=v;},
  points:()=>JSON.parse(value).points};
};
const match={id:'a',players:['one'],stats:{one:{team:'blue'}},score:{red:0,blue:5}};
const p=user(75);
assert(!settleRank(match,p));assert.equal(p.points(),75);
match.stats.one.assists=1;
assert.match(settleRank(match,p),/晋级.*白银/);
assert(!settleRank(match,p));assert.equal(p.points(),100);
assert.match(rankLine(p),/距黄金 150 分/);
match.id='b';match.score.red=5;
assert(settleRank(match,p));assert.equal(p.points(),105);
match.id='c';match.score.red=6;
assert.match(settleRank(match,p),/青铜/);assert.equal(p.points(),95);
const fresh=user();settleRank(match,fresh);assert.equal(fresh.points(),0);
assert.equal(lobbyTier([user(700),user()]),0);
assert.equal(lobbyTier([user(700),user(250),user(),user(450)]),2);
for(const [i,n] of [0,100,250,450,700].entries()){
 assert.equal(lobbyTier([user(n)]),i);
 if(n)assert.equal(lobbyTier([user(n-1)]),i-1);
}
match.id='d';match.players=[];assert(!settleRank(match,p));assert.equal(p.points(),95);
console.log('PvP thresholds, lower median, no contribution, leave, draw, defeat and replay passed.');
