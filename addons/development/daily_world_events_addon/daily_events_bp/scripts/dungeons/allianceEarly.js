// Local positions are block centres. The map baker reserves each interaction bay at floor + 1.
function district(tile, x, z, checkpoints, spawns, chapters, {cp,sp}) {
 return {
  structureSize:{x:96,y:26,z:96},
  arenaBounds:{min:{x:-1,y:-3,z:-1},max:{x:96,y:31,z:96}},
  platform:{min:{x:0,z:0},max:{x:95,z:95},block:"minecraft:andesite"},
  entryOffset:{x:x+.5,y:1,z:z+.5},
  structures:Array.from({length:9},(_,i)=>({
   id:tile+"_"+i,structureId:"daily_dungeon:alliance_early/"+tile+"_"+i,
   offset:{x:(i%3)*32,y:0,z:Math.floor(i/3)*32},size:{x:32,y:26,z:32}
  })),
  checkpoints:checkpoints.map(([key,name,a,b,r=3])=>cp(key,name,a+.5,b+.5,r)),
  spawnPoints:spawns.map(([key,a,b])=>sp(key,a+.5,b+.5)),
  stages:chapters.flatMap((steps,index)=>steps.map(stage=>({...stage,chapter:index+1})))
 };
}
const scene=(name,shots,messages,sound,opts={})=>({type:"briefing",name,shots,messages,sound,durationTicks:Math.max(95,messages.length*75),...opts});
const read=(name,checkpoint,hint,text,prop="file",opts={})=>({type:"inspect",name,checkpoint,hint,text,prop,...opts});
const meet=(name,checkpoint,speaker,text,opts={})=>read(name,checkpoint,"与"+speaker+"交谈",text,"file",{speaker,...opts});
const walk=(name,checkpoint,hint,opts={})=>({type:"checkpoint",name,checkpoint,hint,...opts});
const pack=(mobKey,count,spawnPoint)=>({mobKey,count,spawnPoint});
const fight=(name,hint,...groups)=>({type:"eliminate",name,hint,groups});
const wave=(atTicks,...groups)=>({atTicks,groups});
const boss=(name,bossKey,hp,spawnPoint,hint,adds)=>({type:"boss",name,hint,groups:[{bossKey,hp,label:name,count:1,spawnPoint},adds]});
const custom=(name,checkpoint,hint,action,opts={})=>({type:"custom",name,checkpoint,hint,action,...opts});

export function buildEarly(templates,helpers) {
 Object.assign(templates.outpost_defense,{
  description:"港口还剩一辆巴士。找到被困住户，重新点亮码头，指挥守备队护送最后一班车。",
  ...district("harbor",44,7,[
   ["captain","警局前哨",34,16],["roster","楼道通知",35,31],["family","西楼住户",29,38],
   ["child","东楼女孩",66,39],["spare","码头值班室",19,54],["switch","街道总闸",31,59],
   ["radio","守备队频道",42,64],["pier","港口中继器",46,67,5],["exit","末班车门",67,81],
   ["ticket","末班车票",63,76]
  ],[["north",44,48],["east",62,66],["west",29,66],["south",44,82],["front",44,60]],[
   [
    scene("进港的最后一辆车",[[46,7,25,44,2,8],[49,4,10,33,2,16]],["§e灰港  23:46   §f末班车还有十七个空座。","§b守备队：§f还有两户没签字。我们得回头。"],"ambient.weather.thunder",{arrival:true}),
    meet("最后一班车","captain","守备队长","车已经到码头了。西楼墙上贴着住户名单，拿上它。东楼有个女孩一直不肯走。"),
    read("铅笔划过的名字","roster","查看西楼门外的撤离通知","铅笔把整张纸划得很黑。只有修表匠和 302 的孩子还没有打钩。背面印着「101开发区 · 三栋」。有人在下面添了一行「值班室还有人」。","notice")
   ],[
    meet("一块停摆的表","family","修表匠","开发区候车室那只钟是我装的。我能自己走，你先去东楼。她说要等一个戴墨镜的人，我劝不动。"),
    meet("墨镜叔叔","child","东楼女孩","姐姐许念在开发区等我。戴墨镜的叔叔说，港口的灯一亮就能上车。你会把灯点亮吗？"),
    read("第三盏灯","switch","检查总闸。可先到西侧值班室寻找值夜人","进线正常。重合闸完成。码头灯亮起，有人拉响了集合铃。","console",{sound:"random.orb",optional:{name:"西侧值夜人",checkpoint:"spare",text:"值夜人从桌下钻了出来，攥着一张皱巴巴的 101-073 车票，跟上了撤离队伍。"}}),
    fight("灯亮之后","清理通往码头的街道",pack("runner",3,"west"),pack("basic",5,"front"))
   ],[
    read("接入守备频道","radio","在黄线旁接通守备电台","两名守备员已到位。站在街口西侧，他们会向西集结。站在东侧则转守东路。","console"),
    walk("最后一条街","pier","进入中继器范围，带守备员保护港口"),
    {type:"defend",name:"过街的人群",hint:"守住十字路口，左右移动调动守备员",guards:true,durationTicks:720,defensePoint:"front",defenseLeashRadius:28,waves:[
     wave(0,pack("basic",6,"west")),wave(210,pack("runner",4,"east"),pack("spitter",1,"north")),
     wave(460,pack("heavy",1,"north"),pack("basic",5,"east"))
    ]},
    scene("刹车失灵",[[47,3,61,44,2,44],[36,5,65,44,2,56],[52,3,63,44,2,56]],["§b守备队长：§f北边那辆车怎么没开灯？","§e金属撞上路障，车厢里传出低吼。"],"mob.zombie.woodbreak",{impact:true}),
    {...boss("破门者","tyrant",750,"front","保护登车的居民，击败破门者",pack("runner",3,"east")),guards:true}
   ],[
    meet("留给他的座位","ticket","东楼女孩","你见过那个戴墨镜的叔叔吗？上次他把座位让给了我，这次我想给他留一个。"),
    walk("关门前","exit","到黄色巴士的前门会合"),
    scene("开往安全区",[[72,4,82,63,2,80],[69,8,70,65,3,85]],["§7检票员撕下最后一张车票。","§e一张没有署名的票，被放在了空座上。"],"random.levelup",{boarding:true}),
    scene("静默的接驳线",[[69,8,70,65,3,85],[46,7,69,45,2,80]],["§b101开发区：§f灰港末班车，请报告当前位置。","§7……只有电流声。","§e北桥检查站：§f发现一辆巴士。驾驶座上……没有人。","§8行动档案结束 · 部分记录缺失"],"ambient.cave",{durationTicks:200})
   ]
  ],helpers)
 });

 Object.assign(templates.abandoned_clinic,{
  description:"停诊三个月的小镇医院每天凌晨仍在叫号。找到搜救队的记录，查清谁在替你挂号。",
  ...district("clinic",47,6,[
   ["notice","门口告示",43,17],["desk","分诊台",47,26],["key","西侧值班室",29,29],
   ["record","东病房",67,33],["archive","档案架",29,40],["power","配电柜",53,42],
   ["lift","货梯",47,51],["tags","遗体编号牌",21,73],["tape","搜救队录音",71,73],
   ["bed","空床",47,77],["exit","返程货梯",47,50]
  ],[["beds",67,37],["chairs",47,35],["west",28,31],["inner",47,68],["left",28,83],["right",69,83],["doctor",47,83]],[
   [
    scene("凌晨两点",[[53,5,6,47,6,18],[47,3,19,47,2,29]],["§7这家医院已经停诊九十三天。","§e挂号成功。请于凌晨两点前到院。"],"note.pling"),
    read("停诊通知","notice","阅读红十字下的停诊通知","所有预约均已取消。如夜间收到挂号短信，请勿报出姓名。落款处的日期是明天。","notice"),
    read("请下一位","desk","查看门诊叫号器","屏幕上只有一个号码，007。值班钥匙由西侧护士站保管。","console",{sound:"note.pling"}),
    read("一串钥匙","key","进入西侧值班室，取走钥匙","钥匙圈上刻着「B1」。下面压着一张东病房的转运单。","file",{optional:{name:"西侧档案架",checkpoint:"archive",text:"旧档案中还有一张陌生的转院单。收治单位被涂黑，只剩 BLACKBOX 字样。"}})
   ],[
    read("同一秒","record","核对东病房的四张病历","死亡时间 02:00:07。四张病历分属不同年份，却精确到同一秒。走廊里响起了推车声。","file",{sound:"mob.zombie.wood"}),
    read("恢复供电","power","关掉备用电源，接通货梯","电梯恢复运行。病区呼叫器全部亮了。","console",{sound:"random.click"}),
    fight("同时苏醒","清理病区，返回大厅",pack("basic",5,"beds"),pack("runner",3,"chairs"),pack("hunter",1,"west")),
    walk("单程货梯","lift","进入大厅尽头的货梯"),
    scene("负一层",[[45,3,49,48,2,53],[47,3,58,47,2,72]],["§7楼层指示器跳过了 B1。","§e冷藏室。病患家属请在黄线外等候。"],"random.anvil_land",{effect:"dark",lift:true})
   ],[
    read("无人认领","tags","在西侧冷藏室核对编号","所有柜门都开着。搜救队的编号牌却还挂在里面，摸上去是温的。"),
    fight("推车声","清除侧室游荡的病人",pack("mutant",2,"left"),pack("runner",4,"inner")),
    read("未发送的录音","tape","寻找东侧遗留的录音机","「他说缺一个名字就能交班。别告诉他你是谁！你看那张空床……」录音在这里断了。","console",{sound:"random.fizz"}),
    walk("缺席者","bed","回到大厅中央，检查地上的红线"),
    {...boss("值夜医师","mutant_zombie",1250,"doctor","击败值夜医师，避开两侧病人",pack("runner",4,"right")),call:true}
   ],[
    walk("最后一次叫号","exit","沿红线原路返回货梯"),
    scene("已办理出院",[[46,3,52,48,2,48],[47,3,44,47,2,29]],["§7打印机自行吐出了一张病历。","§e入院时间 02:00:07。签名处还是湿的。"],"note.pling",{patient:true})
   ]
  ],helpers)
 });

 Object.assign(templates.convoy_escort,{
  description:"把三车急救物资送过断桥。保护车队，修复旧路，夺回卸货场。护送越完整，抵达后留下的补给越多。",
  timeoutTicks:36000,
  ...district("convoy",12,19,[
   ["driver","头车司机",12,24],["pump","加油机",27,17],["paper","油站清单",39,15],
   ["turn","桥西路口",16,44,5],["bridge","断桥边",34,44,4],["depot","维修库",34,59],
   ["bend","南侧转弯",16,76,5],["post","中转哨所",61,61],["east","东侧转弯",77,76,5],
   ["gate","隔离门",77,28,5],["delivery","药品交接",73,14],["exit","检查站",77,8,4]
  ],[["start",16,23],["ramp",30,44],["west",16,57],["post",61,72],["tail",33,76],
   ["gate",77,19],["yard",77,33],["flank",65,17],["bend",77,68]],[
   [
    scene("三车药品",[[9,6,29,16,2,18],[23,3,13,16,2,24]],["§b车队频道：§f一号疫苗，二号血浆，三号抗生素。","§e医院冷库只剩四十分钟电力。"],"note.bit",{convoy:true}),
    meet("谁先走","driver","头车司机","上车或沿公路走，都别落下后车。先检查油泵。桥那头的岗哨半小时前忽然不回话了。"),
    read("断电的加油机","pump","检查黄色顶棚下的油泵","油压恢复。油站值班簿上只有一个日期，写了整整七页。","console",{optional:{name:"油站清单",checkpoint:"paper",text:"司机在清单背面画了一条绕行线。桥西向南，过旧货场，再向北。"}}),
    custom("引车上路","turn","沿黄线前往桥西路口，车队会等你","drive",{vehicleId:"ab_ve:truck",from:0,to:21}),
    walk("桥面上的裂痕","bridge","步行到西桥头查看路况")
   ],[
    scene("第七根桥索",[[35,4,40,49,2,44],[58,7,47,46,1,44],[37,3,46,47,1,44]],["§b头车司机：§f等一下，桥上那盏灯在晃。","§c桥面坍塌！返回车队，走南边旧货场。"],"ambient.weather.thunder",{collapse:true}),
    fight("路口伏击","保护车队，清除路口拦截者",pack("imperial_soldier",3,"ramp"),pack("imperial_soldier",3,"west")),
    read("冷藏机过热","depot","从维修库取出备用冷却泵","备用泵已交给维修员。车队重新启动，南侧旧路还能走。","file",{sound:"random.anvil_use"}),
    custom("绕过断桥","bend","随车向南，在集装箱前转弯","drive",{from:21,to:53}),
    fight("中转站","从货场进入中转站，清除守军",pack("imperial_soldier",4,"post"),pack("imperial_soldier",2,"tail")),
    custom("重新升旗","post","在蓝边哨所内保持 10 秒，恢复调度","capture"),
    custom("最后一道弯","east","护送车队穿过南侧货场","drive",{from:53,to:114})
   ],[
    scene("道路封锁",[[80,4,65,77,2,40],[73,3,39,77,2,33]],["§b车队频道：§f隔离门外还有一辆装甲车。","§e停车！车队在弯道等你。"],"random.anvil_land",{armor:true}),
    custom("铁幕","gate","击败公路中央的帝国装甲车，避开红色预警","armor"),
    custom("送进冷库","gate","回到车队，沿东路向北护送","drive",{from:114,to:162}),
    {type:"defend",name:"冷链交接",hint:"保护卸货区，阻止帝国夺回车辆",durationTicks:640,defensePoint:"gate",defenseLeashRadius:32,waves:[
     wave(0,pack("imperial_soldier",3,"flank")),wave(190,pack("imperial_soldier",3,"yard")),wave(420,pack("imperial_captain",1,"yard"),pack("imperial_soldier",2,"flank"))
    ]},
    meet("还来得及","delivery","收货医生","你听，是冷藏机转起来的声音。这一批能救下整个隔离区。"),
    walk("越过检查站","exit","从绿色门楣下通过，移交车队"),
    scene("签收联",[[73,4,8,77,2,29],[81,6,22,77,2,41]],["§7隔离门缓缓升起。","§b医院：§f最后一张床也有药了。"],"random.levelup",{manifest:true})
   ]
  ],helpers)
 });
}

function safe(f){try{return f();}catch{return undefined;}}
const valid=e=>!!e && safe(()=>typeof e.isValid==="function"?e.isValid():e.isValid);
const alive=e=>valid(e) && (safe(()=>e.getComponent("minecraft:health")?.currentValue)??1)>0;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function spawn(ctx,id,pos,name) {
 const actor=safe(()=>ctx.dimension.spawnEntity(id,pos));
 if(!actor)return;
 try {
  actor.addTag(ctx.instance.tag);
  actor.addTag("daily_dungeon_entity");
  actor.addTag("apoc_no_rewards");
  if(id==="daily:school_btr4e"){
   actor.addTag("apoc:regional_knockback_immune");
   actor.addTag("apoc:regional_knockback_native");
   actor.addTag("daily:boss_steady");
  }
  actor.nameTag=name;
  return actor;
 }catch{safe(()=>actor.remove());}
}
function fx(ctx,name,at){safe(()=>ctx.dimension.spawnParticle("daily:gate_"+name,at));}
function sound(ctx,name,pos){
 for(const p of ctx.players)safe(()=>p.playSound(name,{location:pos,volume:.85,pitch:.78}));
}
function status(ctx,msg){
 for(const p of ctx.players)safe(()=>p.onScreenDisplay.setActionBar(msg));
}
function mutate(ctx,a,b,name){
 const p=ctx.point(...a),q=ctx.point(...b);
 ctx.instance.rememberRegion?.(ctx.dimension,p,q);
 safe(()=>ctx.dimension.runCommand("fill "+[p.x,p.y,p.z,q.x,q.y,q.z].join(" ")+" "+name));
}
function harborTick(ctx){
 const {instance:i,stage:s,point,elapsed,players}=ctx,d=i.stageData;
 if(s.arrival && !d.arrived){
  d.arrived=true;
  spawn(ctx,"daily:school_truck",point(44,1,13),"§b联盟运输队");
 }
 if(s.impact){
  if(!d.crash)d.crash=spawn(ctx,"daily:school_truck",point(44,1,40),"");
  const z=Math.min(55,40+elapsed*.23);
  safe(()=>d.crash.teleport(point(44,1,z)));
  if(z===55&&!d.struck){
   d.struck=true;
   sound(ctx,"random.explode",point(44,2,56));
   for(let x=42;x<=46;x++)fx(ctx,"dust",point(x,2,56));
  }
 }
 if(s.guards){
  const lead=players.find(p=>gap(p.location,point(44,1,66))<20)||players[0];
  const dx=Math.max(-6,Math.min(6,lead.location.x-point(44,1,66).x));
  if(!i.portGuards)i.portGuards=[-1,1].map(side=>{
   const guard=spawn(ctx,"daily:valley_father",point(44+side*2,1,67),"§a守备员");
   safe(()=>guard.setProperty("daily:injured",false));
   return guard;
  });
  const foes=ctx.enemies().filter(alive);
  for(const [index,guard] of i.portGuards.entries()){
   if(!alive(guard))continue;
   const a=guard.location;
   const x=a.x+Math.max(-1,Math.min(1,point(42+index*4+dx,1,67).x-a.x));
   const foe=foes.filter(e=>gap(a,e.location)<18).sort((u,v)=>gap(a,u.location)-gap(a,v.location))[0];
   safe(()=>guard.teleport({...a,x},{facingLocation:foe?.location||lead.location}));
   if(foe && elapsed>=(d["guard"+index]||0)){
    d["guard"+index]=elapsed+(i.storyHarbor?20:25);
    safe(()=>foe.applyDamage(i.storyHarbor?6:4));
    fx(ctx,"glare",{...a,y:a.y+1.3});
   }
  }
 }
 if(s.boarding)status(ctx,i.archiveSecrets?"§a三位居民都上了车。值夜人摇响了最后一次港钟。":"§7两位居民已上车。值夜室里还有一盏灯亮着。");
}
function clinicTick(ctx){
 const {instance:i,stage:s,point,elapsed}=ctx,d=i.stageData;
 if(s.lift){
  if(!d.closed && elapsed<75){
   d.closed=true;
   mutate(ctx,[45,1,56],[49,3,56],"iron_block");
   sound(ctx,"random.door_close",point(47,2,56));
  }
  if(!d.open && elapsed>=75){
   d.open=true;
   mutate(ctx,[45,1,56],[49,3,56],"air");
   sound(ctx,"random.door_open",point(47,2,56));
  }
 }
 if(s.call){
  if(elapsed>=(d.bell||0)){
   d.bell=elapsed+165;
   d.zone=point((d.round=(d.round||0)+1)%2?40:54,1,75);
   d.until=elapsed+50;
   sound(ctx,"note.pling",d.zone);
  }
  if(d.zone && elapsed<d.until){
   status(ctx,"§c病区消毒 · 离开红色区域");
   for(let a=0;a<12;a++)fx(ctx,"cinder",{...d.zone,x:d.zone.x+6*Math.cos(a*.524),z:d.zone.z+6*Math.sin(a*.524)});
  }else if(d.zone){
   fx(ctx,"soot",d.zone);
   for(const p of ctx.players)if(gap(p.location,d.zone)<6)safe(()=>p.addEffect("slowness",55,{amplifier:1,showParticles:false}));
   d.zone=null;
  }
 }
 if(s.patient && elapsed>70)for(const p of ctx.players)safe(()=>p.onScreenDisplay.setActionBar("§e患者姓名  §f"+p.name+"     §7病历号 007"));
}
// Distance along the service road includes the queue behind the lead truck.
function track(point,v){
 if(v<53)return [point(16.5,1,23.5+v),0];
 if(v<114)return [point(16.5+v-53,1,76.5),-90];
 return [point(77.5,1,76.5-(v-114)),180];
}
function protectFleet(ctx){
 const {instance:i,stage:s}=ctx;
 const cars=i.trucks.filter(e=>alive(e)&&(safe(()=>e.getComponent("minecraft:health").currentValue)??0)>1);
 const focus=cars[0];
 if(i.cargoFocus!==focus){
  safe(()=>i.cargoFocus?.removeTag("daily_convoy_focus"));
  i.cargoFocus=focus;
  safe(()=>focus?.addTag("daily_convoy_focus"));
 }
 if(!["defend","eliminate"].includes(s.type))return;
 const squad=(ctx.enemies?.()||[]).filter(e=>e.typeId==="apoc:imperial_patrol"&&alive(e));
 const assigned=squad.filter(e=>e.hasTag("daily_convoy_raider"));
 if(!focus){
  for(const e of assigned)safe(()=>{e.triggerEvent("apoc:convoy_release");e.removeTag("daily_convoy_raider");});
  return;
 }
 const n=Math.min(2,Math.ceil(squad.length/3));
 if(assigned.length<n){
  const fresh=squad.filter(e=>!assigned.includes(e)).sort((a,b)=>gap(a.location,focus.location)-gap(b.location,focus.location));
  for(const e of fresh.slice(0,n-assigned.length))safe(()=>{
   e.triggerEvent("apoc:convoy_attack");
   e.addTag("daily_convoy_raider");
  });
 }
 const hp=focus.getComponent("minecraft:health");
 if(hp)status(ctx,"§6护送 · "+["疫苗","血浆","抗生素"][i.trucks.indexOf(focus)]+"车 §f"+Math.ceil(hp.currentValue)+"/"+(hp.effectiveMax||350)+"   §a完好 "+cars.length+"/3");
}
const convoyBlastRadius=4;
function convoyShell(ctx,armor,d){
 const mark=d.mark,origin={...armor.location,y:armor.location.y+2.3};
 fx(ctx,"cinder",origin);
 fx(ctx,"dust",origin);
 sound(ctx,"ab_ve.btr4e.cannon",origin);
 // Fill the spaces between the dungeon's half-second updates with short-lived visual beats.
 const frames=ctx.after?15:3;
 const paint=n=>{
  if(ctx.instance.stageData!==d || d.mark!==mark || !alive(armor))return;
  for(let sub=1;sub<=3;sub++){
   const u=(n*3+sub)/(frames*3);
   const pos={x:origin.x+(mark.x-origin.x)*u,y:origin.y+(mark.y+.22-origin.y)*u+5*Math.sin(Math.PI*u),z:origin.z+(mark.z-origin.z)*u};
   safe(()=>ctx.dimension.spawnParticle("test_gun:loiter_trail",pos));
   if(sub===3){
    safe(()=>ctx.dimension.spawnParticle("daily_events:objective_trail",pos));
    if(n===frames-4)sound(ctx,"test_gun.loiter_pass",pos);
   }
  }
 };
 if(ctx.after){
  paint(0);
  for(let n=1;n<frames;n++)ctx.after(2*n,()=>paint(n));
 }else d.paintShell=paint;
}
function convoyTick(ctx){
 const {instance:i,stage:s,players,elapsed,point}=ctx,d=i.stageData;
 if(!i.trucks){
  i.trucks=["疫苗","血浆","抗生素"].map((name,j)=>spawn(ctx,"ab_ve:truck",track(point,-8*j)[0],"§b冷链 "+(j+1)+" · "+name));
  i.road=0;
  for(const car of i.trucks)safe(()=>car.addTag("daily_convoy_cargo"));
 }
 // The fleet pack floors wreck health at one. A wreck must not count as delivered.
 i.convoySurvivors=i.trucks.filter(e=>alive(e)&&(safe(()=>e.getComponent("minecraft:health").currentValue)??2)>1).length;
 protectFleet(ctx);
 if(s.collapse && elapsed>=60 && !d.collapsed){
  d.collapsed=true;
  mutate(ctx,[43,0,37],[55,0,51],"blue_stained_glass");
  mutate(ctx,[43,1,37],[55,1,51],"air");
  mutate(ctx,[42,1,37],[42,2,51],"cobbled_deepslate");
  for(let z=38;z<=50;z+=2)fx(ctx,"dust",point(44,2,z));
  sound(ctx,"random.explode",point(42,2,44));
 }
 if(s.armor && !i.armorAttempt){
  i.armorAttempt=true;
  i.armor=spawn(ctx,"daily:school_btr4e",point(77.5,1,33.5),"§c铁幕 · 帝国装甲车");
 }
 if(s.action==="armor"){
  if(!alive(i.armor)){
   if(!i.armor && !d.retry){
    d.retry=true;
    i.armor=spawn(ctx,"daily:school_btr4e",point(77.5,1,33.5),"§c铁幕 · 帝国装甲车");
    return;
   }
   fx(ctx,"fire",point(77.5,2,33.5));
   sound(ctx,"random.explode",point(77.5,2,33.5));
   return ctx.next();
  }
  if(elapsed>=(d.salvo||0)){
   d.salvo=elapsed+105;
   d.impact=elapsed+40;
   d.mark={...players[Math.floor(elapsed/105)%players.length].location};
   d.launched=false;
   sound(ctx,"random.anvil_land",d.mark);
  }
  if(d.mark && elapsed<d.impact){
   for(let a=0;a<20;a++){
    const angle=a*Math.PI/10;
    safe(()=>ctx.dimension.spawnParticle("daily:convoy_warning",{x:d.mark.x+convoyBlastRadius*Math.cos(angle),y:d.mark.y+.18,z:d.mark.z+convoyBlastRadius*Math.sin(angle)}));
   }
   const left=d.impact-elapsed;
   if(left<=30 && !d.launched){d.launched=true;convoyShell(ctx,i.armor,d);}
   if(d.paintShell)d.paintShell(Math.floor((30-left)/10));
  }else if(d.mark){
   sound(ctx,"random.explode",d.mark);
   fx(ctx,"fire",d.mark);
   fx(ctx,"dust",d.mark);
   for(const p of players)if(gap(p.location,d.mark)<convoyBlastRadius && Math.abs(p.location.y-d.mark.y)<3)safe(()=>p.applyDamage(2));
   d.paintShell=null;
   d.mark=null;
  }
 }
 if(s.action==="capture"){
  const flag=point(61.5,1,61.5);
  d.progress=players.some(p=>gap(p.location,flag)<4&&Math.abs(p.location.y-flag.y)<2)?(d.progress||0)+Math.min(10,elapsed-(d.previous||0)):0;
  d.previous=elapsed;
  status(ctx,"§e哨所接管  "+Math.floor(d.progress/2)+"%");
  if(d.progress>=200)return ctx.next();
 }
 if(s.action==="drive"){
  const [where]=track(point,i.road);
  const [finish]=track(point,s.to);
  const near=players.some(p=>gap(p.location,where)<21||gap(p.location,finish)<6);
  const step=Math.min(1.5,(elapsed-(d.last||0))*.15);
  d.last=elapsed;
  if(near)i.road=Math.min(s.to,i.road+step);
  status(ctx,(near?"§e车队行进 · 余 "+Math.ceil(s.to-i.road)+" 格":"§6车队等待中 · 返回车队或去路口接应")+"  §f完好 "+i.convoySurvivors+"/3");
  if(!near)safe(()=>ctx.dimension.spawnParticle("daily_events:objective_beacon",{...where,y:where.y+4}));
 }
 for(const [j,e] of i.trucks.entries())if(alive(e)){
  const [pos,y]=track(point,i.road-j*8);
  if((safe(()=>e.getComponent("minecraft:health").currentValue)??2)<=1)continue;
  if(gap(e.location,pos)>.15||Math.abs(e.location.y-pos.y)>1)safe(()=>e.teleport(pos,{rotation:{x:0,y}}));
 }
 if(s.action==="drive"&&i.road>=s.to)return ctx.next();
 if(s.manifest)status(ctx,"§a冷链车到站 "+i.convoySurvivors+" / 3");
}
export function earlyTick(ctx){
 const id=ctx.instance.templateId;
 if(id==="outpost_defense")harborTick(ctx);
 if(id==="abandoned_clinic")clinicTick(ctx);
 if(id==="convoy_escort")convoyTick(ctx);
}
