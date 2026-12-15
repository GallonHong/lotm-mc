import { GunVisuals } from './gunVisuals.js';
import { EquipmentWear } from './equipmentWear.js';
import { pvpCanAttack, isPvpParticipant, pvpMatch } from './utils/pvpRules.js';
import { world, system, EntityDamageCause, MolangVariableMap } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { isProtectedTeammate } from './utils/teamRules.js';
import { ArmorEngine } from './armorEngine.js';
import { DamageHandler } from './damageHandler.js';

// One client-side flight per scheduled impact. Clock age zero is tick 16.
const launches=[30,33,36,39,42,45,49,52,55,58,61,64,67,70,74,76,78,80,82,84,86,88,90,108];
const colours=[[1,.66,.16],[.35,.82,1],[.68,.36,1],[1,.9,.55]];
function sound(dim,key,pos,volume=1,pitch=1){
 try{dim.playSound('test_gun.star_'+key,pos,{volume,pitch});}catch{}
}
function show(dim,key,pos,vars){
 try{dim.spawnParticle('test_gun:stellar_'+key,pos,vars);}catch{}
}
function surface(dim,pos,up,down){
 const x=Math.floor(pos.x),z=Math.floor(pos.z),y=Math.floor(pos.y);
 try{
  const ceiling=Math.min(y+up, (dim.heightRange?.max??320)-1);
  const hit=dim.getBlockFromRay({x:x+.5,y:ceiling+.95,z:z+.5},{x:0,y:-1,z:0},
    {maxDistance:up+down+1,includeLiquidBlocks:false,includePassableBlocks:false});
  if(hit?.block)return hit.block.location.y+1;
  const block=dim.getBlock({x,y,z});
  return block?pos.y:null;
 }catch{return null;}
}
function removeClock(b){
 try{b.clock?.remove();}catch{}
 b.clock=null;
}
export class ArtilleryEngine {
 static COOLDOWN_TICKS = 30 * 20;
 static SHELL_BASE_DAMAGE = 20;
 static FINAL_DAMAGE = 60;
 static cooldowns = new Map(); // playerId -> remainingTicks
 static activeBarrages = [];  // Array of active barrage tasks
 static fallingShells = [];  // Array of shells currently in mid-air descent
 static isMenuOpen = new Set(); // playerId lock to prevent duplicate popups
 static lastOpenTime = new Map(); // playerId -> timestamp for debounce

 /**
  * 打开星盘定位菜单 (带严格防重复弹窗机制)
  * @param {Player} player 
  */
 static openMenu(player) {
  if (!pvpCanAttack(player)) return;
  if (!player || !player.isValid) return;
  if (this.isMenuOpen.has(player.id)) return;
  GunVisuals.cancelInspect(player);

  const now = Date.now();
  const last = this.lastOpenTime.get(player.id) || 0;
  if (now - last < 800) return; // 800ms 严格防抖
  this.lastOpenTime.set(player.id, now);

  const cd = this.cooldowns.get(player.id) || 0;
  if (cd > 0) return;


  this.isMenuOpen.add(player.id);

  const pLoc = player.location;
  const viewDir = player.getViewDirection();
  const headLoc = player.getHeadLocation();

  // 1. 预先计算准星瞄准点 (通过射线检测地面)
  let crosshairPos = null;
  try {
   const blockHit = player.dimension.getBlockFromRay(headLoc, viewDir, {
    maxDistance: 80,
    includePassableBlocks: false,
    includeLiquidBlocks: false
   });
   if (blockHit && blockHit.block) {
    crosshairPos = {
     x: blockHit.block.location.x + 0.5,
     y: blockHit.block.location.y + 1.0,
     z: blockHit.block.location.z + 0.5
    };
   }
  } catch {}

  if (!crosshairPos) {
   crosshairPos = {
    x: pLoc.x + viewDir.x * 25,
    y: pLoc.y,
    z: pLoc.z + viewDir.z * 25
   };
  }

  // 2. 预先计算正前方 30 格与 50 格
  const pos30 = {
   x: pLoc.x + viewDir.x * 30,
   y: pLoc.y,
   z: pLoc.z + viewDir.z * 30
  };
  const pos50 = {
   x: pLoc.x + viewDir.x * 50,
   y: pLoc.y,
   z: pLoc.z + viewDir.z * 50
  };

  const form = new ActionFormData();
  form.title('§6星陨时刻 · 星盘定位§r');
  form.body(`§7选择星陨中心，蓝色光环标记落星区域。\n§8(提示: 23颗流星每颗${this.SHELL_BASE_DAMAGE}伤，终焉星核${this.FINAL_DAMAGE}伤，冷却30秒，消耗10耐久，不破坏地形)§r`);

  form.button(`§e【准星目标】锁定当前瞄准点\n§8(${crosshairPos.x.toFixed(0)}, ${crosshairPos.y.toFixed(0)}, ${crosshairPos.z.toFixed(0)})`, 'textures/ui/starfall/target');
  form.button(`§b【中程压制】自身正前方 30 格\n§8(${pos30.x.toFixed(0)}, ${pos30.y.toFixed(0)}, ${pos30.z.toFixed(0)})`, 'textures/ui/starfall/mid');
  form.button(`§c【远程覆盖】自身正前方 50 格\n§8(${pos50.x.toFixed(0)}, ${pos50.y.toFixed(0)}, ${pos50.z.toFixed(0)})`, 'textures/ui/starfall/far');

  const menuDimension=player.dimension.id;
  const menuMatch = pvpMatch(player), menuParticipant = isPvpParticipant(player);
  form.show(player).then(res => {
   this.isMenuOpen.delete(player.id);
   if (!player.isValid || player.dimension.id!==menuDimension || !pvpCanAttack(player) || menuMatch !== pvpMatch(player) || menuParticipant !== isPvpParticipant(player)) return;
   if (res.canceled || typeof res.selection !== 'number') return;

   let targetLoc = crosshairPos;
   let modeName = '准星锁定区域';

   if (res.selection === 1) {
    targetLoc = pos30;
    modeName = '正前方 30 格';
   } else if (res.selection === 2) {
    targetLoc = pos50;
    modeName = '正前方 50 格';
   }

   this.startBarrage(player, targetLoc, modeName);
  }).catch(() => {
   this.isMenuOpen.delete(player.id);
  });
 }

 /**
  * 星陨时刻消耗 10 点枪械耐久
  */
 static deductSkillDurability(player, amount = 10) {
  if (!player || !player.isValid) return;
  try {
   const equippable = player.getComponent('minecraft:equippable');
   if (!equippable) return;

   const mainhand = equippable.getEquipment('Mainhand');
   if (!mainhand || mainhand.typeId !== 'test_gun:ak47_commander') return;

   const durComp = mainhand.getComponent('minecraft:durability');
   if (!durComp) return;

   const currentDamage = durComp.damage || 0;
   const maxDur = durComp.maxDurability || 2100;
   const nextDamage = currentDamage + amount;

   if (nextDamage >= maxDur) {
    equippable.setEquipment('Mainhand', undefined);
    player.dimension.playSound('random.break', player.location, { volume: 1.2, pitch: 0.85 });
    player.onScreenDisplay?.setActionBar?.('§c你的【AKM「群星」】已磨损报废!§r');
   } else {
    durComp.damage = nextDamage;
    equippable.setEquipment('Mainhand', mainhand);
   }
  } catch (err) {
   console.warn('deductSkillDurability error:', err);
  }
 }

 /**
  * 启动星陨时刻
  */
 static startBarrage(player, centerLoc, modeName) {
  if (!pvpCanAttack(player)) return;
  if (!player || !player.isValid || !centerLoc) return;

  // 弹窗确认时再次检查，避免重复回调或切枪后无耐久成本释放。
  if ((this.cooldowns.get(player.id) || 0) > 0) return;
  const bot=player.typeId==='apoc:pvp_bot';
  if(bot&&(!player.hasTag('pvp:gun:test_gun:ak47_commander')||!isPvpParticipant(player)))return;
  if(!bot)try {
   const mainhand = player.getComponent('minecraft:equippable')?.getEquipment('Mainhand');
   if (mainhand?.typeId !== 'test_gun:ak47_commander') return;
  } catch { return; }

  const dim=player.dimension, groundY=surface(dim,centerLoc,10,15);
  if(groundY==null){
   player.sendMessage?.('§7目标区域尚未加载，请重新定位。');return;
  }
  const center={x:centerLoc.x,y:groundY+.1,z:centerLoc.z};
  const sky={...center,y:Math.min(center.y+25,(dim.heightRange?.max??320)-2)};
  if(sky.y-center.y<6){player.sendMessage?.('§7这里没有足够的空间展开星盘。');return;}
  this.cooldowns.set(player.id,this.COOLDOWN_TICKS);
  if(!bot){this.deductSkillDurability(player,10);GunVisuals.starWind(player);}
  this.activeBarrages.push({dim,center,sky,player,shooterId:player.id,match:pvpMatch(player),
   age:0,index:0,angle:Math.random()*Math.PI*2,clock:null});
  sound(dim,'wind',player.location);
  show(dim,'warning',center);
  try{player.onScreenDisplay.setActionBar('§6【星陨时刻】§f'+modeName+' §b· 星盘已锁定');}catch{}
 }

 static cancel(id){
  const i=this.activeBarrages.findIndex(b=>b.shooterId===id);
  if(i>=0){
   removeClock(this.activeBarrages[i]);
   this.activeBarrages.splice(i,1);
   this.fallingShells=this.fallingShells.filter(f=>f.shooterId!==id);
  }
  this.isMenuOpen.delete(id);
  this.lastOpenTime.delete(id);
 }
 static tick(){
  for(const [id,cd] of this.cooldowns){
   if(cd>1){this.cooldowns.set(id,cd-1);continue;}
   this.cooldowns.delete(id);

  }
  if(!this.activeBarrages.length&&!this.fallingShells.length)return;
  for(let i=this.activeBarrages.length-1;i>=0;i--){
   const b=this.activeBarrages[i],p=b.player;
   try{
    if(!p.isValid||p.dimension.id!==b.dim.id||!pvpCanAttack(p)||pvpMatch(p)!==b.match){
     this.cancel(b.shooterId);continue;
    }
    const t=++b.age;
    if(t===16){
     try{b.clock=b.dim.spawnEntity('test_gun:star_clock',b.sky);}catch{}
     sound(b.dim,'open',p.location);
    }
    if(t===100)sound(b.dim,'bell',p.location);
    if(t===108)show(b.dim,'nova',b.sky);
    if(t===launches[b.index])this.spawnFallingShell(b,b.index++);
    if(t>=126){removeClock(b);this.activeBarrages.splice(i,1);}
   }catch{this.cancel(b.shooterId);}
  }
  for(let i=this.fallingShells.length-1;i>=0;i--){
   const shell=this.fallingShells[i];
   if(--shell.delay>0)continue;
   this.fallingShells.splice(i,1);
   this.explodeShell(shell);
  }
 }
 static spawnFallingShell(b,i){
  const last=i===23,phase=i<6?0:i<14?1:last?3:2;
  const angle=b.angle+2.399963*i;
  // Stagger the three rings. Each ordinary impact still has its own height check.
  const radius=last?0:Math.sqrt((i*7%23+Math.random())/23)*8;
  const x=b.center.x+radius*Math.cos(angle),z=b.center.z+radius*Math.sin(angle);
  const y=last?b.center.y:surface(b.dim,{x,y:b.center.y,z},8,10);
  if(y==null)return;
  const targetY=last?y:y+.1;
  const ticks=last?10:8;
  this.fallingShells.push({dim:b.dim,shooterId:b.shooterId,player:b.player,x,z,targetY,phase,
   delay:ticks+1,damage:last?this.FINAL_DAMAGE:this.SHELL_BASE_DAMAGE});
  const start=last?b.sky:{x:b.sky.x+6.8*Math.cos(angle+.55),y:b.sky.y,z:b.sky.z+6.8*Math.sin(angle+.55)};
  try{
   const vars=new MolangVariableMap();
   for(const [key,val] of Object.entries({dx:x-start.x,dy:targetY-start.y,dz:z-start.z,seconds:ticks/20,
    red:colours[phase][0],green:colours[phase][1],blue:colours[phase][2],power:last?2.7:1})){
    vars.setFloat('variable.stellar_'+key,val);
   }
   show(b.dim,'meteor',start,vars);
   show(b.dim,'tail',start,vars);
  }catch{}
  if(!last&&i%3===0)sound(b.dim,'fall',{x,y:targetY+5,z},.85,1.08-.055*phase);
 }
 static explodeShell(shell){
  const dim=shell.dim,shooter=shell.player;
  const impactLoc={x:shell.x,y:shell.targetY,z:shell.z};
  const last=shell.phase===3;
  show(dim,last?'nova':'flare',impactLoc);
  show(dim,last?'halo':'ripple',impactLoc);
  if(last){show(dim,'pillar',impactLoc);show(dim,'dust',impactLoc);}
  show(dim,'burst',impactLoc);
  const key=last?'final':'hit',pitch=last ? .92:1.09-shell.phase*.07;
  sound(dim,key,impactLoc,last?1:.62,pitch);
  // Keep the caster's distant mix audible without doubling nearby impacts.
  try{
   const p=shooter.location,d=Math.hypot(p.x-shell.x,p.y-shell.targetY,p.z-shell.z);
   // Fade in as the positional sound recedes. Full caster level at the 30/50 block presets.
   if(d>12)shooter.playSound('test_gun.star_'+key,{volume:Math.min(1,(d-12)/18)*(last ? .92:.44),pitch});
  }catch{}

  const splashRadius = 4.0;
  const shellDmg = shell.damage || this.SHELL_BASE_DAMAGE;

  try {
   const entities = dim.getEntities({
    location: impactLoc,
    maxDistance: splashRadius
   });

   for (const ent of entities) {
    if (!ent || !ent.isValid || ent.typeId === 'test_gun:star_clock') continue;
    if (ent.typeId === 'minecraft:item' || ent.typeId === 'minecraft:xp_orb') continue;
    if (isProtectedTeammate(shooter, ent)) continue;
    // 无差别地毯轰炸：自身进入轰炸区同样受到迫击炮溅射伤害与击退

    // 爆炸规则：50% 真实伤害 (冲击波无视常规护甲)，50% 破片伤害 (常规护甲减免)
    // 专门的防爆装甲 (Blast Reduction) 可减免全额爆炸伤害 (含真实伤害)
    const rawDamage = shellDmg;
    const trueDamage = rawDamage * 0.50;
    const reducibleDamage = rawDamage * 0.50;

    const armorPoints = DamageHandler.estimateArmorPoints(ent);
    const reducedNormalDamage = DamageHandler.calculateArmorReduction(reducibleDamage, armorPoints, 0.50, 0.35);
    const subtotalDamage = trueDamage + reducedNormalDamage;

    const blastRed = ArmorEngine.getBlastReduction(ent);
    const finalDmg = Math.max(1.0, Math.round(subtotalDamage * (1.0 - blastRed) * 10) / 10);

    try {
     EquipmentWear.apply(ent, finalDmg, {
      cause: EntityDamageCause.override,
      damagingEntity: (shooter && shooter.isValid) ? shooter : undefined
     });
    } catch {
     // Do not retry a failed hit without its source/protection metadata.
    }

    try {
     const kbRes = ArmorEngine.getKnockbackResistance(ent);
     if (kbRes >= 1.0) {
      ent.clearVelocity();
      system.run(() => {
       if (ent.isValid) ent.clearVelocity();
      });
     } else {
      const remainingFactor = Math.max(0, 1.0 - kbRes);
      const el = ent.location;
      const kx = (el.x - impactLoc.x) * 0.25;
      const kz = (el.z - impactLoc.z) * 0.25;
      const kl = Math.hypot(kx, kz);
      if (kl > 1e-6) ent.applyKnockback({ x: (kx / kl) * 0.4 * remainingFactor, z: (kz / kl) * 0.4 * remainingFactor }, 0.15 * remainingFactor);
     }
    } catch {}
   }
  } catch (err) {
   console.warn('Shell splash error:', err);
  }
 }
}
