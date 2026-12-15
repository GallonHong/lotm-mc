// Map definitions shared by the three independent behavior packs. Keep copies identical.
export const regions = [
 {label:"安全区",armor:[0,0],hp:0,attack:0},
 {label:"法制区·外围",armor:[0,1],hp:20,attack:5},
 {label:"法制区·腹地",armor:[2,5],hp:24,attack:10,weather:[10,15,40,20]},
 {label:"非法区·外围",armor:[6,10],hp:30,attack:24,weather:[8,12,60,25]},
 {label:"非法区·核心",armor:[11,16],hp:36,attack:48,weather:[6,10,80,30]},
 {label:"重度感染区·腹地",armor:[17,23],hp:44,attack:95,weather:[5,8,90,30]},
 {label:"重度感染区·禁区",armor:[24,30],hp:52,attack:140,weather:[4,6,100,30]}
];
const core=new Set(["密斯卡大学","远星城","多贝雪山","茅斯沼泽深腹"]);
export function classify(zone, pos) {
 const {type}=zone;
 let {name}=zone;
 const {x,z}=pos;
 let level=0;
 if(type==="law"){
  level=name==="秋日森林"||name==="茅斯沼泽"?2:1;
  if(name==="私人营地"){
   if(x>=1870&&x<2172&&z>=1180&&z<1530)name="营地外围";
   else if((x-2369)**2+(z-1259)**2<=128**2)name="101开发区";
  }
 }else if(type==="outlaw"){
  if(name==="沙石堡"&&(x-1275)**2+(z-1066)**2<=112**2)name="科技会";
  level=core.has(name)?4:3;
 }else if(type==="severe"){
  if((x-2024)**2+(z-4160)**2<=160**2) name="夏尔镇核电站";
  else if((x-1196)**2+(z-3705)**2<=128**2)name="夏尔镇码头";
  else if((x-306)**2+(z-3775)**2<=128**2)name="圣托帕尼";
  else if(x>=960&&x<2757&&z>=3320&&z<4864)name="夏尔镇";
  level=name==="夏尔镇核电站"?6:5;
 }
 return {...zone,name,level};
}
