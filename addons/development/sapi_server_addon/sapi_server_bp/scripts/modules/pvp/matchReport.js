// Runtime-only contributors. One small map per victim, no journal writes per hit.
const contacts=new WeakMap();
const actor=(m,id)=>m.stats[id]||m.botStats?.[id];
export function recordHit(m,victim,attacker,tick){
 const a=actor(m,attacker),v=actor(m,victim);
 if(!a||!v||a.team===v.team)return;
 let ledger=contacts.get(m);
 if(!ledger)contacts.set(m,ledger=new Map());
 let entry=ledger.get(victim);
 if(!entry)ledger.set(victim,entry={hits:new Map()});
 entry.hits.set(attacker,tick);
}
export function noteDown(m,id,tick){
 const entry=contacts.get(m)?.get(id);
 if(entry)entry.downAt??=tick;
}
export function clearHits(m,id){contacts.get(m)?.delete(id);}
export function creditAssists(m,id,killer,tick){
 const entry=contacts.get(m)?.get(id);
 clearHits(m,id);
 if(!entry||!killer||!actor(m,killer)||actor(m,killer).team===actor(m,id)?.team)return;
 for(const [helper,at] of entry.hits){
  const row=actor(m,helper);
  if(helper===killer||!row||row.team!==actor(m,killer).team)continue;
  // Preserve recent helpers across the downed wait. A rescue clears the entry.
  if(tick-at<=200||(at<=entry.downAt&&entry.downAt-at<=200))row.assists=(row.assists||0)+1;
 }
}
function shortName(name,best){
 // 110 UI pixels in pvp_results. Leave two for shadow and reserve a full
 // glyph for the MVP star. Only spend space on an ellipsis if we overflow.
 let remaining=108-(best?9:0),out='',cut=0;
 for(const c of String(name).replace(/§[^\r\n]?|[\x00-\x1f\x7f\u2028\u2029]/gu,'')){
  remaining-=c.charCodeAt(0)<128 && c!=='@' && c!=='~'?6:9;
  if(remaining<0)return out.slice(0,cut)+'…';
  out+=c;
  if(remaining>=9)cut=out.length;
 }
 return out;
}
export function matchReport(m){
 const {red,blue}=m.score;
 const result=red===blue?'平局':red>blue?'§c红方获胜':'§9蓝方获胜';
 const body=result+'   §c'+red+' §7: §9'+blue+(m.hadOvertime?'  §e加时':'');
 // Only seats present at the end are shown, even after disconnected humans were replaced.
 const roster=m.players.map(id=>m.stats[id]).concat(Object.values(m.botStats||{})).filter(Boolean);
 const ranked=roster.map(({name,team,kills=0,deaths=0,assists=0,rescues=0,contribution=0,breaches=0,contest=0})=>({
  name,team,kills,deaths,assists,rescues,contribution,
  rating:Math.max(0,2*kills+assists+3*rescues+contribution/10+Math.min(3,breaches*.25)+contest*.05-deaths/2)
 })).sort((a,b)=>b.rating-a.rating||b.contribution-a.contribution||b.rescues-a.rescues||a.deaths-b.deaths);
 const cells=[];
 for(const team of ['red','blue']){
  const players=ranked.filter(r=>r.team===team);
  for(let i=0;i<4;i++){
   const r=players[i];
   if(!r){cells.push('—','—','—','—','—','—','—');continue;}
   const best=r===ranked[0]&&r.rating>0;
   cells.push((best?'§6★':'§f')+shortName(r.name,best),
    String(r.kills),String(r.deaths),String(r.assists),String(r.rescues),String(r.contribution),
    (best?'§6':'§f')+r.rating.toFixed(1));
  }
 }
 return {body,cells};
}
