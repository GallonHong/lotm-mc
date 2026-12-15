// Templates are assembled before the manager freezes its registry. No timers or global weather.
function map(key) {
 return {
  structureSize:{x:64,y:16,z:96}, entryOffset:{x:32.5,y:1,z:5.5},
  arenaBounds:{min:{x:-2,y:-4,z:-2},max:{x:65,y:22,z:97}},
  platform:{min:{x:-1,z:-1},max:{x:64,z:96},block:"minecraft:stone_bricks"},
  structures:Array.from({length:6},(_,i)=>({
   id:key+"_"+i, structureId:"daily_dungeon:middle/"+key+"_0"+i,
   offset:{x:(i%2)*32,y:0,z:Math.floor(i/2)*32},size:{x:32,y:16,z:32}
  }))
 };
}
const cut=(chapter,name,sound,messages,shots,extra={})=>({
 type:"briefing",chapter,name,sound,messages,shots,durationTicks:Math.max(80,messages.length*68),...extra
});
const inspect=(chapter,name,checkpoint,text,prop="notice",extra={})=>({
 type:"inspect",chapter,name,checkpoint,text,prop,hint:name,sound:prop==="console"?"random.lever_click":"item.book.page_turn",...extra
});
const walk=(chapter,name,checkpoint,hint,extra={})=>({type:"checkpoint",chapter,name,checkpoint,hint,...extra});
const mob=(mobKey,count,spawnPoint)=>({mobKey,count,spawnPoint});
const boss=(chapter,label,bossKey,spawnPoint,hp,hint,extra={})=>({
 type:"boss",chapter,name:label,groups:[{bossKey,count:1,spawnPoint,hp,label}],hint,sound:"mob.warden.heartbeat",...extra
});
const leave=(chapter)=>walk(chapter,"撤离信号","exit","进入南端黄色撤离圈，与联盟会合。",{sound:"note.bit"});
const scene=(id,route,routeWaves,reuseEscort=false)=>({
 chapter:3,type:"route",name:id,route,routeWaves,escortEntity:"daily:storm_doctor",escortSpawnPoint:reuseEscort?"shelter":"doctor",reuseEscort,
 hint:"护送周医生沿黄线前进。留在他身边可恢复生命。",sound:"ambient.weather.rain",effect:"cold"
});

export function buildMiddle(templates,{cp,sp}) {
 const exit=()=>cp("exit","撤离信标",32,89,4);
 Object.assign(templates.storm_rescue,{
  ...map("rain"), description:"雷暴切断了隔离楼的电力。寻回周医生，决定是否绕行东病房，再一起穿过积水的长街。",
  checkpoints:[cp("board","门诊分诊牌",31,10,3),cp("pharmacy","西药房冷柜",10,17,3),
   cp("nurse","东翼呼叫铃",52,18,3),cp("consult","隔离病房",35,22,3),
   cp("gate","红十字门廊",32,30,4),cp("roof","蓝顶雨棚",32,48,4),
   cp("road","救援车道",32,61,4),cp("flare","信标路口",32,72,4),exit()],
  spawnPoints:[sp("ward",32,21),sp("doctor",32.5,22.5),sp("shelter",32.5,48.5),sp("street",32,39),sp("south",32,56),
   sp("lane",32,68),sp("end",32,81)],
  stages:[
   cut(1,"停电前的来电","ambient.weather.thunder",["§b周医生§f  冷柜只剩两分钟的电。先拿走样本，我在南门等你。","§7话筒里传来三声短铃。值班台上，东翼的红灯还亮着。"],[[35,3,7,30,2,12],[33,4,18,32,5,27]]),
   inspect(1,"看分诊牌，确认冷柜位置","board","西药房保管蓝色冷柜。东翼呼叫铃尚未复位。暴雨时请沿中央黄线，至蓝棚下等待救援。"),
   inspect(1,"到西药房取样本","pharmacy","冷柜底下压着一件雨衣。袖口绣着两个字，周岚。","file",{optional:{name:"回应东翼呼叫铃",speaker:"值班护士",checkpoint:"nurse",text:"谢谢你来找我。带上柜子里的保温毯，别让周医生在外面淋太久。我从北边的安全通道出去。"},hint:"先去东翼回应呼叫铃可救护士，再到西翼取样本。"}),
   {type:"eliminate",chapter:2,name:"门后的拖行声",sound:"random.glass",groups:[mob("basic",5,"ward"),mob("hunter",1,"ward")],hint:"返回分诊厅，清除南门的感染者。"},
   inspect(2,"与周医生会合","consult","样本怕热，人怕冷。你拿好箱子，我带着急救包。听见三声短铃，就往我身边靠。","file",{speaker:"周医生"}),
   scene("雨线",["gate","roof"],[{routeIndex:0,groups:[mob("runner",4,"street")]},{routeIndex:1,groups:[mob("basic",5,"south"),mob("hunter",1,"south")]}]),
   {chapter:3,type:"disaster",name:"蓝棚避雨",disasterId:"lightning",difficulty:2,durationTicks:300,effect:"cold",sound:"ambient.weather.thunder",hint:"留在蓝色雨棚下，靠近医生取暖。",messages:["§b周医生§f  你的手在发抖。别急，先缓口气。"]},
   scene("三声短铃",["road","flare"],[{routeIndex:0,groups:[mob("imperial_soldier",4,"lane")]},{routeIndex:1,groups:[mob("runner",4,"end")]}],true),
   {type:"eliminate",chapter:3,name:"最后一道警戒线",hint:"清除信标附近的追兵。",groups:[mob("heavy",2,"end")]},
   cut(4,"倾斜的路灯","ambient.weather.thunder",["§b周医生§f  那东西背上的病号牌……是昨天来献血的那个孩子。"],[[26,3,68,32,1,78],[37,2,75,32,3,81]]),
   boss(4,"黑雨携带者","tyrant","end",2100,"守住接应点，击败黑雨携带者。"),
   cut(4,"尚有回音","note.bit",["§b周医生§f  箱子给我。你听，北门也回了三声。"],[[36,3,84,32,1,89],[28,5,91,32,2,70]]),
   leave(4)
  ]
 });
 Object.assign(templates.fogbound_hospital,{
  ...map("fog"), description:"一所只有三层的医院从四楼打来电话。记住值班规则，辨认雾中的引路人，带回零号病历。",
  checkpoints:[cp("rules","夜班守则",29,8,3),cp("log","西翼夜班簿",18,21,3),cp("yellow","黄色墙纸",45,21,3),
   cp("switch","蓝灯总闸",25,39,3),cp("court","旧隔离门",32,47,4),cp("drawer","零号病历",39,63,3),cp("cell","无面病区",32,69,4),exit()],
  spawnPoints:[sp("mist",32,57),sp("patient",32,79)],
  stages:[
   cut(1,"四楼来电","note.bit",["§7护士站  这里是四楼。麻烦替我去看看，三楼怎么又不见了？"],[[27,3,5,31,2,10],[32,2,11,32,2,27]],{effect:"fog"}),
   inspect(1,"阅读值班守则","rules","一、本院只有三层。二、听见熟人叫你，别走向他。三、熄灯后原地站定三秒。四、沿蓝线前往西翼。墙纸变黄时，立即回头。"),
   cut(2,"故人","mob.warden.heartbeat",["§6陆远§f  还愣着干什么？这边，跟我来。","§7那个人影没有脚步声。"],[[30,2,16,37,2,21],[36,2,18,39,2,21]],{middle:"ghost",effect:"fog"}),
   inspect(2,"向西找夜班簿，别跟着人影走","log","夜班簿上只有一行笔迹。每当灯灭一次，病房就多住进一个人。","file",{middle:"loop",effect:"fog",optional:{name:"查看东翼黄墙",checkpoint:"yellow",text:"墙纸背后是你自己刚写下的夜班记录。日期却在明天。"}}),
   {type:"custom",chapter:2,name:"熄灯查房",hint:"全队原地站定三秒，等查房的人走远。",effect:"dark",middle:"still",sound:"random.door_close"},
   inspect(3,"合上蓝线尽头的照明开关","switch","灯亮了。墙上的全院合照里，每个人的脸都被擦掉了。","console"),
   walk(3,"进入白雾隔离厅","court","沿蓝线穿过隔离门。",{effect:"fog"}),
   boss(3,"雾中的注视","fog_man","mist",2000,"击败雾中的人影。",{effect:"fog"}),
   inspect(4,"打开零号病历夹","drawer","患者入院时视力正常。第三日，所有探视者都说自己认得他，却没人能说出他的长相。","file"),
   walk(4,"抵达无面病区","cell","穿过最后一扇隔离门，注意地面的蓝线。"),
   boss(4,"零号病患","mutant_zombie","patient",3500,"每次灯灭，沿地面的蓝线辨认出口。",{middle:"flicker"}),
   cut(4,"最后一张床","random.door_close",["§7护士站  床位已经退了。那张合照……你还是别看了。"],[[31,3,82,23,2,74],[34,3,86,32,1,90]]),
   leave(4)
  ]
 });
 Object.assign(templates.redhorn_industrial,{
  ...map("forge"),description:"交班铃响了两次，门禁却多记了一名工人。找回夜班工牌，沿蹄印进入炼钢区，关停空转的生产线。",
  checkpoints:[cp("clock","打卡机",26,10,3),cp("locker","遗失的胸牌",14,12,3),cp("radio","传达室对讲机",47,11,3),
   cp("print","两行蹄印",32,28,3),cp("power","发电机",43,35,3),cp("bell","交班铃",32,61,4),
   cp("stop","总停开关",25,63,3),cp("door","铸造车间",32,69,4),exit()],
  spawnPoints:[sp("hunt",32,51),sp("steel",32,80),sp("mill",32,57)],
  stages:[
   cut(1,"第十三个人","hit.chain",["§7门禁  夜班十二人，到岗十三人。请多出的那一位重新打卡。"],[[29,3,5,26,2,10],[42,3,12,32,2,18]]),
   inspect(1,"检查打卡机","clock","最后两个工号完全一样。后一次打卡的人把机器按出了两道弧形凹痕。","console"),
   inspect(1,"搜索西侧更衣柜","locker","工牌上刻着一条提醒。听见自己的声音时，去敲南门的交班铃，它怕那个。","file",{optional:{name:"接听备用频道",checkpoint:"radio",text:"备用频道里，有人正重复你们刚才的脚步声。"}}),
   walk(2,"循着蹄印进入车间","print","跟着地上暗红色的印记，走到铜管下方。",{middle:"echo",sound:"step.gravel"}),
   inspect(2,"恢复发电机","power","电机刚启动，传达室里响起一声鸣笛。身后又传来一声，一模一样，近得多。","console",{middle:"echo"}),
   {chapter:2,type:"custom",name:"换班前十五秒",hint:"穿过闸口，赶到南侧黄灯下敲铃。迟到会短暂失明。",middle:"chase",checkpoint:"bell",sound:"mob.warden.heartbeat"},
   boss(3,"赤角猎手","goatman","hunt",2500,"转身迎战追来的赤角猎手。"),
   inspect(3,"切断生产线主电源","stop","主线路断开。铸造台却接入了另一个电源。屏幕上跳动的曲线像极了心电图。","console"),
   {chapter:3,type:"defend",name:"停炉倒计时",durationTicks:320,defensePoint:"mill",defenseLeashRadius:16,hint:"留在闸门旁，等待传送带停稳。",waves:[{atTicks:0,groups:[mob("runner",5,"hunt")]},{atTicks:160,groups:[mob("heavy",2,"hunt")]}]},
   walk(4,"进入铸造车间","door","越过橙色闸门，寻找心跳的源头。"),
   cut(4,"铁水沸腾","hit.chain",["§7厂内广播  十三号，请归还工作服。十三号，请归还……你的身体。"],[[28,3,69,21,2,78],[38,5,84,32,2,80]]),
   boss(4,"十三号钢铁巨像","mutant_iron_golem","steel",4200,"避开两侧熔槽，在铸造台前击败巨像。"),
   leave(4)
  ]
 });
 Object.assign(templates.drowned_pumpstation,{
  ...map("pump"),description:"地下百米传来海上求救信号。潜入沉船残骸旁寻找应答器，开启排水泵，再赶在倒灌前撤离。",
  checkpoints:[cp("gauge","入水说明",29,11,3),cp("deck","北检修梯",32,18,3,4),cp("dive","水下应答器",38,32,3,3),cp("valve","南侧排水阀",39,44,3),
   cp("basin","干池栅门",32,47,4),cp("plate","锈蚀铭牌",23,60,3),cp("engine","二号机组",41,63,3),
   cp("lower","调压室入口",32,70,4),exit()],
  spawnPoints:[sp("tank",32,56),sp("shaft",32,81),sp("sump",32,60)],
  stages:[
   cut(1,"深海频道","liquid.water",["§b水务站§f  是老客轮的遇险信号。可咱们脚下，连条地下河都没有。"],[[26,5,7,32,2,16],[31,7,23,24,4,30]],{middle:"flood"}),
   inspect(1,"读检修梯旁的告示","gauge","水下作业须知：沿中间台阶下水。金色底座标记应答器。缺氧时直接上浮，南北两端都有台阶。"),
   walk(1,"登上北检修梯","deck","沿正中的台阶上到池边。"),
   {type:"custom",chapter:2,name:"水下回应",middle:"dive",checkpoint:"dive",hint:"入水后向右前方游，到金色底座的亮灯旁潜行或下潜。",sound:"liquid.water"},
   inspect(2,"从南侧台阶上岸，开启排水阀","valve","应答器的记录始于四十年前。泵站建成，才不过七年。","console"),
   cut(2,"水线退去","liquid.water",["§7水面下面的敲击声停了。门的另一侧响起了同样的节拍。"],[[41,6,39,24,2,31],[30,3,43,32,1,53]],{middle:"drain"}),
   walk(3,"进入干池","basin","穿过绿色闸门，检查异响。"),
   boss(3,"深水回声","mutant_drowned","tank",3000,"阻止变异体靠近二号机组。"),
   inspect(3,"校准二号机组","engine","警告，出水管内压力持续升高。记录仪检测到第三次敲击，来源在管壁内部。","console",{optional:{name:"辨认船名",checkpoint:"plate",text:"锈蚀的铭牌上写着客轮的名字。原来整座泵站都用它的船板建成。"}}),
   {chapter:3,type:"eliminate",name:"破裂的管道",groups:[mob("spitter",3,"tank"),mob("runner",5,"sump")],sound:"random.glass",hint:"清理管道里涌出的感染者。"},
   walk(4,"抵达调压室","lower","沿铜管走向调压室。"),
   boss(4,"井底投掷者","mutant_lobber","shaft",4800,"穿过调压室，消灭阻塞泄压口的变异体。"),
   cut(4,"逆流","liquid.water",["§b水务站§f  一号池倒灌！往南走，别回头！"],[[34,7,40,24,2,31],[34,4,84,32,1,89]],{middle:"flood"}),
   leave(4)
  ]
 });
}

function near(player,pos,distance) {
 const p=player.location;
 return Math.hypot(p.x-pos.x,p.y-pos.y,p.z-pos.z)<=distance;
}
function sound(players,id,pitch=1) {
 for(const p of players)try{p.playSound(id,{volume:.65,pitch});}catch{}
}
function appearance(ctx) {
 const {instance,stage,dimension,point}=ctx;
 if(instance.apparitionKey!==instance.stageIndex) {
  try{instance.apparition?.remove();}catch{}
  instance.apparition=null;
  instance.apparitionKey=instance.stageIndex;
  if(["ghost","loop","chase"].includes(stage.middle)){
   const ghost=stage.middle!=="chase";
   try{
    const actor=dimension.spawnEntity(ghost?"daily:valley_luyuan":"daily:valley_extra",ghost?point(39,1,21):point(32,1,27));
    instance.apparition=actor;
    actor.addTag(instance.tag);actor.addTag("daily_dungeon_entity");
    actor.nameTag=ghost?"§7陆远":"§4十三号";
    actor.setRotation({x:0,y:ghost?90:0});
   }catch{}
  }
 }
}
function fillPool({point,dimension},minY,maxY,draining){
 const a=point(16,minY,19),b=point(47,maxY,41);
 try{dimension.runCommand(`fill ${a.x} ${a.y} ${a.z} ${b.x} ${b.y} ${b.z} ${draining?"air replace water":"water replace air"}`);}catch{}
}
export function middleTick(ctx){
 const {instance,stage,elapsed,players,point,next,dimension}=ctx;
 const data=instance.stageData;
 if(instance.templateId==="storm_rescue"&&instance.escortEntityId&&!stage.middle){
  if(elapsed>=(data.medicalAt||0)){
   data.medicalAt=elapsed+80;
   const doc=dimension.getEntities({tags:[instance.tag]}).find(e=>e.id===instance.escortEntityId);
   if(doc)try{doc.addEffect("resistance",100,{amplifier:4,showParticles:false});}catch{}
   if(doc)for(const p of players)if(near(p,doc.location,6))try{p.addEffect("regeneration",55,{amplifier:0,showParticles:true});}catch{}
  }
 }
 if(stage.middle||instance.apparition)appearance(ctx);
 switch(stage.middle){
  case "loop":
   for(const p of players)if(near(p,point(39,1,21),2.5)&&!(data.looped||=[]).includes(p.id)){
    try{
     p.teleport(point(32.5,1,15.5),{facingLocation:point(18,2,21)});
     p.playSound("random.fizz");data.looped.push(p.id);
    }catch{}
   }
   break;
  case "still":{
   const stable=players.length>0&&players.every(p=>data.positions?.[p.id]&&near(p,data.positions[p.id],.3));
   if(!stable){
    data.positions=Object.fromEntries(players.map(p=>[p.id,p.location]));
    data.stillAt=elapsed;
   }
   if(elapsed-data.stillAt>=60||elapsed>=300){sound(players,"random.door_open");next();}
   break;
  }
  case "flicker":
   if(elapsed%180<10){
    sound(players,"random.lever_click",.7);
    for(const p of players)try{p.addEffect("darkness",55,{showParticles:false});}catch{}
   }
   break;
  case "echo":
   if(!data.echoed&&players.length){
    data.echoed=true;
    const message="§7[对讲机] "+players[0].name+"：别去发电机那边，我已经回来了。";
    for(const p of players)try{p.onScreenDisplay.setActionBar(message);}catch{}
   }
   break;
  case "chase":{
   const bell=point(32,1,61);
   if(players.some(p=>near(p,bell,4))){sound(players,"note.bell");next();break;}
   const pos=point(32,1,Math.min(57,27+elapsed/10));
   try{instance.apparition?.teleport(pos,{facingLocation:bell});}catch{}
   if(elapsed%40<10)sound(players,"step.stone",.65);
   if(elapsed>=300&&!data.late){
    data.late=true;
    for(const p of players)try{p.addEffect("blindness",45,{showParticles:false});}catch{}
   }
   break;
  }
  case "flood":
   if(!data.filled){instance.rememberWater?.();fillPool(ctx,1,3,false);data.filled=true;}
   break;
  case "drain":{
   const layer=Math.max(1,3-Math.floor(elapsed/16));
   if(layer!==(data.layer??4)){fillPool(ctx,layer,(data.layer??4)-1,true);data.layer=layer;}
   break;
  }
  case "dive":{
   const goal=point(38.5,2.5,32.5);
   try{dimension.spawnParticle("minecraft:basic_bubble_particle",point(38.5,3.4,32.5));}catch{}
   if(players.some(p=>near(p,goal,2.8))){sound(players,"note.bit");next();}
   break;
  }
 }
}
