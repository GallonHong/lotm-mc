// OFFLINE QA COPY ONLY. Never import from a release pack.
// Copy this file into test_guns_bp/scripts/feature/ in the disposable world.
// Beside it, copy legendaryGunSkills.js as qa_legendary.js. Replace ONLY its
// DamageHandler import with the following isolated callback, including export:
// export const DamageHandler = { handleHit: (_, p, ...args) => p.qaHit(...args) };
// In the disposable main.js import './feature/pvp_skill_probe.js'. Set QA_TOKEN
// below only in that copy. Trigger once: /scriptevent qa:creation <same-token>
// Remove the import and both temporary files after closing the QA world.
import { system, world, ScriptEventSource } from '@minecraft/server';
import { LegendaryGunSkills as skills, DamageHandler as isolated } from './qa_legendary.js';
import { getHeldGun } from './utils/gunUtils.js';
import { isPvpParticipant, pvpCanAttack, pvpMatch, pvpTeam, pvpWeaponAllowed,
 isCombatDowned, canTargetPvpBot } from './utils/pvpRules.js';

const QA_TOKEN = '';
const KC = 'test_gun:kc17_creation';
const CHIPS = 'test_gun:creation_chips';
const ACTIVE = 'test_gun:creation_workshop';
const log = text => console.warn('[QA creation] ' + text);
const check = (ok, msg) => { if (!ok) throw Error(msg); };
const noop = () => {};

// The gameplay module receives a private player facade. All writes, effects
// and damage settlement terminate here. Real entities are only read.
function probe(player, gun, ally, enemy) {
 const dim = player.dimension;
 const properties = new Map();
 const hits = [];
 let accept = true, eye = player.getHeadLocation();
 const actor = {
  id: 'offline-probe:' + player.id, isValid: true, typeId: player.typeId,
  location: player.location,
  getTags: () => player.getTags(), hasTag: tag => player.hasTag(tag),
  getHeadLocation: () => eye, getViewDirection: () => player.getViewDirection(),
  getProperty: key => properties.get(key), setProperty: (key,value) => properties.set(key,value),
  dimension: {
   id: dim.id, playSound: noop, spawnParticle: noop,
   getEntities: query => dim.getEntities(query),
   getBlockFromRay: (start,dir,options) => dim.getBlockFromRay(start,dir,options)
  },
  qaHit(target, source) {
   hits.push({id:target.id, eligible:canTargetPvpBot(player,target), skill:!!source.skillDamage});
   return accept;
  }
 };
 const shoot = target => skills.directShot(actor,gun,target,eye,target.getHeadLocation());
 const chips = () => properties.get(CHIPS) ?? 0;
 const volley = label => {
  hits.length = 0;
  check(skills.activate(actor,gun) && properties.get(ACTIVE), 'activation rejected');
  skills.tick(actor,gun);
  check(hits.every(h => h.skill && h.eligible && h.id !== ally.id), 'invalid volley recipient');
  log(label + ' simulated_settlements=' + hits.length);
  return hits.length;
 };
 try {
  for (let i=0;i<5;i++) shoot(ally);
  check(hits.length===0 && chips()===0, 'ally reached settlement or charged');
  accept=false;
  shoot(enemy);
  check(hits.length===1 && chips()===0, 'rejected-hit path');
  accept=true;
  for (let i=1;i<=5;i++) {
   shoot(enemy);
   check(hits.length===i+1 && hits[i].id===enemy.id && !hits[i].skill && hits[i].eligible,
    'enemy callback missing at '+i);
   check(chips()===(i===5?1:0), 'threshold mismatch at '+i);
  }
  log('PASS ally=0 rejected=0 accepted_chips=0,0,0,0,1');
  const live = volley('player_view');
  check(chips()===2, 'expected two workshop emitters');
  // Independent, unmarked acquisition. Keep the real dimension query and
  // block raycast. This synthetic viewpoint is NOT the player's line of sight.
  skills.clearEntity(actor);
  const head = enemy.getHeadLocation();
  eye = {...head, y:head.y+0.25};
  const nearby = volley('synthetic_near_enemy_no_focus');
  check(nearby>0, 'no eligible target from near-enemy viewpoint');
  log('PASS isolated callbacks; player_view='+(live?'enemy selected':'NO SELECTION')+
   '; synthetic_view=enemy selected; native_damage=NOT TESTED');
 } finally {
  skills.clearEntity(actor);
  properties.clear();
  hits.length=0;
 }
}

let used=false;
function receive(event) {
 if (used || event.id!=='qa:creation' || event.message!==QA_TOKEN ||
     event.sourceType!==ScriptEventSource.Entity || event.sourceBlock || event.initiator) return;
 try {
  const player=event.sourceEntity;
  if (!player?.isValid || player.typeId!=='minecraft:player') return;
  const online=world.getAllPlayers();
  if (online.length!==1 || online[0].id!==player.id) return;
  const held=getHeldGun(player), match=pvpMatch(player), team=pvpTeam(player);
  if (!match || !team || !isPvpParticipant(player) || !pvpCanAttack(player) ||
      held?.gun?.id!==KC || !pvpWeaponAllowed(player,held.item)) {
   log('WAIT active solo participant with eligible KC17 required'); return;
  }
  const bots=player.dimension.getEntities({type:'apoc:pvp_bot',tags:['pvp:bot','pvp:participant','pvp:active']})
   .filter(e => e.isValid && pvpMatch(e)===match && pvpTeam(e) &&
    !isCombatDowned(e) && !e.hasTag('pvp:dead') && !e.hasTag('pvp:protected') &&
    e.getComponent('minecraft:health')?.currentValue>0);
  const ally=bots.find(e=>pvpTeam(e)===team);
  const enemy=bots.find(e=>pvpTeam(e)!==team);
  if (!ally || !enemy) { log('WAIT live same-match ally and enemy required'); return; }
  used=true;
  system.afterEvents.scriptEventReceive.unsubscribe(receive);
  const sentinel={};
  check(isolated.handleHit(null,{qaHit:()=>sentinel})===sentinel,'isolated adapter missing');
  check(!canTargetPvpBot(player,ally) && canTargetPvpBot(player,enemy),'bot eligibility');
  probe(player,held.gun,ally,enemy);
 } catch (error) { log('FAIL '+String(error)); }
}
if (/^[A-Za-z0-9]{16,64}$/.test(QA_TOKEN)) {
 system.afterEvents.scriptEventReceive.subscribe(receive);
 log('armed for one isolated run');
}
