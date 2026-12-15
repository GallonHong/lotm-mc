// Local coordinates in a 128 x 128 instance. Keep the road deck at y=0.
// Each row is [id, label, x, z, radius, reinforcement axis, side distance].
const stops = [
 ["crash","车队事故现场",14,14,4,"x",6],
 ["convoy","失联车队",34,14,4,"x",7],
 ["clinic","曙光诊所",56,14,4,"x",7],
 ["workshop","旧工坊",80,14,4,"x",7],
 ["camp","河谷营地",107,14,5,"x",7],
 ["market","百货超市",110,43,4,"x",6],
 ["market_exit","超市西门撤离区",98,43,4,"x",6],
 ["patrol","帝国路检站",84,43,4,"x",8],
 ["school","山谷小学",60,43,4,"x",7],
 ["cabin","林间木屋",32,43,4,"x",6],
 ["shelter","旧防空洞",14,47,3,"z",5],
 ["shelter_clear","避风处",14,55,3,"z",5],
 ["anomaly","维修通道",14,63,3,"z",5],
 ["garage","河岸车库",23,78,4,"x",7],
 ["garage_exit","渡河大桥",44,78,4,"x",8],
 ["warehouse","帝国仓库",61,78,4,"x",8],
 ["wreck","坠机现场",83,78,4,"x",7],
 ["tower","北岭电台",109,78,4,"x",7],
 ["gate","隔离闸门",109,93,4,"z",7],
 ["tunnel","隧道出口",109,111,5,"x",8],
 ["boss","废弃收费站",75,111,7,"x",10],
 ["extract","北部撤离检查站",17,111,5,"x",7],
];

const checkpoints = stops.map(([id,name,x,z,radius])=>({id,name,offset:{x,y:1,z},radius}));
const spawnPoints = stops.flatMap(([id,,x,z,,axis,d])=>[-1,0,1].map(sign=>({
 id:id+["_left","","_right"][sign+1],
 offset:{x:x+(axis==="x"?d*sign:0),y:1,z:z+(axis==="z"?d*sign:0)}
})));
// Both columns approach from the radio tower, never from the evacuation tunnel.
for(const p of spawnPoints){
 if(p.id==="school_left")p.offset={x:58,y:1,z:43};
 if(p.id==="school_right")p.offset={x:64,y:1,z:43};
 if(p.id==="school")p.offset={x:71,y:1,z:43};
 if(p.id==="gate_left")p.offset={x:107,y:1,z:83};
 if(p.id==="gate_right")p.offset={x:111,y:1,z:85};
}
spawnPoints.push({id:"school_flank",offset:{x:74,y:1,z:44}});
const structures = Array.from({length:16},(_,i)=>{
 const id="sector_"+String(i).padStart(2,"0");
 return {id,structureId:"daily_dungeon:valley/"+id,
  offset:{x:(i%4)*32,y:0,z:Math.floor(i/4)*32},size:{x:32,y:28,z:32}};
});
export const VALLEY_MAP = Object.freeze({
 structureSize:{x:128,y:28,z:128}, arenaBounds:{min:{x:-1,y:-3,z:-1},max:{x:128,y:34,z:128}},
 platform:{min:{x:0,z:0},max:{x:127,z:127},block:"minecraft:deepslate_bricks"},
 entryOffset:{x:10.5,y:1,z:14.5},structureLoadDelayTicks:2,
 structures,spawnPoints,checkpoints
});
