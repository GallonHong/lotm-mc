import {ActionFormData} from '@minecraft/server-ui';
import {Utils} from '../../utils.js';
import {teamPoint} from './rules.js';
import {botSeats,humanSeats,mayDirect,dutyName,setDuty} from './deployment.js';

// Read health once per menu open. Validate both match and seat again after the form closes.
export function squadRadio(m,p,current,dispatch,target,roster,notify,commit){
 const me=m.stats[p.id],team=me.team;
 const live=()=>current()&&m.players.includes(p.id)&&m.stats[p.id]===me&&!p.hasTag('pvp:downed');
 const row=id=>m.stats[id]||m.botStats[id];
 const human=()=>humanSeats(m,team);
 const show=(title,body,actions)=>{
  if(!live())return;
  const form=new ActionFormData().title(title).body(body);
  for(const [label] of actions)form.button(label);
  Utils.showForm(p,form,r=>{
   if(!r.canceled&&live())actions[r.selection]?.[1]();
  },2,live);
 };
 const line=()=>{const pt=m.points[0];return pt.id+' '+pt.label+' · '+pt.seconds+' 秒'+(pt.upcoming?'  → '+pt.upcoming.label:'');};
 const toast=label=>{
  commit();
  notify('§b[无线电] §f'+p.name+' · '+label);
 };
 function personal(id,role){
  if(!live()||!setDuty(m,p.id,id,role))return notify('当前据点或小队分工不支持此指令。',true);
  toast(row(id).name+' · '+(role?dutyName(role):'自动补位'));
 }
 function seatMenu(id){
  if(!mayDirect(m,p.id,id))return notify('队员已变动，请重新打开对讲机。',true);
  const send=i=>()=>{
   if(!mayDirect(m,p.id,id))return notify('该队员已由其他队友指挥。',true);
   dispatch(i,i===3||i===9?target:null,id);
  };
  show(row(id).name+' · '+dutyName(row(id).duty),line(),[
   ['进攻 · '+teamPoint(m,team,'attack').label,()=>personal(id,'attack')],
   ['防守 · '+teamPoint(m,team,'defend').label,()=>personal(id,'defend')],
   ['垂直支援',()=>personal(id,'vertical')],
   ['狙击手 · 高位支援',()=>personal(id,'sniper')],
   ...(m.points[0].upcoming?[['提前转点',()=>personal(id,'rotate')]]:[]),
   ['破坏标记方块',send(9)],
   ['跟随我  §7· 15 秒',send(6)],['前往标记  §7· 15 秒',send(3)],
   ['协助布防\n§7在我方据点搭建或修补',send(8)],
   ['自动补位',()=>personal(id,null)],['返回',home]
  ]);
 }
 function home(){
  const people=human(),bots=botSeats(m,team);
  const teammates=[...people,...bots].filter(id=>id!==p.id);
  const where=target?[target.x,target.y,target.z].map(Math.floor).join(' / '):'对准地面打开可标记';
  const status=roster();
  const list=[];
  if(!bots.length)list.push(['全队均为真人 · 请求支援',()=>dispatch(5,target)]);
  for(const id of teammates){
   const member=status.find(b=>b.id===id);
   const hp=member?(member.dead?'复活中':member.downed?'倒地':Math.ceil(member.health)+'/'+Math.ceil(member.maxHealth)):'';
   const role=dutyName(row(id).duty);
   const can=mayDirect(m,p.id,id);
   list.push([row(id).name+' · '+role+'\n§7'+(can?'指派人机':bots.includes(id)?'队友指挥':'请求协助')+'  '+hp,()=>{
    if(can)return seatMenu(id);
    if(!m.players.includes(id)){
     const owner=human().find(who=>mayDirect(m,who,id));
     return notify(owner?'由 '+row(owner).name+' 指挥此队员。':'队员已变动，请重新打开对讲机。',true);
    }
    notify('§b[无线电] §f'+p.name+' 建议 '+row(id).name+' 协助争夺据点');
   }]);
  }
  for(const [i,label] of [[4,'请求救援'],[5,'请求支援'],[6,'跟随我'],[3,'前往标记'],[7,'集合'],[2,'解除临时指令']])
   list.push([label,()=>dispatch(i,target)]);
  show('小队部署 · 封锁街区',line()+'\n§7'+where,list);
 }
 home();
}

