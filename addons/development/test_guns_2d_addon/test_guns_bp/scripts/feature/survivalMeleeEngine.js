import { world, system, EquipmentSlot } from '@minecraft/server';
import { SURVIVAL_MELEE } from '../data/survivalMelee.js';
import { ComboTracker, createComboAttack, createHeavyAttack } from '../vendor/fieryCombatCore.js';
import { MeleeTechniquesClient } from './meleeTechniquesClient.js';
import { EquipmentWear } from './equipmentWear.js';
import { pvpCanAttack, pvpWeaponAllowed } from './utils/pvpRules.js';

function valid(entity) {
  try { return !!entity && (typeof entity.isValid === 'function' ? entity.isValid() : entity.isValid === true); }
  catch { return false; }
}
function alive(entity) {
  try { return valid(entity) && (entity.getComponent('minecraft:health')?.currentValue ?? 0) > 0; }
  catch { return false; }
}
function inRaid(p){return p.hasTag('sapi_manor_raider')||p.hasTag('pvp:active');}
function canAttack(player) {
  return alive(player) && pvpCanAttack(player) && String(player.getGameMode?.()).toLowerCase() !== 'spectator';
}
function hand(player) { return player.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Mainhand); }
function subscribe(name, fn) {
  const signal = world.afterEvents?.[name];
  if (signal?.subscribe) signal.subscribe(fn);
}

import { showAmmoActionBar } from './ui.js';
import { DamageHandler } from './damageHandler.js';
import { GunVisuals } from './gunVisuals.js';
const SAW='test_gun:chainsaw',AXE='test_gun:tactical_axe';
const heldUses=new Map();
function release(id){
 const op=heldUses.get(id);if(!op)return;
 heldUses.delete(id);
 if(op.type===SAW)try{op.p.playSound('test_gun.saw_stop');}catch{}
}
function guard(p){
 const op=heldUses.get(p.id);
 return op?.type===AXE && op.slot===p.selectedSlotIndex && op.end>system.currentTick &&
  !p.isSneaking && canAttack(p) && hand(p)?.typeId===AXE;
}
// Battery state is persisted on the item. Stowed saws recharge lazily.
function charge(item,now){
 const spent=Number(item.getDynamicProperty('tg:saw_spent')||0);
 const rested=Math.max(0,now-Number(item.getDynamicProperty('tg:saw_rest')??now));
 return Math.min(100,100-spent+Math.floor(rested/2));
}
export class SurvivalMeleeEngine {
  static combos = new ComboTracker();
  static states = new Map();
  static serial = 0;
  static initialized = false;

  static init() {
    if (this.initialized) return;
    this.initialized = true;
    MeleeTechniquesClient.init();
    DamageHandler.axeGuard=guard;
    world.beforeEvents.entityHurt?.subscribe(e=>{
      const p=e.hurtEntity,from=e.damageSource?.damagingEntity,cause=e.damageSource?.cause;
      if(cause==='entityAttack' && from?.typeId==='minecraft:player' && SURVIVAL_MELEE[hand(from)?.typeId]){
        e.cancel=true;
        const slot=from.selectedSlotIndex,type=hand(from)?.typeId;
        system.run(()=>{if(valid(from)&&from.selectedSlotIndex===slot&&hand(from)?.typeId===type)this.light(from);});
        return;
      }
      // Scripted hits already settled in DamageHandler use override. Native melee and
      // arrows are resolved before the hit, with only wear, sound and particles deferred.
      if(e.cancel||!from||!(e.damage>0)||!['minecraft:player','apoc:pvp_bot'].includes(p?.typeId)||
        !['entityAttack','maceSmash','ramAttack','projectile','entityExplosion'].includes(cause))return;
      const melee=cause!=='projectile'&&cause!=='entityExplosion';
      const block=DamageHandler.resolveShieldHit(p,from,e.damage,p.location,{category:melee?'melee':'ranged'});
      if(!(block.blockedDamage>0))return;
      const wear=block.slot?EquipmentWear.snapshot(p,0,block.slot,block.blockedDamage,false):null;
      if(block.damage<=0)e.cancel=true;else e.damage=block.damage;
      system.run(()=>{
        if(!valid(p))return;
        if(wear)EquipmentWear.commit(p,wear);
        block.respond?.();
      });
    });
    subscribe('playerSwingStart',({player,swingSource,heldItemStack})=>{
      if(!['Attack','Mine','None'].includes(swingSource)||!SURVIVAL_MELEE[heldItemStack?.typeId??hand(player)?.typeId])return;
      this.light(player);
    });
    subscribe('entityHitEntity',e=>{if(e.damagingEntity?.typeId==='minecraft:player')this.light(e.damagingEntity);});
    subscribe('entityHitBlock',e=>{const p=e.damagingEntity;if(p?.typeId==='minecraft:player'&&(inRaid(p)||['minecraft:short_grass','minecraft:tall_grass','minecraft:tallgrass','minecraft:fern','minecraft:large_fern'].includes(e.hitBlock?.typeId)))this.light(p);});
    subscribe('itemStartUse',e=>this.use(e.source,e.itemStack));
    subscribe('itemUse',e=>{
      if(e.itemStack?.typeId!==AXE&&e.itemStack?.typeId!==SAW)this.use(e.source,e.itemStack);
    });
    for(const event of ['itemStopUse','itemReleaseUse'])subscribe(event,e=>release(e.source?.id));
    world.beforeEvents.playerInteractWithBlock?.subscribe(e=>{
      const p=e.player,id=e.itemStack?.typeId;
      if(!SURVIVAL_MELEE[id])return;
      const foliage=['minecraft:short_grass','minecraft:tall_grass','minecraft:tallgrass','minecraft:fern','minecraft:large_fern'].includes(e.block?.typeId);
      if(!foliage&&!inRaid(p))return;
      e.cancel=true;
      if(e.isFirstEvent===false&&id!==SAW&&id!==AXE)return;
      const slot=p.selectedSlotIndex;
      system.run(()=>{if(valid(p)&&p.selectedSlotIndex===slot&&hand(p)?.typeId===id&&(foliage||inRaid(p)))this.use(p,hand(p),true);});
    });
    subscribe('playerLeave', event => this.clear(event.playerId));
    subscribe('entityDie', event => {
      const id = event.deadEntity?.id;
      if (id) this.clear(id);
    });
  }

  static wake() {
    if (this.timer === undefined) this.timer = system.runInterval(() => {
      this.tick();
      if (!heldUses.size && !this.states.size && !MeleeTechniquesClient.pending.size && !MeleeTechniquesClient.sessions.size) {
        system.clearRun(this.timer);
        this.timer = undefined;
      }
    }, 1);
  }

  static clear(id) {
    release(id);
    const state = this.states.get(id);
    if (state) this.combos.reset(state.player);
    this.states.delete(id);
    MeleeTechniquesClient.clear(id);
  }

  static light(p){
    const item=hand(p);
    if(!SURVIVAL_MELEE[item?.typeId]||item.typeId===SAW||heldUses.has(p.id))return;
    this.start(p,item,false);
  }
  static use(p,item,block=false){
    const type=item?.typeId;
    if(!SURVIVAL_MELEE[type]||!canAttack(p)||!pvpWeaponAllowed(p,item))return;
    if(type!==SAW && (type!==AXE||p.isSneaking)){
      if(!heldUses.has(p.id))this.start(p,item,true);
      return;
    }
    const now=system.currentTick,prior=heldUses.get(p.id);
    if(prior&&prior.type===type&&prior.slot===p.selectedSlotIndex){
      if(!block)prior.native=true;
      prior.end=prior.native?now+1200:now+6;
      return;
    }
    const held=hand(p);if(held?.typeId!==type||this.states.get(p.id)?.pending)return;
    release(p.id);
    const op={p,type,slot:p.selectedSlotIndex,native:!block,end:now+(block?6:1200),next:now+12};
    if(type===SAW){
      this.prepareIdentity(p,held);
      op.identity=EquipmentWear.identity(hand(p));
      const clock=world.getAbsoluteTime();
      if(charge(held,clock)<(p.isSneaking?2:1))return p.onScreenDisplay.setActionBar('§e动力恢复中');
      if(p.isSneaking){
        const next=Number(p.getDynamicProperty('tg:saw_cd')||0);
        if(clock<next)return p.onScreenDisplay.setActionBar('§e过载冷却 '+Math.ceil((next-clock)/20)+' 秒');
        p.setDynamicProperty('tg:saw_cd',clock+612);op.until=now+132;
      }
      p.playSound('test_gun.saw_start');
    }
    heldUses.set(p.id,op);this.wake();
  }
  static spin(op,now){
    const {p,type,slot}=op;
    if(!valid(p)||p.selectedSlotIndex!==slot||now>=op.end)return release(p.id);
    if(now<op.next)return;
    const item=hand(p);
    if(item?.typeId!==type||!canAttack(p)||!pvpWeaponAllowed(p,item))return release(p.id);
    op.next=now+4;
    if(type===AXE)return;
    if(op.identity!==EquipmentWear.identity(item))return release(p.id);
    const hot=now<op.until,clock=world.getAbsoluteTime(),cost=hot?2:1;
    const energy=charge(item,clock);
    if(energy<cost){p.onScreenDisplay.setActionBar('§e动力耗尽 · 停机恢复');return release(p.id);}
    if(!this.start(p,item,false,hot))return;
    const slotRef=p.getComponent('minecraft:inventory').container.getSlot(slot);
    slotRef.setDynamicProperty('tg:saw_spent',100-energy+cost);
    slotRef.setDynamicProperty('tg:saw_rest',clock+24);
    this.states.get(p.id).pending.identity=op.identity=EquipmentWear.identity(hand(p));
    if(!op.sound||now>=op.sound){op.sound=now+14;p.playSound('test_gun.saw_loop',{volume:.55,pitch:hot?1.2:1});}

  }
  static start(player, item, heavy=false, hot=false) {
    const spec = SURVIVAL_MELEE[item?.typeId];
    if (!spec || !canAttack(player) || !pvpWeaponAllowed(player,item)) return false;
    const held = hand(player);
    if (held?.typeId !== item.typeId || !pvpWeaponAllowed(player,held)) return false;
    this.prepareIdentity(player,held);
    const now = system.currentTick;
    let state = this.states.get(player.id);
    if (!state) {
      state = { player, readyAt: 0, heavyReady: new Map(), pending: null };
      this.states.set(player.id, state);
      this.wake();
    }
    if (state.pending || now < state.readyAt) return false;

    if (heavy && now < (state.heavyReady.get(item.typeId) || 0)) {
      player.onScreenDisplay?.setActionBar?.(`§e重击冷却 ${Math.ceil((state.heavyReady.get(item.typeId) - now) / 20)} 秒`);
      return false;
    }
    const mode = heavy ? { ...spec, ...spec.heavy } : spec;
    const index = this.combos.next(player, item.typeId, spec.damage.length).index - 1;
    const attack = { attackCategory: heavy ? 'heavy' : 'combo', movementSpeed: 1, damagingDuration: mode.windup / 20 };
    const args = { attack, itemStack: held, selectedSlotIndex: player.selectedSlotIndex,
      comboIndex: index, comboTotal: spec.damage.length, currentTick: now, attackSpeed: 1 };
    // The original Fiery Combat functions construct the hit timing and combo descriptor.
    const pending = heavy ? createHeavyAttack(args) : createComboAttack(args);
    Object.assign(pending, { typeId: item.typeId, spec, mode, heavy, index, hot,
      identity: EquipmentWear.identity(held), initialWear: held.getComponent('minecraft:durability')?.damage ?? 0,
      dimensionId: player.dimension.id, context: EquipmentWear.context(player), resolved: false });
    state.pending = pending;
    state.readyAt = now + mode.windup + mode.recovery;
    if (heavy) state.heavyReady.set(item.typeId, now + spec.heavy.cooldown);
    else this.combos.record(player, item.typeId, index, spec.damage.length);
    if (heavy) this.combos.reset(player);
    if (!MeleeTechniquesClient.begin(player,pending,(accepted,hits)=>{
      if(accepted&&hits>0&&this.sameAttack(player,pending))this.wear(player,pending);
      if(!accepted||hits===0)this.combos.reset(player);
    })) {state.pending=null;this.combos.reset(player);return false;}
    GunVisuals.meleeStrike(player,item.typeId,index,heavy,mode.windup+mode.recovery);
    if(item.typeId===SAW)return true;
    try {
      player.dimension.playSound(heavy ? 'random.anvil_use' : spec.sound, player.location,
        { volume: heavy ? 0.65 : 0.7, pitch: heavy ? 0.8 : 1.05 + index * 0.1 });
    } catch {}

    return true;
  }

  static display(player,item,spec) {
    const type=item.typeId,now=system.currentTick;
    if(!item.getDynamicProperty('tg:melee_id')||item.getLore().some(line=>line.startsWith('SM_ID:')))this.prepareIdentity(player,item);
    const dur=item.getComponent('minecraft:durability');
    const state=this.states.get(player.id),op=heldUses.get(player.id);
    const active=state?.pending?.typeId===type?state.pending:null;
    const cd=Math.ceil(((state?.heavyReady.get(type)||0)-now)/20);
    const lines=['§6'+spec.name+'§r'];
    if(type===SAW){
      const power=charge(item,world.getAbsoluteTime()),remaining=Math.ceil(((op?.until||0)-now)/20);
      const cool=Math.ceil((Number(player.getDynamicProperty('tg:saw_cd')||0)-world.getAbsoluteTime())/20);
      lines.push('§e动力 §r'+(power>20?'§a':'§c')+power+'§f/100');
      if(remaining>0)lines.push('§6过载 '+remaining+' 秒');
      else if(cool>0)lines.push('§7过载冷却 '+cool+' 秒');
    }else{
      lines.push(type===AXE?'§e格挡 §a12'+(guard(player)?' §b举盾中':''):
        active?'§e'+(active.heavy?'重击':'连击 '+(active.index+1)+'/'+spec.damage.length):
        '§e连击 §f'+spec.damage.join(' / '));
      if(cd>0)lines.push('§7重击冷却 '+cd+' 秒');
    }
    if(dur){
      const left=Math.max(0,dur.maxDurability-dur.damage);
      lines.push('§d耐久:§r'+(left<dur.maxDurability*.25?'§c':'§a')+left+'§f/'+dur.maxDurability);
    }
    showAmmoActionBar(player,lines.join('\n'));
  }

  static prepareIdentity(player,item) {
    try{
      const lore=item.getLore?.()||[];
      const legacy=lore.find(x=>x.startsWith('SM_ID:'));
      const existing=item.getDynamicProperty('tg:melee_id');
      if(legacy||!existing){
        // Keep lore for the player and the escrow marker. Identity is private item metadata.
        if(!existing)item.setDynamicProperty('tg:melee_id',legacy?.slice(6)||Date.now()+'_'+system.currentTick+'_'+(++this.serial));
        if(legacy)item.setLore(lore.filter(x=>!x.startsWith('SM_ID:')));
        player.getComponent('minecraft:equippable').setEquipment(EquipmentSlot.Mainhand,item);
      }
      // Establish the right-use skill epoch after identity initialization.
      MeleeTechniquesClient.ensure(player,hand(player));
    }catch{}
  }

  static sameAttack(player, attack) {
    if (!canAttack(player) || !pvpWeaponAllowed(player,hand(player)) || player.selectedSlotIndex !== attack.selectedSlotIndex ||
        player.dimension.id !== attack.dimensionId || EquipmentWear.context(player) !== attack.context) return false;
    const held = hand(player);
    return held?.typeId === attack.typeId && EquipmentWear.identity(held) === attack.identity &&
      (held.getComponent('minecraft:durability')?.damage ?? 0) === attack.initialWear;
  }

  static tick() {
    MeleeTechniquesClient.prune();
    const now = system.currentTick;
    for(const op of heldUses.values())try{this.spin(op,now);}catch(err){release(op.p.id);console.warn('[Melee hold] '+err);}
    for (const [id, state] of this.states) {
      try {
        if (!alive(state.player)) { this.clear(id); continue; }
        const attack = state.pending;
        if (!attack) {
          if (now > state.readyAt + 200) this.clear(id);
          continue;
        }
        if (!this.sameAttack(state.player, attack)) {
          state.pending = null;
          MeleeTechniquesClient.clear(id);
          this.combos.reset(state.player);
          continue;
        }
        if (now < attack.damagingTick) continue;
        state.pending = null; // Clear before any callback to prevent re-entrancy/double damage.
        this.resolve(state.player, attack);
      } catch (error) {
        this.clear(id);
        console.warn('[Survival Melee] tick:', error);
      }
    }
  }

  static wear(player, attack) {
    if (String(player.getGameMode?.()).toLowerCase() === 'creative') return;
    const eq = player.getComponent('minecraft:equippable'), held = hand(player);
    if (!held || EquipmentWear.identity(held) !== attack.identity) return;
    const durability = held.getComponent('minecraft:durability');
    if (!durability) return;
    let level = 0;
    try { level = held.getComponent('minecraft:enchantable')?.getEnchantment('unbreaking')?.level || 0; } catch {}
    let wear = 0;
    for (let i = 0; i < (attack.heavy ? 3 : 1); i++) if (Math.random() < 1 / (level + 1)) wear++;
    const next = durability.damage + wear;
    if (next >= durability.maxDurability) {
      eq.setEquipment(EquipmentSlot.Mainhand, undefined);
      try { player.dimension.playSound('random.break', player.location); } catch {}
    } else if (wear) {
      durability.damage = next;
      eq.setEquipment(EquipmentSlot.Mainhand, held);
    }
  }

  static resolve(player, attack) {
    if (!this.sameAttack(player, attack)) {this.combos.reset(player);MeleeTechniquesClient.clear(player.id);return;}
    if(!MeleeTechniquesClient.resolve(player,attack))this.combos.reset(player);
  }
}

system.run(() => SurvivalMeleeEngine.init());
