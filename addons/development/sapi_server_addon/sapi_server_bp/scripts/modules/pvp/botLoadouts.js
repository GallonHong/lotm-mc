// Both teams use the same rarity limits, but roll their own seats and kits.
const equipment=[
 [['glock',4.5,2,20,28,'native_glock_shoot']],
 [['ak47',9,3,30,48,'native_ak47_shoot'],['ak74u',5,2,30,40,'native_ak74u_shoot'],['bizon',6.75,2,64,50,'native_bizon_shoot']],
 [['scarh',16,5,20,58,'m7_shoot'],['arx',13.5,3,30,42,'native_arx_shoot'],['p90',10.125,2,50,40,'native_p90_shoot']],
 [['scarh_stripper',20,4,20,83,'scarh_shoot'],['mp5k_relay',13.5,2,30,40,'p90_shoot'],['ump45',17.5,3,35,72,'vector_shoot']],
 [['ak47_commander',27,2,30,40,'akm_constellation_shoot'],['vector',24,2,50,36,'prism_m7_shoot']]
];
const armorPools=[['vest_light'],['bdu_woodland_top','hazmat_top'],['jpc_2','police_vest'],['ala_spc','assault_vest'],['killa_6b13','mlt_hg2']];
const genes={crit:.02,light:.025,heavy:.02,melee:.04,hp:12,dr:.025,regen:1};
export function botLoadout(team,index,matchId,rank=0){
 let seed=2166136261;
 for(const c of String(matchId))seed=Math.imul(seed^c.charCodeAt(0),16777619);
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}

 // Keep respawns reproducible without copying the other team's gear.
 for(const c of team)seed=Math.imul(seed^c.charCodeAt(0),16777619);

 // Draw all seats before the individual roll so respawns and later bot fills agree.
 const roles=[],weights={anchor:20,strafe:25,shield:15,rush:15,support:15,solo:10};
 if(rank<2)delete weights.shield;
 for(let seat=0;seat<4;seat++){
  const choices=Object.keys(weights).filter(k=>roles.filter(r=>r===k).length<(k==='shield'?1:2));
  let roll=random()*choices.reduce((n,k)=>n+weights[k],0);
  roles.push(choices.find(k=>(roll-=weights[k])<0));
 }
 const role=roles[index],secondary=roles.findIndex(r=>r==='support')>=0?roles.indexOf('support'):roles.findIndex(r=>r!=='shield');
 seed^=Math.imul(index+1,0x9e3779b9);
 const pick=arr=>arr[Math.floor(random()*arr.length)];
 // Green pieces in the current pack occupy the head slot only.
 const head=rank===1?'test_gun:armor_'+pick(['goggles_black','gasmask','analyzer']):'';
 const [id,damage,interval,magazine,reload,sound]=pick(equipment[rank]);
 const armor='test_gun:armor_'+pick(armorPools[rank]);
 const levels={},tags=[];
 const order=['light','hp','dr','crit','regen','heavy','melee'];
 const points=[0,3,6,10,14][rank];
 for(const [key,step] of Object.entries(genes)){
  levels[key]=Number(order.indexOf(key)<points)+Number(order.indexOf(key)+7<points);
  if(!levels[key])continue;
  tags.push('gene:'+key+':'+Number((step*levels[key]).toFixed(3)));
 }
 return {gun:'test_gun:'+id,armor,head,role,secondary:rank>=2&&index===secondary?'test_gun:m79':'',shield:role==='shield'?'test_gun:'+pick(['riot_shield','flash_shield']):'',
  damage,interval,magazine,reload,range:role==='anchor'?(rank===0?40:48):38,sound:'test_gun.'+sound,tags,levels,
  healthBonus:(role==='shield'?[0,0,220,316,444]:[20,36,172,268,396])[rank]+levels.hp*genes.hp,regen:levels.regen};
}
