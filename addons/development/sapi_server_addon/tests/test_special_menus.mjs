
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {DUNGEON_TEMPLATES} from '../../daily_world_events_addon/daily_events_bp/scripts/dungeons/dungeonTemplates.js';
import {rewardIcons} from '../sapi_server_bp/scripts/modules/rewardNames.js';
import * as pools from '../sapi_server_bp/scripts/data/lotteryPools.js';
import {withMaterials} from '../sapi_server_bp/scripts/data/industry.js';
const read=f=>readFileSync(new URL(f+'.js',import.meta.url),'utf8').replace(/^import [\s\S]*?;\s*/gm,"").replaceAll('export ','');
let shown,click;
class Form {
 buttons=[];
 title(t){this.name=t;return this}
 body(t){this.caption=t;return this}
 button(t,icon){this.buttons.push({t,icon});return this}
 show(){shown=this;return {then(fn){click=n=>fn({selection:n});return {catch(){}}}}}
}
const env={ActionFormData:Form,Utils:{formatCurrency:n=>n+" 金币",showForm:(_,form,cb)=>{shown=form;click=n=>cb({selection:n})},tell(){}},allowOrdinaryAction:()=>true,
 world:{getDynamicProperty(){}},system:{runTimeout:f=>f()},...pools,withMaterials,rewardIcons,EconomyManager:{getBalance:()=>1083},
 DUNGEON_TEMPLATES,isPvpPlayer:()=>false};
function load(name,expr){return Function(...Object.keys(env),read(name)+';return '+expr)(...Object.values(env))}
const local='../sapi_server_bp/scripts/modules/';
const {TeleportManager:T,DEFAULT_WARPS:warps}=load(local+'teleport','({TeleportManager,DEFAULT_WARPS})');
const view={},p={name:'A',sendMessage(){},getDynamicProperty(){}};
let current=warps.slice(),target;
T.getWarps=()=>current;
T.teleportToWarp=(_,r)=>target=r;
for(let i=0;i<warps.length;i++){
 T.openWarpMenu(p,null,Math.floor(i/5));
 if(!i)view.warp_atlas=shown;
 assert.equal(shown.buttons.length,8);
 click(i%5);assert.equal(target,warps[i]);
}
T.openWarpMenu(p);target=null;current=current.slice(1);click(0);assert(!target);
current=[];T.openWarpMenu(p);click(1);assert(!target);
const L=load(local+'lottery','LotteryManager');
L.openLotteryMainUI(p);view.lottery_gallery=shown;
assert.equal(shown.buttons.length,5);
click(0);view.lottery_draw=shown;assert.equal(shown.buttons.length,4);
assert.match(shown.caption,/保底/);
click(3);assert.equal(shown.name,'§l§d幸运抽奖大厅');
const selected=[];
L.getPools=()=>[...pools.EPIC_PRESET_POOLS,...pools.LEGENDARY_PRESET_POOLS,pools.DBSS_MYTHIC_PRESET];
L.openPoolActionUI=(_,pool)=>selected.push(pool.id);
L.openLotteryMainUI(p);click(3);click(0);assert.equal(selected.at(-1),L.getPools()[2].id);
L.getPools=()=>[];L.openLotteryMainUI(p);click(0);assert.equal(selected.length,1);
env.DungeonManager={playerInstance:()=>null,hasCompleted:()=>false,list:()=>[{instanceId:'abc',templateId:'outpost_defense',ownerName:'A',participants:['A']}],join:(_,i)=>{target=i;return true}};
const D=load('../../daily_world_events_addon/daily_events_bp/scripts/ui/DungeonMenu','DungeonMenu');
D.confirmStart=(_,t)=>selected.push(t.id);
D.confirmTeamStart=(_,t)=>{assert(t.maxPlayers>1);selected.push(t.id)};
D.open(p);view.mission_board=shown;
assert.equal(shown.buttons.length,9);
click(7);assert.match(shown.caption,/2 \/ 2/);click(4);assert.equal(selected.at(-1),'mutation_gauntlet');
D.open(p);click(6);click(0);assert.equal(target,'abc');
D.openTeam(p,{members:['A','B']});click(0);assert.equal(selected.at(-1),'outpost_defense');
for(const [key,v] of Object.entries(DUNGEON_TEMPLATES))assert.equal(key,v.id);
if(process.argv[2]==='preview')console.log(JSON.stringify(view));
else console.log('Travel target identity, disabled slots, pool switch and detail, ten missions, team and dynamic join passed.');
