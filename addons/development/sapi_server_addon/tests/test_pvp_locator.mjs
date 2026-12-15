import * as deployment from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import * as rules from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PVP_CONFIG as C,onPoint} from '../sapi_server_bp/scripts/modules/pvp/rules.js';
import {participant,matchId} from '../../apocalypse_life_addon/apocalypse_life_bp/scripts/pvp/PvpLifePolicy.js';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const core=read('../sapi_server_bp/scripts/modules/pvp.js');
const sync=Function('onPoint','actorPoint',core.slice(core.indexOf('const prefixTags'),core.indexOf('const mode ='))+';return syncObjective;')(onPoint,rules.actorPoint);
const life=read('../../apocalypse_life_addon/apocalypse_life_bp/scripts/pvp/PvpLifeManager.js').replace(/^import .*$/gm,'').replace('export class','class');
const Life=Function('participant','matchId','LocationWaypoint','WaypointTexture',life+';return PvpLifeManager;')(participant,matchId,class{constructor(pos){this.pos=pos;}},{Circle:1});
const tags=new Set(['pvp:participant','pvp:active','pvp:match:live']);
const markers=new Set(),[a,b]=C.points;
const p={id:'one',dimension:{id:C.dimension},location:{x:6388,y:288,z:6345},
 getTags:()=>[...tags],hasTag:t=>tags.has(t),addTag:t=>tags.add(t),removeTag:t=>tags.delete(t),
 locatorBar:{addWaypoint:w=>markers.add(w),removeWaypoint:w=>markers.delete(w),hasWaypoint:w=>markers.has(w)}};
function tick(point){sync(p,{id:'live',points:[point,C.points[3]],stats:{one:{team:'red',duty:'defend'}}});Life.syncObjective(p);assert.ok(markers.size<=1);return [...markers][0];}
const initial=tick(b);
assert.equal(initial.pos.x,b.x);
assert.equal(tick(b),initial);
markers.clear();
assert.notEqual(tick(b),initial);
assert.equal(tick(a).pos.x,a.x);
p.location=a;assert.equal(tick(a),undefined);
p.location=b;assert.ok(tick(a));
tags.add('pvp:downed');assert.equal(tick(a),undefined);
tags.delete('pvp:downed');assert.ok(tick(a));
tags.delete('pvp:active');Life.syncObjective(p);assert.equal(markers.size,0);
console.log('PvP locator: screenshot position, deduplication, recovery, rotation and cleanup passed');
