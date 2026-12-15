// Narrative data stays pure so story, map and route coverage can be checked outside Bedrock.
export const VALLEY_ID = "newcomer_valley";
export const VALLEY_CHAPTERS = [
 "失联的车队","还有人活着吗","无人应答的诊所","废墟里的第一课","最后的营地","超市大搜刮",
 "不速之客","广播室行动","篝火旁的约定","风暴之眼","地下的声音","重新上路",
 "帝国的秘密","坠落的星火","最后一次广播","最后的引路人","一个人的路","第一次撤离"
];
const stages = [];
let chapter = 0;
const add = (type,name,data) => stages.push({chapter,type,name,...data});
const walk = (checkpoint,name,hint,options) => add("checkpoint",name,{checkpoint,hint,...options});
function start(point,hint,options) {
 chapter++;
 if(chapter > 1) walk(point,VALLEY_CHAPTERS[chapter-1],hint,{chapterStart:true,...options});
}
const talk = (scene,ticks,...lines) => add("briefing",VALLEY_CHAPTERS[chapter-1],{
 scene,durationTicks:ticks,messages:lines,chapterStart:chapter===1
});
const mob = (mobKey,count,spawnPoint) => ({mobKey,count,spawnPoint});
const fight = (name,...groups) => add("eliminate",name,{groups});
const hold = (checkpoint,name,seconds,hint,flags) => walk(checkpoint,name,hint,{holdTicks:seconds*20,...flags});
const crate = (checkpoint,name,hint,extra) => add("interact",name,{checkpoint,crateTier:"common",hint,...extra});
function defend(point,name,seconds,groups) {
 add("defend",name,{defensePoint:point,defenseLeashRadius:18,durationTicks:seconds*20,
  waves:groups.map((g,i)=>({atTicks:Math.floor(i*seconds/groups.length)*20,groups:g}))});
}
start("crash");
talk("crash",420,
 [80,"§7司机：下一站，快乐101。车票留好，进城还要验。"],
 [155,"§c车载电台：北线中断……后车，别过桥！"],
 [205,"§7玻璃贴着你的脸。有人在车窗外敲了三下。"],
 [275,"§6陆远：醒醒！听得见吗？我是搜救队的陆远。"],
 [345,"§6陆远：后车也有人在敲窗！跟我来。"]);
start("convoy","跟上陆远，找到后车旁的受伤乘客。");
hold("convoy","救出后车乘客",4,"走到乘客身边，保持潜行 4 秒。松开或走远会中断，无需物品。",{rescue:"后车乘客"});
talk("convoy",240,"§e乘客：医生往东边的诊所去了……车里有台坏掉的电台，带上它。",
 "§6陆远：队友倒地就靠近他，按提示救援。等人站稳再走。");
start("clinic","跟陆远到诊所，右键或轻触他接取任务。",{search:"clinic"});
crate("clinic","领取诊所补给","① 找到金色箭头下的黑色刷怪笼\n右键或轻触一次，把它变成奖励箱。",{spawnAsSpawner:true});
talk("clinic",320,"§6陆远：电台亮了！北线车队呼叫搜救中心……林岚，能听见吗？",
 "§b林岚：这里是快乐101搜救中心。报出你们的位置。",
 "§6陆远：北线车队，还有两个人能走。林岚，帮我留意旧营地。");
start("workshop","跟陆远到绿棚下的工作台，准备制作 AK-74。");
walk("workshop","亲手制作 AK-74","打开工作台，搜索 AK-74，取出合成的成品。",{craft:true});
talk("workshop",520,
 [0,"§7你：陆远，你这把九五式上怎么刻了这么多道？"],
 [90,"§6陆远：北桥撤离那晚，每送走一辆车，我们就刻一道。"],
 [210,"§6陆远：后来我们把它找回来了。你看，最后这道……只刻了一半。"],
 [332,"§6陆远：我一直没舍得补。得先知道那辆车上的人到家了没有。"],
 [411,"§6陆远：嘘。听见了吗？路边有东西在动。"],
 [476,"§6陆远：感染者！我来掩护你。"]);
fight("第一次并肩作战",mob("basic",3,"workshop_left"),mob("runner",1,"workshop_right"));
walk("workshop","废弃街区 · 片刻喘息","陆远在绿棚修电台。去街对面逛逛，想走时找他交谈。",{explore:"street"});
start("camp","跟陆远进入营地，听听幸存者的消息。");
talk("camp",460,"§e老周：哎，陆队！我把最后那辆车修好了。你怎么就带回来一个人？",
 "§a苏禾：老周，先让他们缓一缓。陆远，把胳膊伸过来，我看看。",
 "§d小满：叔叔，你眼镜腿上那圈白胶布又松了。",
 "§6陆远：别管我，胶布留给伤员。小满，你爸还没从学校回来？",
 "§b阿七：先吃点吧……糟了，这就剩半罐了。");
walk("camp","幸存者营地 · 短暂的安宁","自由逛逛营地。想走时找陆远，选择「我们出发吧」。",{campTalk:true,explore:"camp"});
start("market","找到超市。教学区只记录演练物资，不动个人背包。");
talk("market",240,"§b阿七：摸金先看撤离方向。别让一背包东西把你拖在里面。",
 "§b阿七：超市西门有撤离灯。搜完货架就回来，我在出口等你。");
fight("夺回货架",mob("basic",4,"market_left"),mob("runner",2,"market_right"));
crate("market","搜索食物货架","打开物资箱，装好罐头和零件。");
hold("market_exit","东区超市 · 西门撤离",6,"跟随陆远，留在西门撤离区直到读条完成。",{evac:"market"});
start("patrol","营地发出求救信号，沿西街返回。");
talk("patrol",220,"§b林岚：帝国封了校门！小满爸爸还在广播室，快去接他！",
 "§6陆远：先救人。学校那边你来指挥，拿好无线电。");
fight("突破帝国巡逻队",mob("imperial_soldier",2,"patrol_left"),mob("imperial_soldier",2,"patrol_right"));
chapter++;
add("school","广播室行动 · 夺回 A 点",{chapterStart:true,operation:"capture",checkpoint:"school",
 hint:"使用战术无线电，选择「集合」。小满的父亲被困在广播室。",
 groups:[mob("imperial_soldier",2,"school_right"),mob("imperial_soldier",1,"school_left")]});
walk("school","广播室的画册","检查广播室外面的长椅。",{search:"sketch"});
hold("school","救助广播室的伤员",4,"靠近小满的父亲，保持潜行 4 秒完成救援。",{rescue:"小满的父亲"});
add("school","广播室行动 · 守住 A 点",{operation:"hold",checkpoint:"school",holdSeconds:25,
 hint:"小满父亲已加入。打开无线电，下令「坚守据点」。",
 groups:[mob("imperial_soldier",3,"school"),mob("imperial_soldier",3,"school_flank")]});
talk("school",270,"§e伤员：我守了一夜，喇叭里却全是汽车站的声音……",
 "§b林岚：接应的人快到了。小满听见她爸爸的声音，才肯松开我的手。",
 "§6陆远：雨越来越大，前面那间木屋能生火。");
start("cabin","跟陆远进木屋，问问他的伤。",{guideTalk:"cabin"});
talk("cabin",620,"§6陆远：把湿衣服烤烤。以前我在这里等车，能听见一整山谷的鸟叫。",
 "§7陆远把墨镜放在炉边。火光照出镜腿上缠得很仔细的一圈白胶布。",
 "§6陆远：年轻时候总嫌这地方小。现在想想，街上能有人喊你回家吃饭，多好。",
 "§7陆远把袖口往下拉了拉，背过身去拨弄炉火。",
 "§7炉膛里一声轻响，几颗火星落在他的靴边。",
 "§7窗外的鸟声忽然全停了。");
add("briefing","雾里的末班车",{scene:"mist",durationTicks:260,messages:[]});
start("shelter","陆远：快，进前面的防空洞！");
walk("shelter_clear","避雨保温","再往里走几步，避开洞口的冷风。");
walk("shelter_clear","恢复应急照明","检查铁柜，再接通应急灯。",{search:"power"});
add("disaster","避雨回温",{durationTicks:100,difficulty:0,disasterId:"lightning",messages:["§6陆远：靠里站，雷声就在头顶。","§7碎石落了一地。灯又亮了。","§6陆远：雨小了。听，通道里有人敲墙。"]});
start("anomaly","检查维修通道尽头的异响。");
talk("anomaly",360,"§7日光灯嗡嗡作响。墙后传来两短一长的试音。",
 "§e陌生广播：请最后一位旅客上车。",
 "§7门缝里闪过一片发黄的墙纸。你闻到了潮湿地毯和杏仁的味道。",
 "§6陆远：墙外是山，哪来的走廊？回城问问档案线人。");
start("garage","寻找老周留下的摩托。");
hold("garage","检查车况",5,"靠近老周的摩托，停留 5 秒检查车况。",{inspectBike:true});
talk("garage",210,"§e老周：车备好了。靠近互动上车，跟着陆远走。",
 "§6陆远：会骑吗？没事，反正这条路上没人查驾照。");
add("route","沿河谷公路转移",{route:["garage_exit","warehouse"],vehicleId:"ab_ve:motorcycle",vehicleSpawnPoint:"garage",reuseVehicle:true,hint:"跟着陆远骑摩托过桥；车辆受阻时可以步行。"});
start("warehouse","在仓库门口和陆远核对车队的线索。",{guideTalk:"warehouse"});
fight("仓库封锁线",mob("imperial_soldier",3,"warehouse_left"));
fight("帝国巡逻队长",mob("imperial_captain",1,"warehouse_right"),mob("imperial_soldier",2,"warehouse_left"));
crate("warehouse","搜索封存设备","打开帝国设备箱，读取转运档案。");
talk("warehouse",300,"§7档案 BLACKBOX-07 · 样本回收终止。全部数据移交黑箱实验场。",
 "§6陆远：车队失联前，帝国的人就知道山谷守不住了。",
 "§b林岚：档案我收到了。联盟的飞机快到了。去东边的残骸旁，那里有一段空路。");
start("wreck","跟陆远到坠机现场，接收联盟空投。");
talk("wreck",260,[0,"§6陆远：听，引擎声！往西看！"],
 [55,"§b林岚：看见伞了吗？补给落在公路上，别站在箱子底下。"],
 [150,"§6陆远：这是联盟最精锐的武器。挑一把顺手的，出了谷记得还给搜救队。"],
 [215,"§7三选一试用，原物品保留。"]);
crate("wreck","开启联盟装备箱","打开联盟装备箱，从三把武器中选一把试用。",{trial:true});
fight("试用装备 · 保护残骸",mob("mutant",2,"wreck_left"),mob("runner",4,"wreck_right"));
start("tower","登上电台阵地，呼叫快乐101。");
walk("tower","接通北岭电台","沿地灯找到天线，接入车上的旧电台。",{search:"radio"});
talk("tower",370,"§b林岚：老周、苏禾、小满和她爸爸都到了。就差你们俩！",
 "§6陆远：那就好……那就好。",
 "§b林岚：只剩北部隧道能走。快点，尸潮马上就到！",
 "§6陆远：别管背包里还有多少空位了。我们回家。");
start("gate","跟陆远退到隧道口，守住外侧供电台。");
defend("gate","最后一次并肩作战",50,[[mob("basic",6,"gate_left")],[mob("runner",4,"gate_right")],[mob("mutant",2,"gate_left"),mob("basic",4,"gate_right")],[mob("heavy",1,"gate_right"),mob("runner",4,"gate_left")]]);
const lastStand=stages[stages.length-1];
lastStand.gateStand=true;
lastStand.waves.forEach((wave,index)=>{wave.atTicks=[0,240,530,820][index];});
talk("gate",1800,
 [0,"§c供电恢复 · 自动闭锁失效 · 请在门外手动闭锁。"],[130,"§b林岚：陆队长，北岭公路上还有一大片！它们跟着车队往隧道来了！"],
 [280,"§6陆远：里面的开关没反应。得有人留在外面，按住闭锁钮直到门落到底。"],[415,"§7陆远解开左臂上的绷带。黑色的纹路已经越过了手肘。"],
 [575,"§6陆远：车队出事以前，我就被感染了。一直想找个好时候告诉你。"],
 [745,"§7你：你说过，到了快乐101还要请我吃饭。"],
 [795,"§e陆远：到了101，带你吃顿好的。"],
 [845,"§e陆远：老板还欠我几碗面。"],
 [920,"§6陆远：又欠了一顿。拿着墨镜，出隧道正好迎着太阳。"],
 [1070,"§7你接过墨镜，指尖摸到了那圈白胶布。"],[1210,"§6陆远：进去！门一落就会引爆。别回头。"],
 [1310,"§c外侧闭锁已启动 · 封锁区清除倒计时"],[1400,"§7你：陆远！"],[1470,"§6陆远：替我看看明天。"],
 [1660,"§8搜救队频道 · 陆远的生命信号已中断。"]);
start("tunnel","穿过闸门后的隧道。呼叫陆远……无人应答。");
walk("boss","独自抵达检查站","出隧道向西走。最后的路要靠你自己了。");
add("boss","守门者 · 零号暴君",{groups:[{bossKey:"tyrant",count:1,spawnPoint:"boss_left"}]});
talk("boss",300,"§7无线电恢复了一小段缓存录音。","§6陆远的录音：听见这段话，说明你已经走出来了。干得不错。","§6陆远的录音：接下来的路，得靠你自己了。");
start("extract","携带陆远留下的墨镜，沿路寻找北部撤离灯。");
add("briefing","北部检查站 · 等候接应",{checkpoint:"extract",scene:"evacRun",evac:"final",durationTicks:180,messages:[
 [0,"§7接驳车正在靠站。身后的脚步声越来越密。"],
 [35,"§b林岚：后面全是感染者！别离开撤离点！"],
 [78,"§6联盟空援：看见你了。低头！"],
 [135,"§b林岚：路通了，快上车！"]
]});
talk("extract",420,[0,"§a撤离成功 · 快乐101接驳车已抵达。"],[95,"§d小满：你回来啦！陆叔叔呢？"],
 [195,"§7林岚看见镜腿上的白胶布，轻轻把空座位上的车票收了起来。"],
 [340,""]);
// Map authored ticks to playback ticks once per scene. Keep the drop's physics,
// the handoff animation, shutter travel and explosion at their authored speed.
const cuts={
 crash:[[80,50],[155,100],[205,150],[420,300]],
 convoy:[[240,150]],clinic:[[320,190]],workshop:[[393,250],[520,370]],
 camp:[[460,310]],market:[[240,130]],patrol:[[220,120]],school:[[270,180]],
 cabin:[[620,370]],mist:[[66,32],[260,230]],anomaly:[[360,230]],
 garage:[[210,140]],warehouse:[[300,210]],wreck:[[150,150],[215,210],[260,250]],
 tower:[[370,210]],
 gate:[[745,400],[795,450],[845,500],[920,540],[1015,610],[1075,670],
       [1210,730],[1310,800],[1588,1078],[1650,1110],[1800,1180]],
 boss:[[300,160]],evacRun:[[180,180]],extract:[[95,50],[195,110],[340,200],[420,250]]
};
for(const s of stages){
 if(!s.scene)continue;
 const keys=cuts[s.scene];
 s.sourceTicks=s.durationTicks;
 s.durationTicks=keys.at(-1)[1];
 s.cueTick=t=>{
  let x=0,y=0;
  for(const [a,b] of keys){
   if(t<=a)return Math.round(y+(t-x)*(b-y)/(a-x));
   x=a;y=b;
  }
  return y;
 };
 s.messages=s.messages.map(line=>Array.isArray(line)?[s.cueTick(line[0]),line[1]]:line);
}
export const VALLEY_STAGES = Object.freeze(stages);

