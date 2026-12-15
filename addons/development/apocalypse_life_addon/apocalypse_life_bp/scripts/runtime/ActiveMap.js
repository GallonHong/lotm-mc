import { system } from '@minecraft/server';

// State owns its timer. Populating a map starts one loop; deleting the final
// entry (including from inside the callback) releases it immediately.
// Do not schedule anything at module evaluation or while the map is empty.
export class ActiveMap extends Map {
 constructor(period, update) {
  super();
  this.period=period;
  this.update=update;
  this.runId=undefined;
 }
 set(key,value) {
  super.set(key,value);
  if(this.runId===undefined){
   this.runId=system.runInterval(()=>this.update(),this.period);
  }
  return this;
 }
 delete(key) {
  const removed=super.delete(key);
  if(removed&&!this.size)this.stop();
  return removed;
 }
 clear() {
  super.clear();
  this.stop();
 }
 stop() {
  if(this.runId===undefined)return;
  system.clearRun(this.runId);
  this.runId=undefined;
 }
}
