import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as roles from '../sapi_server_bp/scripts/modules/pvp/deployment.js';
import {teamPoint, freshFronts, PVP_CONFIG as C} from '../sapi_server_bp/scripts/modules/pvp/rules.js';

let dialog;
class Form{
 buttons=[];
 title(value){this.label=value;return this;}
 body(value){this.text=value;return this;}
 button(value){this.buttons.push(value);return this;}
}
const env={...roles,teamPoint,ActionFormData:Form,Utils:{showForm:(_p,form,select)=>{dialog={form,select};}}};
const code=readFileSync(new URL('../sapi_server_bp/scripts/modules/pvp/radioMenu.js',import.meta.url),'utf8');
const open=Function(...Object.keys(env),code.replace(/^import .*$/gm,'').replace('export function','function')+';return squadRadio;')(...Object.values(env));
const m={players:['p','q','r'],stats:{p:{team:'red',name:'小李'},q:{team:'red',name:'小陈'},r:{team:'blue',name:'小林'}},
 botStats:{first:{team:'red',name:'阿列克谢'},second:{team:'red',name:'拉扎罗夫'},enemy:{team:'blue',name:'敌队人机'}},
 points:freshFronts(()=>0),remaining:C.durationSeconds};
roles.deploy(m,'red');
const orders=[],feedback=[],target={x:6331.5,y:288,z:6355.5};
let saved=0,active=true,down=false;
const show=(id='p')=>open(m,{id,name:m.stats[id].name,hasTag:()=>down},()=>active,
 (...v)=>orders.push(v),target,()=>[{id:'first',health:25.7,maxHealth:40}],(...v)=>feedback.push(v),()=>saved++);
function select(prefix){
 const {form,select}=dialog;
 const selection=form.buttons.findIndex(s=>s.startsWith(prefix));
 assert.notEqual(selection,-1,prefix);
 select({selection,canceled:false});
}
show();
assert.match(dialog.form.text,/C1/);
assert(!dialog.form.buttons.some(x=>x.includes('敌队人机')));
assert(dialog.form.buttons.some(x=>x.includes('阿列克谢')&&x.includes('26/40')));
select('阿列克谢');select('垂直支援');
assert.equal(saved,1);assert.equal(m.botStats.first.duty,'vertical');
show();select('阿列克谢');select('进攻');
assert.equal(m.botStats.first.fixedDuty,'attack');
show();select('阿列克谢');select('前往标记');
show();select('阿列克谢');select('协助布防');
assert.deepEqual(orders,[[3,target,'first'],[8,null,'first']]);
show();select('拉扎罗夫');assert.equal(feedback.at(-1)[1],true);assert.match(feedback.at(-1)[0],/小陈/);
show('q');assert(!dialog.form.buttons.some(s=>s.startsWith('小队部署')));
select('拉扎罗夫');select('防守');assert.equal(m.botStats.second.fixedDuty,'defend');
m.points[0].upcoming=C.points[1];
show();select('阿列克谢');select('提前转点');
assert.equal(m.botStats.first.duty,'rotate');
m.remaining-=20;roles.deploy(m,'red');assert.equal(m.botStats.first.fixedDuty,undefined);
show();select('阿列克谢');active=false;select('跟随我');active=true;
show();select('阿列克谢');down=true;select('跟随我');down=false;
show();select('阿列克谢');m.players=['q','p','r'];select('跟随我');
assert.equal(orders.length,2);
assert.equal(saved,4);
console.log('Radio menus, ownership changes, timed defence, stale input and both attack and defence tested.');

