import { world, system } from "@minecraft/server";
import { CONFIG } from "../config.js";
import { WorldEventManager } from "./WorldEventManager.js";
import { newsPreset } from "./templates/newsPresets.js";

const key = "daily:news_schedule_v1";
const day = 86400000;
export const newsWindow = 600000;

function localDay(ms) { return Math.floor((ms + CONFIG.timezoneOffsetHours * 3600000) / day); }

function nextTime(time, now, lastDay) {
 const [hour, minute] = time.split(":").map(Number);
 const offset = CONFIG.timezoneOffsetHours * 3600000;
 const midnight = localDay(now) * day - offset;
 const at = midnight + (hour * 60 + minute) * 60000;
 return at > now && localDay(at) !== lastDay ? at : at + day;
}

export function publishNews(plan, deadline = Date.now() + newsWindow, player = null) {
 const preset = newsPreset(plan.presetId);
 if (!preset || deadline <= Date.now()) return false;
 const node = {id: "news_" + plan.id, name: plan.name, dimension: plan.dimension, location: plan.location};
 return WorldEventManager.start(node, preset.eventTemplateId, player, {
  newsPresetId: preset.id, locationName: plan.name, waitForPlayers: true, deadline
 });
}

export class NewsSchedule {
 static timer;
 static list() {
  return JSON.parse(world.getDynamicProperty(key) || "[]");
 }
 static save(rows) {
  world.setDynamicProperty(key, JSON.stringify(rows));
  this.arm(rows);
 }
 static put(plan) {
  const rows = this.list();
  const previous = rows.find(p => p.id === plan.id);
  const now = Date.now();
  const lastDay = previous?.lastDay;
  const next = {...plan,lastDay,nextAt:nextTime(plan.time,now,lastDay)};
  if (previous) Object.assign(previous,next);
  else rows.push(next);
  this.save(rows);
 }
 static remove(id) {
  this.save(this.list().filter(p => p.id !== id));
 }
 static initialize() {
  const now = Date.now();
  const rows = this.list();
  // Missed while offline: restart from the next future occurrence.
  for (const row of rows) if (row.nextAt <= now) row.nextAt = nextTime(row.time, now,row.lastDay);
  if (rows.length) this.save(rows);
 }
 static arm(rows) {
  if (this.timer !== undefined) system.clearRun(this.timer);
  this.timer = undefined;
  const at = Math.min(...rows.filter(p => p.enabled).map(p => p.nextAt));
  if (!Number.isFinite(at)) return;
  this.timer = system.runTimeout(() => this.fire(), Math.max(1, Math.ceil((at - Date.now()) / 50)));
 }
 static fire() {
  this.timer = undefined;
  const now = Date.now(), rows = this.list();
  const due = rows.filter(p => p.enabled && p.nextAt <= now);
  if (!due.length) return this.arm(rows);
  const jobs = due.map(row => ({row, deadline:row.nextAt + newsWindow}));
  for (const row of due) {
   row.lastDay = localDay(row.nextAt);
   row.nextAt = nextTime(row.time,now,row.lastDay);
  }
  this.save(rows); // Claim this occurrence before announcing or spawning.
  for (const {row,deadline} of jobs) {
   if (deadline <= now) continue;
   try {
    if (!publishNews(row,deadline)) console.warn("[DailyEvents] 排期未发布（区域限制或事件冲突）",row.id);
   } catch (error) { console.warn("[DailyEvents] 排期发布失败",row.id,error); }
  }
 }
}
