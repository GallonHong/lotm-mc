// Coordinates match tools/build_alliance_finale.py. All paths are walkable at y=1.
function map(template, key, cp, sp, entryX, entryZ, timeoutTicks, description) {
 Object.assign(template, {
  description, timeoutTicks, requireApocalypseMobs:true,
  structureSize:{x:120,y:26,z:120},
  arenaBounds:{min:{x:-2,y:-4,z:-2},max:{x:121,y:36,z:121}},
  platform:{min:{x:-1,z:-1},max:{x:120,z:120},block:"minecraft:gray_concrete"},
  entryOffset:{x:entryX,y:1,z:entryZ}, structures:Array.from({length:9},(_,i)=>({
   id:key+"_"+i,structureId:"daily_dungeon:finale/"+key+"_"+i,
   offset:{x:i%3*40,y:0,z:Math.floor(i/3)*40},size:{x:40,y:26,z:40}
  })),checkpoints:[],spawnPoints:[],stages:[]
 });
 let chapter=1;
 const add=(type,name,data)=>template.stages.push({type,name,chapter,...data});
 const mark=(name,x,z,r=3)=>{
  const id=key+"_p"+template.checkpoints.length;
  template.checkpoints.push(cp(id,name,x,z,r));
  return id;
 };
 const spawn=(x,z)=>{
  const id=key+"_s"+template.spawnPoints.length;
  template.spawnPoints.push(sp(id,x,z));
  return id;
 };
 const group=([mobKey,count,x,z])=>({mobKey,count,spawnPoint:spawn(x,z)});
 return {
  act:n=>{chapter=n;},
  clue:(name,x,z,text)=>({name,checkpoint:mark(name,x,z),text}),
  go:(name,x,z,hint,extra={})=>add("checkpoint",name,{checkpoint:mark(name,x,z),hint,...extra}),
  read:(name,x,z,text,prop="file",extra={})=>add("inspect",name,{checkpoint:mark(name,x,z),text,prop,hint:name,...extra}),
  cut:(name,messages,shots,sound,extra={})=>add("briefing",name,{messages,shots,sound,durationTicks:Math.max(85,messages.length*69),...extra}),
  fight:(name,...groups)=>add("eliminate",name,{groups:groups.map(group),hint:"清除附近威胁"}),
  boss:(name,bossKey,hp,x,z,extra={})=>add("boss",name,{groups:[{bossKey,hp,label:name,count:1,spawnPoint:spawn(x,z)}],hint:"击败"+name,...extra}),
  hold:(name,x,z,waves)=>add("defend",name,{hint:"守住"+name,defensePoint:spawn(x,z),defenseLeashRadius:18,durationTicks:waves.length*330,waves:waves.map((w,i)=>({atTicks:i*330,groups:w.map(group)}))})
 };
}

export function buildFinale(templates,{cp,sp}) {
 broadcast(map(templates.siren_blackout,"city",cp,sp,10,16,48000,
  "第三搜救队的呼救每隔七秒重播。沿六分街追查信号，找出藏在浓雾里的发声者。建议高强化传说或神话装备。"));
 blackbox(map(templates.mutation_gauntlet,"lab",cp,sp,12,14,84000,
  "五幕长篇 · 推荐四人神话装备。循失声城区留下的编号进入雪山实验场，识破记忆回放，关闭收容系统并带回第七号档案。"));
}

function broadcast({act,go,cut,read,clue,fight,hold,boss}) {
 cut("七秒钟的求救",["§b第三搜救队§f　我们发现了幸存者……请求支援。","§b调度员林岚§f　收到了吗？每七秒一次，连咳嗽声都一样。"],
  [[9,5,13,40,4,20],[34,3,17,40,6,20]],"random.click");
 read("翻看路口的寻人启事",19,19,"寻人。男，八岁，背蓝书包。若有人在广播里叫他的名字，请拔掉喇叭的线。","notice");
 go("沿黄线前往巡警岗",34,16,"沿街寻找挂有双喇叭的灯杆。",{optional:clue("蓝书包",25,11,"书包内的纸条写着『妈妈，喇叭叫错了我的小名。』")});
 read("调取巡警最后的值班记录",39,22,"21:03 来电的孩子已送往灰港。21:10 他的声音仍在从整条街的喇叭里传出来。","console");
 act(2);
 fight("被声音引来的感染者",["runner",6,48,16],["spitter",3,54,12]);
 read("接通第一段广播线路",55,19,"城区共有五组扬声器。总线断开后，最后仍在发声的位置就是信号源。","console");
 hold("巡警岗供电箱",55,16,[[["basic",5,66,16],["hunter",2,45,14]],[["charger",3,68,14],["spitter",3,47,18]]]);
 go("赶往东街的第二组喇叭",79,16,"确认前方的回声。");
 cut("一盏接着一盏",["§7街灯从西向东熄灭。","§e你§f　这声音……曙光谷那场雾里也有。"],
  [[70,3,15,82,6,20],[90,5,15,40,5,20],[100,4,23,99,4,44]],"daily.valley_siren",{effect:"fog",cue:"blackout"});
 act(3);
 go("沿东街向南，穿过白雾",99,35,"沿路面黄线走到十字路口。",{effect:"fog"});
 read("收听散落的帝国电台",94,46,"『这里是东街巡逻队。那个东西比屋顶还高。它在重复我们的撤退命令……』","console",{effect:"fog"});
 cut("逆行",["§c帝国巡逻兵§f　跑！别等车了！","§7浓雾里传来另一句完全相同的命令。"],
  [[99,3,42,96,2,52],[95,2,51,82,2,52]],"mob.zombie.say",{cue:"flee",effect:"fog"});
 fight("穿过失联车队",["heavy",3,82,52],["runner",6,79,54]);
 read("拔下第三路保险",85,49,"这一路早就烧断了。铜线上的灰尘一点都没动。","console");
 act(4);
 go("抵达中央十字路口",65,52,"跟随电缆向西。",{optional:clue("巡逻兵的笔记",73,46,"『命令是往东走。可我听见的是我母亲，她叫我回家。』")});
 boss("天台坠客","mutant_skeleton",4500,52,52);
 read("切断第四组扬声器",41,50,"线路已断开。第五组传回一条新录音，内容正是刚才的战斗。","console");
 go("寻找西侧广播塔",16,63,"在路口左转，去红色灯塔附近。");
 fight("广播塔外围",["shrieker",2,16,74],["hunter",5,12,76]);
 act(5);
 read("将广播切换到监听模式",23,80,"总控台显示所有频道都已静默。露天广场方向的声压却在持续上升。","console");
 hold("广播塔",18,80,[[["runner",5,14,91],["heavy",2,17,68]],[["hunter",4,29,82],["charger",3,16,92]]]);
 cut("第五盏灯",["§b林岚§f　所有线路都断了。你们刚才说什么？","§e你§f　我们一直没说话。"],
  [[17,3,76,24,6,81],[19,5,89,48,3,94]],"daily.valley_siren",{effect:"fog",cue:"lastLight"});
 go("穿过废车，抵达广场",51,94,"进入空旷地带，寻找声源。",{effect:"fog"});
 cut("站在楼群之间",["§7对讲机忽然响起你自己的声音。","§7『我们一直没说话。』"],
  [[55,2,94,78,3,94],[67,3,90,80,13,94]],"daily.valley_siren",{effect:"fog"});
 act(6);
 boss("警笛头 · 最后广播","siren_head",9500,78,94,{cue:"feedback",hint:"消灭声源，避开出现音波的地面。"});
 read("回收广场上的记录器",84,99,"帝国密电　BLACKBOX-07 收容失败。封闭雪山入口。严禁接收任何来自实验场的广播。","file");
 go("登上东侧接驳点",104,94,"带着记录器撤离。");
 cut("第八秒",["§b林岚§f　已经八秒了。","§7这一次，电台终于安静下来。"],
  [[103,3,90,79,2,94],[88,6,94,56,3,94]],"random.orb");
}

function blackbox({act,go,cut,read,clue,fight,hold,boss}) {
 // I. A message with no return address
 cut("禁止进入",["§7快乐101 · 出发前一小时","§b档案线人§f　失声城区那段录音有个尾音。放慢以后，能听见一个人在报工号。"],
  [[8,4,10,23,2,14],[18,2,14,25,2,9]],"random.click");
 read("接收线人的密封档案",16,17,"鉴定报告　尾音是零、七。七年前，雪山前哨的最后一笔补给也签了这个号码。","file",{speaker:"档案线人"});
 cut("雪线以北",["§b林岚§f　正常车程要四小时。过去以后，别关电台。","§7四小时后，车在雪线前熄了火。"],
  [[12,4,14,33,2,14],[26,3,13,40,5,14],[39,2,16,64,4,14]],"random.anvil_land",{cue:"truck"});
 go("穿过第一道检查门",43,14,"沿雪地公路向东，寻找前哨。",{effect:"cold",optional:clue("前哨信封",32,19,"信上写着『小满，叔叔答应你的墨镜，回城再给你。』")});
 read("查看前哨的禁入令",48,18,"所有车辆熄火。有人在积雪下听见门铃声时，立即退回检查门。严禁开门。","notice");
 fight("雪地下的敲门声",["runner",6,58,14],["hunter",3,63,17]);
 read("接入联盟调查队频道",66,12,"你们前面是实验场的外门。我们的脚印到这里就断了。要是再听见这段话，记下日期。","console",{speaker:"调查队长"});
 go("通过失联前哨",79,14,"检查第二道门后的车队。",{effect:"cold"});
 fight("最后一班岗",["imperial_soldier",4,91,14],["imperial_captain",1,94,17]);
 read("取下车队的配电钥匙",96,19,"车队日志　我已经第五次把同一辆车开到这里了。这次，我把钥匙留给后面的人。");
 go("进入雪山封锁线",100,28,"转向南，从黄黑色门框下通过。");
 // II. The infirmary kept its own calendar
 act(2);
 read("合上备用电源",105,34,"供电中断 2,556 天。当前日程已恢复。早安，各位研究员。今天是实验开始后的第一天。","console",{effect:"dark"});
 cut("早安，第一天",["§7一排培养舱接连亮起，玻璃上全是掌印。","§7掌印在里面。"],
  [[103,3,37,99,3,30],[97,2,43,99,3,50]],"random.door_open");
 hold("备用电源",98,41,[[["mutant",3,90,40],["basic",4,108,39]],[["hunter",4,108,44],["spitter",3,89,42]]]);
 go("调查宿舍区",81,41,"沿青色标线向西，搜索研究员宿舍。",{optional:clue("磨损的床头",82,31,"栏杆上七排刻痕。每一排最后一道，都被人用指甲刮去了。")});
 read("翻阅床头的换班表",72,33,"今天，程医生休假。明天，程医生休假。后天，程医生负责把前两天的记录撕掉。");
 read("核对实验记录",67,46,"每次重启，舱内人员都能准确复述昨天的广播。我们只在第一天播放过一次。","console");
 fight("打破培养舱的东西",["heavy",3,57,41],["charger",4,52,43]);
 read("释放隔离室内的研究员",49,45,"我是程洵。别信广播，我在这里待了七年。去西门，我带你们走回忆廊。","console",{speaker:"程洵"});
 cut("从里面反锁",["§e你§f　为什么把自己锁起来？","§b程洵§f　外面的我一直敲门，让我放他进来。"],
  [[51,2,40,49,2,45],[46,3,44,36,2,41]],"random.door_close");
 go("检查西区收容舱",35,41,"沿青线穿过玻璃隔断。");
 boss("脱壳的看守","mutant_iron_golem",5000,22,41);
 read("让程洵打开回忆廊",15,49,"要是进去以后见到一个熟人，先想想你最后一次见他的样子。记忆会把最痛的一刻改掉。","console",{speaker:"程洵"});
 // III. The road in Dawn Valley
 act(3);
 go("通过记忆闸门",16,60,"穿过暖色灯光下的隔离门。",{effect:"dark"});
 cut("旧路",["§7你认得路中央的黄线。","§7再往前，就是那间无人应答的诊所。"],
  [[16,2,66,43,3,56],[30,4,63,43,5,56]],"random.orb");
 read("认出诊所门前的告示",39,58,"最后一班车已发。请尚未撤离的人往电台方向走。纸背写着『小满，记得牵紧爸爸的手。』","notice");
 go("走回电台街",52,66,"顺着路灯走向闸门。",{optional:clue("被水泡过的饭票",49,72,"快乐101食堂，两人份。票根上写着『回去请你吃饭。』")});
 cut("你迟到了",["§6陆远§f　怎么这么慢？","§e你§f　陆远？你怎么会在这里……","§6陆远§f　这次别走了，留下来陪我吧。"],
  [[54,2,67,60,2,66],[61.7,2.6,65,60,2.5,66],[58,2,66,72,5,56]],"random.click",{cue:"memory"});
 read("核对闸门旁的搜救记录",61,72,"搜救员陆远，墨镜已交给最后一名撤离者。镜腿上缠有白胶布。面前的人没有戴墨镜，他又是从哪里来的？");
 fight("最后一次并肩",["runner",6,72,68],["mutant",4,75,64]);
 hold("记忆中的电台",73,66,[[["heavy",2,84,66],["runner",5,61,66]],[["shrieker",2,84,65],["hunter",4,64,67]]]);
 read("检查路边的回放设备",82,61,"七号记忆已结束。无法还原闸门关闭后的场景。要让他开口说话，只能借用你的声音。","console");
 cut("告别第二次",["§6陆远§f　快走！","§7这句没有回声。","§b程洵§f　我没按播放键。"],
  [[79,3,62,74,6,56],[83,2,66,60,2,66],[89,3,65,101,4,77]],"daily.valley_gate_fall",{cue:"rupture"});
 go("离开回忆廊",99,70,"向南穿过第二道黄门。",{effect:"dark"});
 read("终止第七号回放",104,78,"回放已终止。实验区还检测到一个观察者。编号与正在读取的样本相同。","console");
 // IV. Three systems, two distinct keepers
 act(4);
 cut("封锁令",["§c帝国广播§f　全部销毁。包括来接应的研究人员。","§b程洵§f　他们也听到那句话了。"],
  [[101,4,87,99,3,81],[97,3,88,102,2,99]],"random.anvil_land");
 fight("截住清场小队",["imperial_soldier",5,97,95],["imperial_captain",2,104,98]);
 read("关闭一号供氧阀",110,103,"供氧中断。培养舱仍在呼吸。二号冷却管正从里面结霜。","console");
 go("回到东侧培养池",98,97,"注意头顶的裂隙。");
 boss("空间撕裂者","mutant_enderman",7000,93,96);
 read("解锁二号检修门",87,94,"冷却泵位于红色门框另一侧。备用开关接在中间的圆环上。","console");
 go("穿过红色门框",72,96,"进入中央反应堆。",{optional:clue("程洵的工牌",77,84,"照片下的职位没有被刮干净，仍能读出『记忆项目负责人』。")});
 read("切断二号冷却泵",67,90,"冷却回路已断开。请在泵体完全停转前保持周边畅通。","console");
 hold("中央反应堆",67,96,[[["runner",6,59,96],["spitter",3,75,96]],[["heavy",3,67,105],["hunter",4,66,86]]]);
 boss("寄生的监工","mutant_lobber",6000,69,101);
 read("质询程洵",61,100,"我负责记录回忆。起初，我们想让家属再见死者一次。后来母体学会了应答。第一声『爸爸』，是我教的。","file",{speaker:"程洵"});
 read("拆除三号信号桥",56,92,"外部广播通道已关闭。最后一次外发记录为『我们发现了幸存者……请求支援。』","console");
 cut("收容失效",["§b林岚§f　我们截到了上千个人的呼救。","§7走廊尽头，所有声音同时停了。"],
  [[59,3,94,47,3,81],[54,2,96,36,2,96]],"daily.valley_siren",{effect:"dark"});
 // V. The source and the way out
 act(5);
 go("进入母体培养室",45,96,"在红圈外集合。");
 read("开启观察窗",39,104,"母体靠回声确认位置。地板泛红时迅速离开原地。生命垂危时，它会让整片区域一起塌陷。","notice");
 cut("零号醒了",["§b程洵§f　它在等你说第一句话。","§e你§f　结束吧。"],
  [[40,4,102,30,2,96],[36,2,96,24,3,96]],"mob.zombie.say");
 boss("Ω-01 · 原初母体","broodmother",22000,27,96,{cue:"omega",hint:"避开红圈。破坏护盾后集中攻击母体。"});
 read("取回零号存储片",21,101,"已解锁七号记录。紧急出口在西侧黄门，剩余电量只能再开一次。","console");
 cut("最后一次开门",["§b程洵§f　出口在左边。快！","§7备用电源开始倒计时。"],
  [[22,3,96,10,3,84],[10,2,91,9,3,83]],"random.anvil_land",{cue:"collapse"});
 go("奔向紧急出口",9,83,"沿西墙穿过黄门。",{cue:"escape"});
 read("上传第七号档案",10,80,"档案已上传至快乐101。正在核验生命体征……信号源位于曙光谷。","console");
 cut("未结束的编号",["§7BLACKBOX-07　陆远　联盟搜救队","§7实验状态　中止　　最后记录　曙光谷","§e生命体征　未知","§7电台里传来两下轻轻的敲击声。"],
  [[9,3,86,28,2,96],[13,2,83,9,2,80],[12,5,80,9,2,81]],"random.click",{cue:"knock"});
}

function attempt(action){try{return action();}catch{}}
function sound(ctx,id,pitch=1) {
 for(const p of ctx.players)attempt(()=>p.playSound(id,{volume:.9,pitch}));
}
function tell(ctx,text){
 for(const p of ctx.players)attempt(()=>p.onScreenDisplay.setActionBar(text));
}
function actor(ctx,type,pos){
 const e=attempt(()=>ctx.dimension.spawnEntity("daily:"+type,pos));
 if(!e)return;
 ctx.instance.stageData.records.push({actor:e,pos,s:{},done:true});
 attempt(()=>{e.addTag(ctx.instance.tag);e.addTag("daily_dungeon_entity");});
 return e;
}
function frame(ctx){
 const {stage:s,instance:i,elapsed:t,point,dimension}=ctx,d=i.stageData;
 const progress=Math.min(1,t/s.durationTicks);
 if(s.cue==="blackout" || s.cue==="lastLight"){
  const lamps=s.cue==="blackout"?[[40,7,20],[82,7,20],[86,7,48],[40,7,48],
   ...[9,23,45,59].flatMap(z=>[7,29,51,73,95,112].map(x=>[x,5,z]))]:[[24,7,81]];
  d.darkened??=0;
  const before=d.darkened;
  while(d.darkened<lamps.length && d.darkened<=progress*lamps.length*1.4){
   const cell=point(...lamps[d.darkened++]);
   attempt(()=>{
    const b=dimension.getBlock(cell);
    if(b?.typeId==="minecraft:sea_lantern"){i.remember?.(b);b.setType("minecraft:black_concrete");}
   });
  }
  if(d.darkened>before)sound(ctx,"random.click",.6);
 }else if(s.cue==="flee" || s.cue==="truck"){
  const truck=s.cue==="truck";
  d.extras??=Array.from({length:truck?1:3},(_,j)=>{
   const pos=truck?point(20,1,14):point(82-j*2,1,51+j);
   return actor(ctx,truck?"school_truck":"archive_deserter",pos);
  });
  d.extras.forEach((e,j)=>{
   if(!e)return;
   const pos=truck?point(20+progress*17,1,14):point(82-j*2+progress*22,1,51+j*1.35);
   const rec=d.records.find(r=>r.actor===e);
   if(rec)rec.pos=pos;
   attempt(()=>e.teleport(pos,{facingLocation:{...pos,x:pos.x+4}}));
  });
 }else if(s.cue==="memory" && !d.apparition){
  d.apparition=true;
  const ghost=actor(ctx,"valley_luyuan",point(60,1,66));
  attempt(()=>{ghost.nameTag="§6陆远";ghost.setProperty("daily:gift",2);});
  for(const p of ctx.players)attempt(()=>{
   const bag=p.getComponent("minecraft:inventory")?.container;
   const id="test_gun:armor_fraternity";
   let found=p.getComponent("minecraft:equippable")?.getEquipment("Head")?.typeId===id;
   for(let n=0;!found&&n<(bag?.size||0);n++)found=bag.getItem(n)?.typeId===id;
   if(found)p.onScreenDisplay.setActionBar("§e陆远交给你的墨镜忽然热了起来。");
  });
 }else if(s.cue==="rupture" || s.cue==="collapse"){
  if(progress>.45 && !d.flash){
   d.flash=true;
   sound(ctx,"random.explode",.78);
   for(const p of ctx.players)attempt(()=>p.runCommand("camera @s fade time 0.1 0.2 0.6 color 218 232 245"));
  }
 }else if(s.cue==="knock" && progress>.77 && (d.knocks||0)<2 && (d.nextKnock||0)<=t){
  d.knocks=(d.knocks||0)+1;d.nextKnock=t+14;sound(ctx,"random.door_close",.54);
 }
}

function circle(ctx,center,radius){
 for(let n=0;n<12;n++){
  const angle=n*Math.PI/6;
  attempt(()=>ctx.dimension.spawnParticle("minecraft:basic_flame_particle",{
   x:center.x+Math.cos(angle)*radius,y:center.y+.12,z:center.z+Math.sin(angle)*radius
  }));
 }
}
function blast(ctx,period,amount,spread){
 const d=ctx.instance.stageData,t=ctx.elapsed;
 if(!d.zones && t>=(d.pulseAt??80)){
  const ordered=ctx.players, n=d.round??0;
  d.round=n+1;
  d.zones=Array.from({length:Math.min(ordered.length,spread)},(_,k)=>({...ordered[(n+k)%ordered.length].location}));
  d.due=t+40;
  sound(ctx,"random.anvil_land",.65);
 }
 if(!d.zones)return;
 if(t<d.due){
  d.zones.forEach(a=>circle(ctx,a,3.5));
  tell(ctx,"§c回声即将落下，离开火圈！");
  return;
 }
 for(const pos of d.zones)attempt(()=>ctx.dimension.spawnParticle("minecraft:huge_explosion_emitter",pos));
 sound(ctx,"random.explode",.8);
 for(const p of ctx.players)if(d.zones.some(a=>Math.hypot(a.x-p.location.x,a.z-p.location.z)<3.5 && Math.abs(a.y-p.location.y)<4))
  attempt(()=>p.applyDamage(amount));
 d.zones=null;d.pulseAt=t+period;
}

function omega(ctx){
 const {instance:i,elapsed:t,point}=ctx,d=i.stageData;
 const mother=ctx.enemies().find(e=>e.typeId==="apoc:infected_broodmother");
 if(!mother)return;
 const health=attempt(()=>mother.getComponent("minecraft:health"));
 if(!health?.effectiveMax)return;
 const ratio=health.currentValue/health.effectiveMax;
 const phase=ratio>.7?1:ratio>.4?2:ratio>.15?3:4;
 if(phase>(d.phase||0)){
  d.phase=phase;
  sound(ctx,"mob.enderdragon.growl",.9);
  if(phase===2){
   d.shieldEnd=t+320;
   d.pads=[point(20.5,1,87.5),point(38.5,1,105.5)];
  }
  if(phase>=3){
   d.pads=[];
   for(const p of ctx.players)attempt(()=>p.addEffect("darkness",55,{showParticles:false}));
  }
  if(phase===4)d.fall=t+600;
 }
 if(d.pads?.length && t<d.shieldEnd){
  // Resistance expires on its own even if the party disconnects during this phase.
  attempt(()=>mother.addEffect("resistance",16,{amplifier:3,showParticles:false}));
  d.pads=d.pads.filter(pos=>{
   if(ctx.players.some(p=>Math.hypot(p.location.x-pos.x,p.location.z-pos.z)<2.5)){
    sound(ctx,"random.orb");
    return false;
   }
   attempt(()=>ctx.dimension.spawnParticle("daily_events:objective_beacon",pos));
   return true;
  });
  tell(ctx,"§b护盾 · 踩亮两处地灯  "+(2-d.pads.length)+"/2  "+Math.ceil((d.shieldEnd-t)/20)+"秒");
  return;
 }
 if(phase===3 && t>=(d.nextEcho||0)){
  d.nextEcho=t+240;
  for(const p of ctx.players)attempt(()=>p.addEffect("darkness",45,{showParticles:false}));
  sound(ctx,"daily.valley_siren",.75);
  tell(ctx,"§7回忆廊 · 你听见陆远在叫你的名字。");
 }
 if(phase===4){
  const left=Math.ceil((d.fall-t)/20);
  tell(ctx,left>0?"§c全区塌陷倒计时 "+left+" 秒":"§c培养室崩塌 · 迅速击败母体");
  if(left<=0 && t>=(d.rubble||0)){
   d.rubble=t+50;
   for(const p of ctx.players)attempt(()=>p.applyDamage(2));
  }
 }
 blast(ctx,[0,135,110,85,55][phase],phase===4?6:4,phase>=3?2:1);
}

export function finaleTick(ctx){
 const {stage:s,instance:i,elapsed:t}=ctx;
 if(s.type==="briefing" && s.cue)frame(ctx);
 if(s.cue==="omega")omega(ctx);
 if(s.cue==="feedback")blast(ctx,120,4,1);
 if(s.cue==="escape"){
  const left=Math.max(0,Math.ceil((400-t)/20));
  tell(ctx,"§c逃离坍塌区 · "+left+" 秒");
  if(!left && t>=(i.stageData.shock||0)){
   i.stageData.shock=t+60;
   sound(ctx,"random.explode",.64);
   for(const p of ctx.players)attempt(()=>p.applyDamage(2));
  }
 }
}
