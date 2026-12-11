import { FireMode } from './types.js';

// Single-shot balance, not DPS: common pistol 4.5, SMG 6.75, rifle/LMG 9.
// Conventional class tiers: common x1, rare x1.5, epic x2, legendary x3.
// Shotgun damage is PER PELLET (8 pellets): common 3, rare 4.5, epic 6, legendary 9.
// DBSS has a further x1.5 per-pellet boost; arc has a further x2 base boost.
// Heavy pistol, sniper, rocket and charged rail retain their distinct baselines.
// MGL uses x3 of the lowest existing grenade launcher (M79, a rare weapon).
// See docs/gun_balance.md for the complete values, exceptions and crafting audit.
export const GUNS = [
 // Common Quality
 {
  id: 'test_gun:ak47',
  name: 'AK-47',
  tier: 'common',
  type: 'rifle',
  mode: FireMode.AUTO,
  maxAmmo: 30,
  fireRate: 3,
  shootPower: 12.0,
  recoil: 0.22,
  reloadTime: 48,
  shootSound: 'test_gun.native_ak47_shoot',
  ammoTypeId: 'test_gun:ammo_rifle',
  projectileTypeId: 'test_gun:bullet_rifle',
  hasSkill: false,
  stats: { damage: 9, headshotMultiplier: 1.8, armorPenetration: 0.35, damageDropOff: 0.015, maxRange: 80, knockback: { x: 0.225, y: 0.1 } }
 },
 {
  id: 'test_gun:ak74u',
  name: 'AK-74',
  tier: 'common',
  type: 'rifle',
  mode: FireMode.AUTO,
  maxAmmo: 30,
  fireRate: 3,
  shootPower: 11.5,
  recoil: 0.18,
  reloadTime: 40,
  shootSound: 'test_gun.native_ak74u_shoot',
  ammoTypeId: 'test_gun:ammo_rifle',
  projectileTypeId: 'test_gun:bullet_rifle',
  hasSkill: false,
  stats: { damage: 9, headshotMultiplier: 1.75, armorPenetration: 0.30, damageDropOff: 0.02, maxRange: 65, knockback: { x: 0.175, y: 0.075 } }
 },
 // M870 is blue/rare; keep its array position for existing visual-index compatibility.
 {
  id: 'test_gun:shotgun',
  name: 'Remington M870',
  tier: 'rare',
  type: 'shotgun',
  mode: FireMode.SHOTGUN,
  maxAmmo: 8,
  fireRate: 16,
  shootPower: 9.0,
  recoil: 0.55,
  reloadTime: 60,
  shootSound: 'test_gun.native_shotgun_shoot',
  ammoTypeId: 'test_gun:ammo_shotgun',
  projectileTypeId: 'test_gun:bullet_shotgun',
  hasSkill: false,
  stats: { damage: 4.5, headshotMultiplier: 1.5, armorPenetration: 0.15, damageDropOff: 0.05, maxRange: 35, knockback: { x: 0.75, y: 0.35 } }
 },
 {
  id: 'test_gun:m1897',
  name: 'Winchester M1897',
  tier: 'common',
  type: 'shotgun',
  mode: FireMode.SHOTGUN,
  maxAmmo: 6,
  fireRate: 14,
  shootPower: 9.5,
  recoil: 0.50,
  reloadTime: 55,
  shootSound: 'test_gun.m1897_shoot',
  ammoTypeId: 'test_gun:ammo_shotgun',
  projectileTypeId: 'test_gun:bullet_shotgun',
  hasSkill: false,
  stats: { damage: 3, headshotMultiplier: 1.5, armorPenetration: 0.15, damageDropOff: 0.04, maxRange: 40, knockback: { x: 0.7, y: 0.3 } }
 },
 {
  id: 'test_gun:bizon',
  name: 'TMP',
  tier: 'common',
  type: 'smg',
  mode: FireMode.AUTO,
  maxAmmo: 64,
  fireRate: 2,
  shootPower: 10.0,
  recoil: 0.12,
  reloadTime: 50,
  shootSound: 'test_gun.native_bizon_shoot',
  ammoTypeId: 'test_gun:ammo_45acp',
  projectileTypeId: 'test_gun:bullet_smg',
  hasSkill: false,
  stats: { damage: 6.75, headshotMultiplier: 1.5, armorPenetration: 0.20, damageDropOff: 0.03, maxRange: 50, knockback: { x: 0.075, y: 0.05 } }
 },
 {
  id: 'test_gun:glock',
  name: 'Glock-18',
  tier: 'common',
  type: 'pistol',
  mode: FireMode.AUTO,
  maxAmmo: 20,
  fireRate: 2,
  shootPower: 10.0,
  recoil: 0.15,
  reloadTime: 28,
  shootSound: 'test_gun.native_glock_shoot',
  ammoTypeId: 'test_gun:ammo_45acp',
  projectileTypeId: 'test_gun:bullet_smg',
  hasSkill: false,
  stats: { damage: 4.5, headshotMultiplier: 1.5, armorPenetration: 0.15, damageDropOff: 0.035, maxRange: 40, knockback: { x: 0.075, y: 0.05 } }
 },

 // Rare Quality
 {
  id: 'test_gun:scarh',
  name: 'M7 哨戒突击步枪',
  tier: 'rare',
  type: 'rifle',
  mode: FireMode.AUTO,
  maxAmmo: 20,
  fireRate: 5,
  shootPower: 13.5,
  recoil: 0.32,
  reloadTime: 45,
  shootSound: 'test_gun.m7_shoot',
  apRoundChance: 0.20, apRoundPenetration: 0.70,
  ammoTypeId: 'test_gun:ammo_rifle',
  projectileTypeId: 'test_gun:bullet_rifle',
  hasSkill: false,
  stats: { damage: 16, headshotMultiplier: 1.85, armorPenetration: 0.32, damageDropOff: 0.012, maxRange: 90, knockback: { x: 0.275, y: 0.125 } }
 },
 {
  id: 'test_gun:arx',
  name: 'G36C',
  tier: 'rare',
  type: 'rifle',
  mode: FireMode.AUTO,
  maxAmmo: 30,
  fireRate: 3,
  shootPower: 12.5,
  recoil: 0.14,
  reloadTime: 42,
  shootSound: 'test_gun.native_arx_shoot',
  ammoTypeId: 'test_gun:ammo_rifle',
  projectileTypeId: 'test_gun:bullet_rifle',
  hasSkill: false,
  stats: { damage: 13.5, headshotMultiplier: 1.8, armorPenetration: 0.35, damageDropOff: 0.015, maxRange: 85, knockback: { x: 0.2, y: 0.09 } }
 },
 {
  id: 'test_gun:p90',
  name: 'FN P90',
  tier: 'rare',
  type: 'smg',
  mode: FireMode.AUTO,
  maxAmmo: 50,
  fireRate: 2,
  shootPower: 11.0,
  recoil: 0.10,
  reloadTime: 40,
  shootSound: 'test_gun.native_p90_shoot',
  ammoTypeId: 'test_gun:ammo_45acp',
  projectileTypeId: 'test_gun:bullet_smg',
  hasSkill: false,
  stats: { damage: 10.125, headshotMultiplier: 1.6, armorPenetration: 0.30, damageDropOff: 0.02, maxRange: 60, knockback: { x: 0.1, y: 0.05 } }
 },
 {
  id: 'test_gun:deagle',
  name: 'Desert Eagle',
  tier: 'rare',
  type: 'pistol',
  mode: FireMode.SEMI,
  maxAmmo: 7,
  fireRate: 6,
  shootPower: 12.0,
  recoil: 0.45,
  reloadTime: 35,
  shootSound: 'test_gun.deagle_shoot',
  ammoTypeId: 'test_gun:ammo_50cal',
  projectileTypeId: 'test_gun:bullet_heavy',
  hasSkill: false,
  stats: { damage: 25.0, headshotMultiplier: 1.8, armorPenetration: 0.35, damageDropOff: 0.03, maxRange: 45, knockback: { x: 0.25, y: 0.125 } }
 },
 {
  id: 'test_gun:svd',
  name: 'Mk 14 EBR',
  tier: 'rare',
  type: 'sniper',
  mode: FireMode.SEMI,
  maxAmmo: 10,
  fireRate: 10,
  shootPower: 16.0,
  recoil: 0.65,
  reloadTime: 50,
  shootSound: 'test_gun.native_svd_shoot',
  ammoTypeId: 'test_gun:ammo_50cal',
  projectileTypeId: 'test_gun:bullet_heavy',
  hasSkill: false,
  stats: { damage: 36.0, headshotMultiplier: 1.8, armorPenetration: 0.55, damageDropOff: 0.008, maxRange: 100, knockback: { x: 0.4, y: 0.175 } }
 },
 {
  id: 'test_gun:m1014',
  name: 'Benelli M1014',
  tier: 'rare',
  type: 'shotgun',
  mode: FireMode.SHOTGUN,
  maxAmmo: 8,
  fireRate: 8,
  shootPower: 9.5,
  recoil: 0.50,
  reloadTime: 55,
  shootSound: 'test_gun.native_m1014_shoot',
  ammoTypeId: 'test_gun:ammo_shotgun',
  projectileTypeId: 'test_gun:bullet_shotgun',
  hasSkill: false,
  stats: { damage: 4.5, headshotMultiplier: 1.5, armorPenetration: 0.20, damageDropOff: 0.04, maxRange: 35, knockback: { x: 0.65, y: 0.3 } }
 },
 {
  id: 'test_gun:rpk',
  name: 'RPK 班用轻机枪',
  tier: 'rare',
  type: 'rifle',
  mode: FireMode.AUTO,
  maxAmmo: 45,
  fireRate: 3,
  shootPower: 13.0,
  recoil: 0.20,
  reloadTime: 46,
  shootSound: 'test_gun.native_rpk_shoot',
  ammoTypeId: 'test_gun:ammo_belt_100',
  projectileTypeId: 'test_gun:bullet_rifle',
  hasSkill: false,
  stats: { damage: 11, headshotMultiplier: 1.75, armorPenetration: 0.35, damageDropOff: 0.015, maxRange: 75, knockback: { x: 0.35, y: 0.15 } }
 },
 {
  id: 'test_gun:m79',
  name: 'M79',
  tier: 'rare',
  type: 'special',
  mode: FireMode.SEMI,
  maxAmmo: 1,
  fireRate: 12,
  shootPower: 1.35,
  recoil: 0.65,
  reloadTime: 23, // Half of 45 ticks, rounded up to the next whole game tick.
  shootSound: 'test_gun.m79_shoot',
  ammoTypeId: 'test_gun:ammo_40mm',
  projectileTypeId: 'test_gun:bullet_grenade',
  isGrenadeLauncher: true,
  misfireChance: 0.10,
  hasSkill: false,
  stats: { damage: 48.0, heSplashDamage: 50.0, heRadius: 4.2, armorPenetration: 0.32, damageDropOff: 0, maxRange: 55, knockback: { x: 0.9, y: 0.45 } }
 },

 // Epic Quality
 {
  id: 'test_gun:pkm',
  name: 'Mk 48 烈焰重机枪',
  tier: 'epic',
  type: 'rifle',
  mode: FireMode.AUTO,
  maxAmmo: 100,
  fireRate: 2,
  shootPower: 13.5,
  recoil: 0.18,
  reloadTime: 70,
  shootSound: 'test_gun.native_pkm_shoot',
  ammoTypeId: 'test_gun:ammo_belt_100',
  projectileTypeId: 'test_gun:bullet_rifle',
  isIncendiaryDot: true,
  hasSkill: false,
  stats: { damage: 18, headshotMultiplier: 1.65, armorPenetration: 0.40, damageDropOff: 0.015, maxRange: 80, knockback: { x: 0.30, y: 0.12 } }
 },
 {
  id: 'test_gun:m1014_ward',
  name: 'M1014 泰坦壁垒',
  tier: 'epic',
  type: 'shotgun',
  mode: FireMode.SHOTGUN,
  maxAmmo: 8,
  fireRate: 7,
  shootPower: 10.0,
  recoil: 0.45,
  reloadTime: 50,
  shootSound: 'test_gun.native_m1014_ward_shoot',
  ammoTypeId: 'test_gun:ammo_shotgun',
  projectileTypeId: 'test_gun:bullet_shotgun',
  isArmorScaled: true,
  hasSkill: false,
  stats: { damage: 6, headshotMultiplier: 1.5, armorPenetration: 0.25, damageDropOff: 0.04, maxRange: 25, knockback: { x: 0.70, y: 0.30 } }
 },
 {
  id: 'test_gun:usas12',
  name: 'AA-12 嗜血狂潮',
  tier: 'epic',
  type: 'shotgun',
  mode: FireMode.AUTO,
  maxAmmo: 20,
  fireRate: 5,
  shootPower: 10.5,
  recoil: 0.38,
  reloadTime: 55,
  shootSound: 'test_gun.tg3d_native_vep_aa12_shoot',
  ammoTypeId: 'test_gun:ammo_shotgun',
  projectileTypeId: 'test_gun:bullet_shotgun',
  hasSkill: false,
  isLifeSteal: true,
  lifeStealRatio: 0.18,
  stats: { damage: 6, headshotMultiplier: 1.5, armorPenetration: 0.30, damageDropOff: 0.04, maxRange: 35, knockback: { x: 0.65, y: 0.25 } }
 },

 {
  id: 'test_gun:rpg',
  name: 'RPG-7',
  tier: 'epic',
  type: 'special',
  mode: FireMode.SEMI,
  maxAmmo: 1,
  fireRate: 20,
  shootPower: 2.2,
  recoil: 0.90,
  reloadTime: 80,
  shootSound: 'test_gun.rpg_shoot',
  ammoTypeId: 'test_gun:ammo_rocket',
  projectileTypeId: 'test_gun:bullet_heavy',
  isRocketLauncher: true,
  breaksBlocks: true,
  hasSkill: false,
  stats: { damage: 100.0, heSplashDamage: 80.0, heRadius: 6.5, armorPenetration: 0.80, maxRange: 100, knockback: { x: 1.5, y: 0.8 } }
 },
 {
  id: 'test_gun:m82',
  name: 'GM6 Lynx',
  tier: 'epic',
  explosiveChance: 0.20,
  type: 'sniper',
  mode: FireMode.SEMI,
  maxAmmo: 5,
  fireRate: 25,
  shootPower: 18.0,
  recoil: 0.85,
  reloadTime: 65,
  shootSound: 'test_gun.tg3d_native_vep_gm6lynx_shoot',
  ammoTypeId: 'test_gun:ammo_50cal',
  projectileTypeId: 'test_gun:bullet_heavy',
  hasSkill: false,
  stats: { damage: 75.0, headshotMultiplier: 1.8, armorPenetration: 0.75, damageDropOff: 0.005, maxRange: 120, knockback: { x: 1.4, y: 0.5 } }
 },

 // Legendary Quality
 {
  id: 'test_gun:ak47_commander',
  name: 'AKM「群星」',
  tier: 'legendary',
  type: 'rifle',
  mode: FireMode.AUTO,
  maxAmmo: 30,
  fireRate: 3,
  shootPower: 12.0,
  recoil: 0.22,
  reloadTime: 40,
  shootSound: 'test_gun.akm_constellation_shoot',
  ammoTypeId: 'test_gun:ammo_rifle',
  projectileTypeId: 'test_gun:bullet_rifle',
  hasSkill: true,
  skillName: '战术火炮空袭',
  skillCooldownSec: 30,
  stats: { damage: 27, headshotMultiplier: 1.5, armorPenetration: 0.35, damageDropOff: 0.015, maxRange: 75, knockback: { x: 0.1, y: 0.05 } }
 },
 {
  id: 'test_gun:vector',
  name: 'M7 棱镜「暴走狂潮」',
  tier: 'legendary',
  type: 'smg',
  mode: FireMode.AUTO,
  maxAmmo: 50,
  fireRate: 2,
  shootPower: 11.0,
  recoil: 0.08,
  reloadTime: 36,
  shootSound: 'test_gun.prism_m7_shoot',
  ammoTypeId: 'test_gun:ammo_45acp',
  projectileTypeId: 'test_gun:bullet_smg',
  hasSkill: true,
  skillName: '暴走狂潮',
  skillCooldownSec: 25,
  skillDurationSec: 5.0,
  stats: { damage: 20.25, headshotMultiplier: 1.6, armorPenetration: 0.25, damageDropOff: 0.025, maxRange: 60, knockback: { x: 0.09, y: 0.05 } }
 },
 {
  id: 'test_gun:mgl',
  name: 'M32 MGL 40mm',
  tier: 'legendary',
  type: 'special',
  mode: FireMode.SEMI,
  maxAmmo: 6,
  fireRate: 10,
  shootPower: 1.45,
  recoil: 0.75,
  reloadTime: 35,
  shootSound: 'test_gun.native_mgl_shoot',
  ammoTypeId: 'test_gun:ammo_40mm',
  projectileTypeId: 'test_gun:bullet_grenade',
  isGrenadeLauncher: true,
  hasSkill: true,
  skillName: '饱和轰炸',
  skillCooldownSec: 20,
  skillDurationSec: 1.0,
  stats: { damage: 84, heSplashDamage: 90.0, heRadius: 6.0, armorPenetration: 0.50, damageDropOff: 0, maxRange: 65, knockback: { x: 1.2, y: 0.6 } }
 },
 {
  id: 'test_gun:arc_emitter',
  name: 'Tesla Arc Emitter',
  tier: 'legendary',
  type: 'energy',
  mode: FireMode.SEMI,
  maxAmmo: 20,
  fireRate: 8,
  shootPower: 10.0,
  recoil: 0.15,
  reloadTime: 45,
  shootSound: 'test_gun.arc_shoot',
  ammoTypeId: 'test_gun:ammo_battery',
  projectileTypeId: 'test_gun:bullet_rifle',
  isArcWeapon: true,
  hasSkill: true,
  skillName: 'EMP过载风暴',
  skillBurnDurationSec: 6, // Existing burn-only damage effect: was 3 seconds.
  skillCooldownSec: 25,
  skillDurationSec: 1.0,
  stats: { damage: 32.0, chainRadius: 8.0, maxChains: 4, decayRate: 0.20, armorPenetration: 0.40, maxRange: 25, knockback: { x: 0.15, y: 0.075 } }
 },
 {
  id: 'test_gun:dbss',
  name: 'DBSS 裁决者',
  tier: 'legendary',
  type: 'shotgun',
  mode: FireMode.SHOTGUN,
  maxAmmo: 2,
  fireRate: 8,
  shootPower: 11.0,
  recoil: 0.65,
  reloadTime: 36,
  shootSound: 'test_gun.dbss_shoot',
  ammoTypeId: 'test_gun:ammo_shotgun',
  projectileTypeId: 'test_gun:bullet_shotgun',
  hasSkill: true,
  skillName: '红莲龙息·锁敌',
  skillConeDamage: 52.5, // 35 x 1.5; smart-aim already uses pellet damage.
  skillCooldownSec: 90,
  skillDurationSec: 30.0,
  stats: { damage: 13.5, headshotMultiplier: 1.6, armorPenetration: 0.40, damageDropOff: 0.03, maxRange: 100, knockback: { x: 0.9, y: 0.4 } }
 }
 ,{
  id: 'test_gun:liegui', name: '裂轨', tier: 'legendary', type: 'energy',
  mode: FireMode.SEMI, maxAmmo: 4, fireRate: 12, shootPower: 10,
  recoil: 0.08, reloadTime: 52, shootSound: 'test_gun.arc_shoot',
  ammoTypeId: 'test_gun:ammo_40mm', projectileTypeId: 'test_gun:liegui_slug',
  isRailCannon: true, hasSkill: true, skillName: '裂空音波', skillCooldownSec: 2,
  stats: { damage: 230, headshotMultiplier: 1, armorPenetration: 0.35, damageDropOff: 0, maxRange: 56, knockback: { x: 0.4, y: 0.1 } }
 }
 ,{
  id: 'test_gun:baizhan', name: '百战', tier: 'mythic', type: 'lmg',
  mode: FireMode.AUTO, maxAmmo: 120, fireRate: 2, shootPower: 15,
  recoil: 0.36, reloadTime: 75, shootSound: 'test_gun.baizhan_shoot',
  ammoTypeId: 'test_gun:ammo_belt_100', projectileTypeId: 'test_gun:bullet_rifle',
  isBaizhan: true, hasSkill: false,
  stats: { damage: 32, headshotMultiplier: 1.6, armorPenetration: 0.48, damageDropOff: 0.006, maxRange: 85, knockback: { x: 0.35, y: 0.12 } }
 } ,
 // New epic variants are appended: preserve every existing visual gun index.
 {
  id: 'test_gun:scarh_stripper', visualIndex: 27, name: 'SCAR-H「剥甲者」', tier: 'epic', type: 'rifle',
  mode: FireMode.AUTO, maxAmmo: 20, fireRate: 4, shootPower: 13.5,
  recoil: 0.32, reloadTime: 48, shootSound: 'test_gun.scarh_shoot',
  ammoTypeId: 'test_gun:ammo_rifle', projectileTypeId: 'test_gun:bullet_rifle', hasSkill: false,
  stats: { damage: 20, headshotMultiplier: 1.85, armorPenetration: 0.45, damageDropOff: 0.012, maxRange: 90, knockback: { x: 0.275, y: 0.125 } }
 },
 {
  id: 'test_gun:mp5k_relay', visualIndex: 28, name: 'MP5「接力者」', tier: 'epic', type: 'smg',
  mode: FireMode.AUTO, maxAmmo: 30, fireRate: 2, shootPower: 10.5,
  recoil: 0.13, reloadTime: 40, shootSound: 'test_gun.p90_shoot',
  ammoTypeId: 'test_gun:ammo_45acp', projectileTypeId: 'test_gun:bullet_smg', hasSkill: false,
  stats: { damage: 13.5, headshotMultiplier: 1.5, armorPenetration: 0.25, damageDropOff: 0.028, maxRange: 50, knockback: { x: 0.09, y: 0.05 } }
 },
 {
  id: 'test_gun:python_finale', visualIndex: 29, name: 'Python「谢幕」', tier: 'epic', type: 'pistol',
  mode: FireMode.SEMI, maxAmmo: 6, fireRate: 8, shootPower: 11.5,
  recoil: 0.38, reloadTime: 52, shootSound: 'test_gun.deagle_shoot',
  ammoTypeId: 'test_gun:ammo_45acp', projectileTypeId: 'test_gun:bullet_heavy', hasSkill: false,
  stats: { damage: 36, headshotMultiplier: 1.75, armorPenetration: 0.30, damageDropOff: 0.02, maxRange: 55, knockback: { x: 0.2, y: 0.1 } }
 },
 {
  id:'test_gun:flamethrower', visualIndex:30, name:'喷火器「热蚀」', tier:'epic', type:'special',
  mode:FireMode.AUTO, maxAmmo:60, fireRate:4,
  shootPower:0, recoil:0, reloadTime:60, shootSound:'test_gun.flamethrower_spray',
  ammoTypeId:'test_gun:high_pressure_fuel', isFlamethrower:true, hasSkill:false,
  disableCritical:false, disableHeadshot:true, fixedArmorPenetration:0.15,
  stats:{damage:10,headshotMultiplier:1,armorPenetration:0.15,damageDropOff:0,maxRange:10}
 },
 {
  id: 'test_gun:ump45', visualIndex: 31, name: 'UMP45「惊心动魄」', tier: 'epic', type: 'smg',
  mode: FireMode.AUTO, maxAmmo: 35, fireRate: 3, shootPower: 11.5,
  recoil: 0.14, reloadTime: 38, shootSound: 'test_gun.vector_shoot',
  ammoTypeId: 'test_gun:ammo_45acp', projectileTypeId: 'test_gun:bullet_smg', hasSkill: false,
  sprintFire: true,
  stats: { damage: 17.5, headshotMultiplier: 1.65, armorPenetration: 0.32, damageDropOff: 0.022, maxRange: 60, knockback: { x: 0.11, y: 0.06 } }
 },
 {
  id: 'test_gun:m134', visualIndex: 32, name: 'M134「火神加特林」', tier: 'legendary', type: 'lmg',
  mode: FireMode.AUTO, maxAmmo: 200, fireRate: 0, shootPower: 13.0,
  recoil: 0.28, reloadTime: 75, shootSound: 'test_gun.m134_shoot',
  ammoTypeId: 'test_gun:ammo_belt_100', projectileTypeId: 'test_gun:bullet_rifle',
  hasSkill: true, skillName: '火神过载', skillCooldownSec: 30,
  stats: { damage: 16, headshotMultiplier: 1.5, armorPenetration: 0.36, damageDropOff: 0.01, maxRange: 75, knockback: { x: 0.22, y: 0.08 } }
 },
 {
  id: 'test_gun:javelin', visualIndex: 33, name: 'Javelin「标枪导弹」', tier: 'legendary', type: 'special',
  mode: FireMode.SEMI, maxAmmo: 1, fireRate: 20, shootPower: 2.0,
  recoil: 0.60, reloadTime: 30, shootSound: 'test_gun.rpg_shoot',
  ammoTypeId: 'test_gun:ammo_rocket', projectileTypeId: 'test_gun:bullet_rocket',
  isRocketLauncher: true, isJavelin: true, noBlockBreak: true, hasSkill: false,
  stats: { damage: 300, heSplashDamage: 250, heRadius: 6.5, armorPenetration: 0.85, damageDropOff: 0, maxRange: 100, knockback: { x: 1.2, y: 0.5 } }
 },
 {
  id: 'test_gun:mp7', visualIndex: 34, name: 'MP7「潜行突击」', tier: 'epic', type: 'smg',
  mode: FireMode.AUTO, maxAmmo: 40, fireRate: 2, shootPower: 11.5,
  recoil: 0.11, reloadTime: 34, shootSound: 'test_gun.native_mp7_shoot',
  ammoTypeId: 'test_gun:ammo_45acp', projectileTypeId: 'test_gun:bullet_smg', hasSkill: false,
  stats: { damage: 16.5, headshotMultiplier: 1.65, armorPenetration: 0.38, damageDropOff: 0.022, maxRange: 60, knockback: { x: 0.09, y: 0.05 } }
 },
 {
  id: 'test_gun:wa2000', visualIndex: 35, name: 'WA2000「精密连狙」', tier: 'epic', type: 'sniper',
  mode: FireMode.SEMI, maxAmmo: 10, fireRate: 6, shootPower: 16.0,
  recoil: 0.16, reloadTime: 46, shootSound: 'test_gun.native_wa2000_shoot',
  ammoTypeId: 'test_gun:ammo_50cal', projectileTypeId: 'test_gun:bullet_sniper', hasSkill: false,
  stats: { damage: 56, headshotMultiplier: 2.1, armorPenetration: 0.50, damageDropOff: 0.005, maxRange: 130, knockback: { x: 0.2, y: 0.075 } }
 },
 {
  id: 'test_gun:qbz95', visualIndex: 36, name: 'QBZ-95 守桥突击步枪', tier: 'rare', type: 'rifle',
  mode: FireMode.AUTO, maxAmmo: 30, fireRate: 1, shootPower: 12, recoil: 0.22,
  reloadTime: 45, shootSound: 'test_gun.qbz95_shoot', shootLoop: 'test_gun.qbz95_shootloop', shootEnd: 'test_gun.qbz95_shootend',
  ammoTypeId: 'test_gun:ammo_rifle', projectileTypeId: 'test_gun:bullet_rifle', hasSkill: false,
  stats: { damage: 11, headshotMultiplier: 1.75, armorPenetration: 0.30, damageDropOff: 0.015, maxRange: 75, knockback: { x: 0.2, y: 0.08 } }
 },
 {
  id: 'test_gun:kc17_creation', visualIndex: 37, name: 'KC17「造物纪元」', tier: 'legendary', type: 'rifle',
  mode: FireMode.AUTO, maxAmmo: 45, fireRate: 3, shootPower: 12.5,
  recoil: 0.15, reloadTime: 37, shootSound: 'test_gun.native_arx_shoot',
  ammoTypeId: 'test_gun:ammo_rifle', projectileTypeId: 'test_gun:bullet_rifle',
  hasSkill: true, skillName: '轨道工坊', skillCooldownSec: 24, skillDurationSec: 6,
  stats: { damage: 27, headshotMultiplier: 1.55, armorPenetration: 0.38, damageDropOff: 0.012, maxRange: 80, knockback: { x: 0.1, y: 0.05 } }
 },
 {
  id: 'test_gun:dualblade_saint', visualIndex: 38, name: '双刃剑圣', tier: 'legendary', type: 'smg',
  mode: FireMode.AUTO, maxAmmo: 32, fireRate: 2, shootPower: 11,
  recoil: 0.12, reloadTime: 33, shootSound: 'test_gun.native_mp7_shoot',
  ammoTypeId: 'test_gun:ammo_45acp', projectileTypeId: 'test_gun:bullet_smg',
  hasSkill: true, skillName: '绯光收刃', skillCooldownSec: 20, skillDurationSec: 5,
  stats: { damage: 20.25, headshotMultiplier: 1.5, armorPenetration: 0.28, damageDropOff: 0.025, maxRange: 55, knockback: { x: 0.09, y: 0.05 } }
 }
];

export const preparedSkillWeapons = new Set(['test_gun:vector', 'test_gun:kc17_creation', 'test_gun:dualblade_saint']);
export const startUseSkillWeapons = new Set([...preparedSkillWeapons, 'test_gun:ak47_commander']);

export function getGunById(id) {
 return GUNS.find(g => g.id === id);
}

export function getGunByProjectile(typeId) {
 return GUNS.find(g => g.projectileTypeId === typeId);
}
