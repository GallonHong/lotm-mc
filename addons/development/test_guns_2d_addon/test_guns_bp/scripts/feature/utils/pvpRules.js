/** Cross-pack PvP contract. No dependency on SAPI-owned dynamic properties. */
export const PVP_BACKUP_KEY = 'tg_pvp_transaction_v1';
export const PVP_AMMO_PREFIX = 'tg_pvp_ammo_';
export function hasTag(entity, tag) {
 try { return !!entity?.hasTag(tag); } catch { return false; }
}
export function isPvpParticipant(entity) { return hasTag(entity, 'pvp:participant'); }
export function isPvpDowned(entity) { return isPvpParticipant(entity) && hasTag(entity, 'pvp:downed'); }
/** Shared downed states suppress recovery and defensive passives, not damage eligibility. */
export function isCombatDowned(entity) {
 return isPvpDowned(entity) || ['apoc:downed', 'apoc_downed', 'apoc:downed_pending'].some(tag => hasTag(entity, tag));
}
export function pvpMatch(entity) {
 try { return entity?.getTags().find(tag => tag.startsWith('pvp:match:'))?.slice(10) || ''; }
 catch { return ''; }
}
export function pvpTeam(entity) {
 if (hasTag(entity, 'pvp:team:red')) return 'red';
 if (hasTag(entity, 'pvp:team:blue')) return 'blue';
 return '';
}
export function pvpCanOperate(player) {
 if (isCombatDowned(player)) return false;
 if (!isPvpParticipant(player)) return true;
 return hasTag(player, 'pvp:active') && hasTag(player, 'pvp:guns_ready') &&
  !hasTag(player, 'pvp:dead') && !isPvpDowned(player) && !hasTag(player, 'pvp:guns_finished') && !!pvpMatch(player);
}
export function pvpCanAttack(player) {
 if (hasTag(player, 'tg:rail_stunned')) return false;
 return pvpCanOperate(player) && (!isPvpParticipant(player) || !hasTag(player, 'pvp:protected'));
}
// Virtual reserves live in the same transaction namespace as PvP magazines.
const specialStock={rpg:[3,1],javelin:[2,1],m79:[6,1],mgl:[12,2],flamethrower:[180,45],
 arc_emitter:[150,38],m134:[450,110],liegui:[10,2],night_owl:[40,10]};
export function stockSpec(g){
 const id=g.id.slice(9),s=specialStock[id];
 if(s)return {cap:s[0]-(g.nightOwl?0:g.maxAmmo),add:s[1],special:true};
 const cap=({echo_single:30,scrap_single:48,rpk:300,pkm:300})[id]??
  ({pistol:90,smg:240,shotgun:48,lmg:300,sniper:g.maxAmmo<=5?35:60})[g.type]??210;
 return {cap,add:cap,special:false};
}
const reserveKey=g=>PVP_AMMO_PREFIX+'reserve_'+g.id.slice(9);
export function reserveRounds(p,g){
 if(!g||!isPvpParticipant(p))return 0;
 const n=p.getDynamicProperty(reserveKey(g));
 return n===undefined?stockSpec(g).cap:Math.max(0,Number(n)||0);
}
export function takeReserve(p,g,n){
 if(!g||!isPvpParticipant(p)||!pvpCanOperate(p)||!(n>0))return 0;
 const left=reserveRounds(p,g),debit=Math.min(left,n);
 if(debit)p.setDynamicProperty(reserveKey(g),left-debit);
 return debit;
}
export function supplyReserve(p,g,mag){
 const s=stockSpec(g),left=reserveRounds(p,g);
 const cap=s.cap+(s.special?Math.max(0,g.maxAmmo-mag):0);
 if(left<cap)p.setDynamicProperty(reserveKey(g),Math.min(cap,left+s.add));
}

/** Only the current match's copied equipment is valid in a match. Stale match
 * items cannot be used in survival. Uses public tags/lore, never a SAPI service. */
export function pvpWeaponAllowed(player, item) {
 try {
  const markers = (item?.getLore?.() || []).filter(line => line.startsWith('PVP_MATCH:'));
  if (!isPvpParticipant(player)) return markers.length === 0;
  return pvpCanOperate(player) && markers.length === 1 &&
   markers[0] === 'PVP_MATCH:' + pvpMatch(player);
 } catch { return false; }
}
/** null: ordinary gameplay; boolean: PvP determines whether the attack is blocked. */
export function pvpBlocksDamage(attacker, target) {
 // Pending respawn/downing is a transition, not a finishable downed target.
 if (hasTag(target, 'apoc:downed_pending')) return true;
 const ap = isPvpParticipant(attacker), tp = isPvpParticipant(target);
 if (!ap && !tp) return null;
 // Non-player mobs have no match/team tags. Keep spectators, bots and protected entities isolated.
 if (ap && !tp && target?.typeId?.startsWith('minecraft:') && target.typeId!=='minecraft:player' &&
     hasTag(attacker,'pvp:active') && !hasTag(attacker,'pvp:dead') && !hasTag(attacker,'pvp:downed') &&
     !hasTag(attacker,'pvp:protected') && target.matches?.({families:['monster']})) return false;
 if (!ap || !tp || !attacker || !target) return true;
 const team=pvpTeam(attacker), other=pvpTeam(target);
 if(!team || !other || team===other)return true;
 const match=pvpMatch(attacker);
 return !match || !hasTag(target,'pvp:match:'+match) || !hasTag(attacker, 'pvp:active') || !hasTag(target, 'pvp:active') ||
  // Downed players cannot attack, but remain valid enemy targets for finishing.
  hasTag(attacker, 'pvp:dead') || hasTag(attacker,'pvp:downed') || hasTag(target, 'pvp:dead') ||
  hasTag(attacker, 'pvp:protected') || hasTag(target, 'pvp:protected');
}
// Automatic targeting and skill charges require a standing opponent. Direct
// damage keeps its separate rule allowing an enemy to finish a downed target.
export function canTargetPvpBot(player, target) {
 try {
  return !!(target?.isValid && target.typeId === 'apoc:pvp_bot' && hasTag(target,'pvp:bot') &&
   player?.isValid && player.dimension.id === target.dimension.id && isPvpParticipant(player) &&
   pvpCanAttack(player) && !isCombatDowned(target) && pvpBlocksDamage(player,target) === false &&
   target.getComponent('minecraft:health')?.currentValue > 0);
 } catch { return false; }
}
export function ammoKey(player, normalKey) {
 return isPvpParticipant(player) ? PVP_AMMO_PREFIX + normalKey.slice('tg_ammo_'.length) : normalKey;
}
