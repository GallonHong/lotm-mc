import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUNS} from '../test_guns_bp/scripts/data/guns.js';
const src=readFileSync(new URL('../test_guns_bp/scripts/feature/ui.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export function ','function ');
const group=ids=>({supports:g=>ids.includes(g.id.slice(9)),status:()=> 'active',cooldown:()=>13,getRemainingCooldown:()=>13});
const ui=new Function('Heavy','LegendaryGunSkills','Guts','BloodPact','Demon','const isPvpParticipant=()=>false;'+src+';return {bindSkillCooldown,showAmmoHUD,showReloadingHUD,showOutOfAmmoHUD}')(group(['m134','mgl','arc_emitter']),group(['type19_scroll','dualblade_saint','kc17_creation','malorian_3516']),{status:()=>'冷却 13s'},{casting:()=>false,level:()=>1,balance:()=>({loaded:1,reserve:2})},{live:()=>false,cooldown:()=>13});
let last='';
const player={getDynamicProperty(){},onScreenDisplay:{setActionBar(t){last=t}}};
ui.bindSkillCooldown(()=>13);
const skills=GUNS.filter(g=>g.hasSkill);
assert.equal(skills.length,12);
for(const gun of skills){
 for(const fn of [ui.showAmmoHUD,ui.showReloadingHUD,ui.showOutOfAmmoHUD]){
  last='';fn(player,gun,.5);
  const timer=gun.bloodPact?'恶魔夺舍 13秒':'冷却 13s';
  assert(last.startsWith('【弹药栏】')&&last.includes(timer),gun.id);
  assert.equal(last.split(timer).length,2);
 }
}
console.log('12 active skill HUD routes checked for firing, empty and reload.');
