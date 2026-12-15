import { VALLEY_MAP } from "./valleyMap.js";
import { VALLEY_STAGES } from "./valleyStory.js";
import { VALLEY_SLOTS } from "./valleySlots.js";
const sp = (id, x, z, y = 1) => ({ id, offset: { x, y, z } });
const cp = (id, name, x, z, radius = 5, y = 1) => ({ id, name, offset: { x, y, z }, radius });
const rules = {
 dimension: "minecraft:overworld", structureLoadDelayTicks: 5,
 maxPlayers: 4, maxDeathsPerPlayer: 2, joinWindowTicks: 3600,
 timeoutTicks: 30000, abandonTicks: 900, spawnConfirmTicks: 60
};

import { buildEarly } from "./allianceEarly.js";
import { buildMiddle } from "./allianceMiddle.js";
import { buildFinale } from "./allianceFinale.js";
const templates = {
 newcomer_valley: {
  ...rules,
  id: "newcomer_valley", name: "曙光谷·第一次撤离", category: "tutorial", requireApocalypseMobs: true,
  difficulty: "教学", armorMax: 5, recommendedPlayers: "1 人",
  description: "十八章单人序章。跟随陆远搜寻幸存者、驾驶摩托、试用传说装备，从曙光谷独自撤离。自动保存章节进度。",
  ...VALLEY_MAP, stages: VALLEY_STAGES,
  timeoutTicks: 144000, abandonTicks: 1200,
  rewardId: "dungeon_newcomer_valley", oneTimeReward: true,
  completionKey: "daily:tutorial:newcomer_valley:v1", minimumContribution: 8,
  maxPlayers: 1, maxDeathsPerPlayer: 5
 },

 outpost_defense: {
  ...rules,
  id: "outpost_defense", name: "灰港防线·最后一夜", category: "defense",
  difficulty: "普通", armorMax: 10, recommendedPlayers: "1–4 人",
  rewardId: "dungeon_outpost_defense", rewardTier: "normal", minimumContribution: 12
 },
 storm_rescue: {
  ...rules,
  id: "storm_rescue", name: "黑雨医院·营救计划", category: "rescue",
  difficulty: "困难", armorMax: 30, recommendedPlayers: "2–4 人",
  rewardId: "dungeon_storm_rescue", rewardTier: "hard", minimumContribution: 14, timeoutTicks: 36000
 },
 convoy_escort: {
  ...rules,
  id: "convoy_escort", name: "断桥公路·车队护送", category: "escort", requireApocalypseMobs: true,
  difficulty: "进阶", armorMax: 20, recommendedPlayers: "2–4 人",
  rewardId: "dungeon_convoy_escort", rewardTier: "normal", minimumContribution: 12
 },
 abandoned_clinic: {
  ...rules,
  id: "abandoned_clinic", name: "废弃医院·封锁小镇", category: "combat",
  difficulty: "进阶", armorMax: 20, recommendedPlayers: "1–4 人",
  rewardId: "dungeon_abandoned_clinic", rewardTier: "normal", minimumContribution: 10
 },
 fogbound_hospital: {
  ...rules,
  id: "fogbound_hospital", name: "白雾医院·无面病区", category: "boss",
  difficulty: "噩梦", armorMax: 35, recommendedPlayers: "2–4 人",
  rewardId: "dungeon_fogbound_hospital", rewardTier: "nightmare", minimumContribution: 16, timeoutTicks: 36000
 },
 redhorn_industrial: {
  ...rules,
  id: "redhorn_industrial", name: "赤角工厂·猎杀之夜", category: "boss",
  difficulty: "噩梦", armorMax: 35, recommendedPlayers: "2–4 人",
  rewardId: "dungeon_redhorn_industrial", rewardTier: "nightmare", minimumContribution: 18, timeoutTicks: 36000
 },
 siren_blackout: {
  ...rules,
  id: "siren_blackout", name: "失声城区·最后广播", category: "boss",
  difficulty: "灾厄", armorMax: 40, recommendedPlayers: "3–4 人",
  rewardId: "dungeon_siren_blackout", rewardTier: "nightmare", minimumContribution: 20, timeoutTicks: 42000
 },
 drowned_pumpstation: {
  ...rules,
  id: "drowned_pumpstation", name: "沉没泵站·深水回声", category: "boss",
  difficulty: "噩梦", armorMax: 35, recommendedPlayers: "2–4 人",
  rewardId: "dungeon_drowned_pumpstation", rewardTier: "nightmare", minimumContribution: 18, timeoutTicks: 36000
 },
 mutation_gauntlet: {
  ...rules,
  id: "mutation_gauntlet", name: "黑箱实验场·终极样本", category: "boss",
  difficulty: "炼狱", armorMax: 40, recommendedPlayers: "4 人 · 推荐神话装备",
  rewardId: "dungeon_mutation_gauntlet", rewardTier: "nightmare", minimumContribution: 26, timeoutTicks: 48000, maxDeathsPerPlayer: 1
 }
};
for(const build of [buildEarly,buildMiddle,buildFinale]) build(templates,{cp,sp});
export const DUNGEON_TEMPLATES = Object.freeze(templates);

// A permanent row per archive, with four independent rooms. Row 4 is reserved for
// the tutorial. The offline world baker imports this exact table.
const districtRows=["outpost_defense","abandoned_clinic","convoy_escort","storm_rescue",
 "newcomer_valley","fogbound_hospital","redhorn_industrial","drowned_pumpstation",
 "siren_blackout","mutation_gauntlet"];
export const DUNGEON_SLOTS = Object.freeze(districtRows.flatMap((templateId,row)=>
 row===4?VALLEY_SLOTS.map(slot=>({...slot,templateId})):
 Array.from({length:4},(_,col)=>({
  id:(row===0?"town":"map"+row)+"_0"+(col+1),templateId,dimension:"minecraft:overworld",
  origin:{x:5920+256*col,y:250,z:992+256*row}
 }))
));

// The terminal shares the archive's room, actors and scene IDs. Never mutate the daily encounters.
const harbor=templates.outpost_defense;
export const HARBOR_STORY=Object.freeze({
 ...harbor,storyHarbor:true,difficulty:"剧情",recommendedPlayers:"1–4 人 · 普通装备",
 armorMax:4,minimumContribution:6,
 stages:harbor.stages.map(stage=>{
  if(stage.type==="eliminate")return {...stage,groups:stage.groups.map(g=>({...g,count:g.mobKey==="runner"?2:3}))};
  if(stage.type==="defend")return {...stage,waves:stage.waves.map((wave,i)=>({
   ...wave,groups:wave.groups.map(g=>({...g,mobKey:g.mobKey==="spitter"?"basic":g.mobKey,
    count:i===0?4:g.mobKey==="heavy"?1:2}))
  }))};
  if(stage.type==="boss")return {...stage,groups:[{...stage.groups[0],hp:380}]};
  return stage;
 })
});
export function dungeonTemplate(id,storyHarbor=false) {
 return storyHarbor&&id===harbor.id?HARBOR_STORY:DUNGEON_TEMPLATES[id]||null;
}
export function absolutePoint(origin, offset) {
 return { x: Number(origin.x) + Number(offset.x), y: Number(origin.y) + Number(offset.y), z: Number(origin.z) + Number(offset.z) };
}
