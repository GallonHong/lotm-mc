import { onlinePlayers } from "../runtime/online.js";
import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { EconomyManager } from "./economy.js";
import { Utils } from "../utils.js";
import { BattlePassManager } from "./battle_pass.js";

/**
 * 幸存者战斗潜能属性定义表
 * 界面规范：严格去除灰色字体及任何Emoji图标
 */
const hpByLevel = [0,12,24,40,60,80];
const regenPercent = [0,0.4,0.7,1,1.4,2];
export const COMBAT_ATTRIBUTES = {
	crit_rate: {
		id: "crit_rate",
		name: "暴击率强化",
		maxLevel: 10,
		prices: [2000, 4000, 7000, 12000, 18000, 26000, 36000, 48000, 64000, 85000],
		icon: "textures/ui/strength_effect",
		desc: "提升全武器命中时的暴击几率，触发160%暴击伤害",
		getStatText: (lvl) => "+" + (lvl * 2.0).toFixed(1) + "%",
		getNextStatText: (lvl) => "+" + ((lvl + 1) * 2.0).toFixed(1) + "%",
		getBonus: (lvl) => Number((lvl * 0.02).toFixed(3))
	},
	light_dmg: {
		id: "light_dmg",
		name: "轻型枪械精通",
		maxLevel: 10,
		prices: [2000, 4000, 7000, 12000, 18000, 26000, 36000, 48000, 64000, 85000],
		icon: "textures/ui/speed_effect",
		desc: "提升手枪、冲锋枪与霰弹枪的杀伤威力",
		getStatText: (lvl) => "+" + (lvl * 2.5).toFixed(1) + "%",
		getNextStatText: (lvl) => "+" + ((lvl + 1) * 2.5).toFixed(1) + "%",
		getBonus: (lvl) => Number((lvl * 0.025).toFixed(3))
	},
	heavy_dmg: {
		id: "heavy_dmg",
		name: "重型枪械精通",
		maxLevel: 10,
		prices: [2000, 4000, 7000, 12000, 18000, 26000, 36000, 48000, 64000, 85000],
		icon: "textures/ui/fire_resistance_effect",
		desc: "提升突击步枪、狙击枪、机枪与重型武器杀伤力",
		getStatText: (lvl) => "+" + (lvl * 2.0).toFixed(1) + "%",
		getNextStatText: (lvl) => "+" + ((lvl + 1) * 2.0).toFixed(1) + "%",
		getBonus: (lvl) => Number((lvl * 0.02).toFixed(3))
	},
	melee_dmg: {
		id: "melee_dmg",
		name: "近战战术精通",
		maxLevel: 10,
		prices: [2000, 4000, 7000, 12000, 18000, 26000, 36000, 48000, 64000, 85000],
		icon: "textures/ui/haste_effect",
		desc: "提升战术军刀、砍刀、球棒等近战冷兵器杀伤威力",
		getStatText: (lvl) => "+" + (lvl * 4.0).toFixed(1) + "%",
		getNextStatText: (lvl) => "+" + ((lvl + 1) * 4.0).toFixed(1) + "%",
		getBonus: (lvl) => Number((lvl * 0.04).toFixed(3))
	},
	max_hp: {
		id: "max_hp",
		name: "体质强化·生命",
		maxLevel: 5,
		prices: [5000, 15000, 30000, 55000, 90000],
		icon: "textures/ui/regeneration_effect",
		desc: "提升生命上限，各级累计增加12/24/40/60/80点真实HP并与防具无缝叠加",
		getStatText: (lvl) => "+" + hpByLevel[lvl] + " HP",
		getNextStatText: (lvl) => "+" + hpByLevel[lvl + 1] + " HP",
		getBonus: (lvl) => hpByLevel[lvl] || 0
	},
	natural_regen: {
		id: "natural_regen",
		name: "脱战快速再生",
		maxLevel: 5,
		prices: [4000, 12000, 25000, 45000, 75000],
		icon: "textures/ui/health_boost_effect",
		desc: "脱离战斗5秒后自动缓慢恢复生命值",
		getStatText: lvl => lvl ? "每秒恢复最大生命的" + regenPercent[lvl] + "%" : "无效果",
		getNextStatText: lvl => "每秒恢复最大生命的" + regenPercent[lvl + 1] + "%",
		getBonus: (lvl) => lvl
	},
	damage_reduction: {
		id: "damage_reduction",
		name: "战术防卫·免伤",
		maxLevel: 10,
		prices: [2000, 4000, 7000, 12000, 18000, 26000, 36000, 48000, 64000, 85000],
		icon: "textures/ui/resistance_effect",
		desc: "按百分比减免受到的伤害，与防具减伤乘算叠加",
		getStatText: (lvl) => "+" + (lvl * 2.5).toFixed(1) + "%",
		getNextStatText: (lvl) => "+" + ((lvl + 1) * 2.5).toFixed(1) + "%",
		getBonus: (lvl) => Number((lvl * 0.025).toFixed(3))
	}
};

export class CombatAttributesManager {
	static PROPERTY_KEY = "gene_combat_stats";

	static lastCombatTicks = new Map();
	static nextHealTicks = new Map();
	static regenLevels = new Map();
	static injured = new Map();
	static healthEvents = false;
	static regenTimer;

	static markCombat(player) {
		if (!player?.id) return;
		const now = system.currentTick;
		this.lastCombatTicks.set(player.id, now);
		const next = this.nextHealTicks.get(player.id) || 0;
		if (next < now + 100) {
			this.nextHealTicks.set(player.id, now + 100);
		}
	}

	static init() {
		this.registerEvents();
		if (!this.healthEvents) {
			// Compatibility fallback for hosts missing entityHealthChanged.
			this.regenTimer = system.runInterval(() => this.tickRegen(), 10);
		}
		for (const player of onlinePlayers()) {
			this.syncPlayerTags(player);
		}
		console.warn("[CombatAttributes] Initialized combat potential attributes manager.");
	}

	/**
	 * 读取玩家战斗属性配置
	 */
	static getStats(player) {
		if (!Utils.isValid(player)) return this.getDefaultStats();
		try {
			const raw = player.getDynamicProperty(this.PROPERTY_KEY);
			if (typeof raw === "string" && raw.startsWith("{")) {
				const parsed = JSON.parse(raw);
				return {
					crit_rate: Number(parsed.crit_rate) || 0,
					light_dmg: Number(parsed.light_dmg) || 0,
					heavy_dmg: Number(parsed.heavy_dmg) || 0,
					melee_dmg: Number(parsed.melee_dmg) || 0,
					max_hp: Number(parsed.max_hp) || 0,
					natural_regen: Number(parsed.natural_regen) || 0,
					damage_reduction: Number(parsed.damage_reduction) || 0
				};
			}
		} catch {}
		return this.getDefaultStats();
	}

	static getDefaultStats() {
		return {
			crit_rate: 0,
			light_dmg: 0,
			heavy_dmg: 0,
			melee_dmg: 0,
			max_hp: 0,
			natural_regen: 0,
			damage_reduction: 0
		};
	}

	/**
	 * 同步跨包实体Tag，供枪械包、防具包等独立脚本包即时读取
	 */
	static syncPlayerTags(player, stats = null) {
		if (!Utils.isValid(player)) return;
		if (!stats) stats = this.getStats(player);
		try {
			try { player.setDynamicProperty("gene_last_combat_tick", undefined); } catch {}
			const wanted = new Set();
			const critVal = COMBAT_ATTRIBUTES.crit_rate.getBonus(stats.crit_rate);
			if (critVal > 0) wanted.add(`gene:crit:${critVal}`);

			const lightVal = COMBAT_ATTRIBUTES.light_dmg.getBonus(stats.light_dmg);
			if (lightVal > 0) wanted.add(`gene:light:${lightVal}`);

			const heavyVal = COMBAT_ATTRIBUTES.heavy_dmg.getBonus(stats.heavy_dmg);
			if (heavyVal > 0) wanted.add(`gene:heavy:${heavyVal}`);

			const meleeVal = COMBAT_ATTRIBUTES.melee_dmg.getBonus(stats.melee_dmg);
			if (meleeVal > 0) wanted.add(`gene:melee:${meleeVal}`);

			const hpVal = COMBAT_ATTRIBUTES.max_hp.getBonus(stats.max_hp);
			if (hpVal > 0) wanted.add(`gene:hp:${hpVal}`);

			const drVal = COMBAT_ATTRIBUTES.damage_reduction.getBonus(stats.damage_reduction);
			if (drVal > 0) wanted.add(`gene:dr:${drVal}`);

			if (stats.natural_regen > 0) wanted.add(`gene:regen:${stats.natural_regen}`);
			for (const tag of player.getTags() || []) {
				if (tag.startsWith("gene:") && !wanted.delete(tag)) player.removeTag(tag);
			}
			for (const tag of wanted) player.addTag(tag);
		} catch (e) {
			console.warn(`[CombatAttributes] syncPlayerTags error: ${e}`);
		}
		this.regenLevels.set(player.id, stats.natural_regen || 0);
		this.watchHealth(player);
	}

	/**
	 * 保存玩家战斗属性，并同步写入各属性的独立跨包属性与实体Tag
	 */
	static saveStats(player, stats) {
		if (!Utils.isValid(player)) return;
		try {
			player.setDynamicProperty(this.PROPERTY_KEY, JSON.stringify(stats));

			// 同步独立动态属性供本包内部读取
			player.setDynamicProperty("gene_attr_crit_rate", COMBAT_ATTRIBUTES.crit_rate.getBonus(stats.crit_rate));
			player.setDynamicProperty("gene_attr_light_dmg", COMBAT_ATTRIBUTES.light_dmg.getBonus(stats.light_dmg));
			player.setDynamicProperty("gene_attr_heavy_dmg", COMBAT_ATTRIBUTES.heavy_dmg.getBonus(stats.heavy_dmg));
			player.setDynamicProperty("gene_attr_melee_dmg", COMBAT_ATTRIBUTES.melee_dmg.getBonus(stats.melee_dmg));
			player.setDynamicProperty("gene_attr_max_hp_bonus", COMBAT_ATTRIBUTES.max_hp.getBonus(stats.max_hp));
			player.setDynamicProperty("gene_attr_natural_regen", stats.natural_regen);
			player.setDynamicProperty("gene_attr_damage_reduction", COMBAT_ATTRIBUTES.damage_reduction.getBonus(stats.damage_reduction));

			// 跨包同步实体Tag，供枪械包与防具包读取
			this.syncPlayerTags(player, stats);
		} catch (e) {
			console.warn(`[CombatAttributes] Failed to save stats for ${player.name}: ${e}`);
		}
	}

	/**
	 * 打开战斗潜能升级面板
	 */
	static openMenu(player, onBack = null) {
		if (!Utils.isValid(player)) return;
		const stats = this.getStats(player);
		this.syncPlayerTags(player, stats);
		const balance = EconomyManager.getBalance(player);

		const form = new ActionFormData()
			.title("§l§6幸存者战斗潜能强化§r")
			.body(`§7可用余额   §6${Utils.formatCurrency(balance)}`);

		const attrKeys = [
			"crit_rate",
			"light_dmg",
			"heavy_dmg",
			"melee_dmg",
			"max_hp",
			"natural_regen",
			"damage_reduction"
		];

		for (const key of attrKeys) {
			const def = COMBAT_ATTRIBUTES[key];
			const currLvl = stats[key] || 0;
			const full = currLvl >= def.maxLevel;
			const current = def.getStatText(currLvl);
			const compact = text => text.replace("每秒恢复最大生命的", "").replace("无效果", "0%");
			const effect = full ? compact(current) : `${compact(current)} §7→ §a${compact(def.getNextStatText(currLvl))}`;
			const price = full ? "§b已满级" : `${balance >= def.prices[currLvl] ? "§6" : "§c"}${def.prices[currLvl]} 金币`;
			form.button(`§f${def.name}  §eLv.${currLvl}\n§a${effect}${key === "natural_regen" ? " /秒" : ""}\n${price}`, def.icon);
		}
		form.button(onBack ? "返回上一页" : "关闭", "textures/ui/undo");

		Utils.showForm(player, form, (res) => {
			if (res.canceled) return;
			const sel = res.selection;
			if (sel === attrKeys.length) {
				if (typeof onBack === "function") onBack();
				return;
			}
			const selectedKey = attrKeys[sel];
			if (selectedKey) {
				this.handleUpgrade(player, selectedKey, onBack);
			}
		});
	}

	/**
	 * 执行属性升级操作
	 */
	static handleUpgrade(player, attrKey, onBack = null) {
		if (!Utils.isValid(player)) return;
		const def = COMBAT_ATTRIBUTES[attrKey];
		if (!def) return;

		const stats = this.getStats(player);
		const currLvl = stats[attrKey] || 0;

		if (currLvl >= def.maxLevel) {
			Utils.tell(player, `§b[系统] ${def.name} 已达最高强化等级 Lv.${currLvl} MAX，无需继续升级！`);
			this.openMenu(player, onBack);
			return;
		}

		const cost = def.prices[currLvl];
		const balance = EconomyManager.getBalance(player);

		if (!EconomyManager.hasBalance(player, cost)) {
			Utils.tell(player, `§c[系统] 金币不足！升级 ${def.name} 需要 ${cost} 金币，当前仅有 ${balance} 金币。`);
			try { player.dimension.playSound("note.bass", player.location, { volume: 0.8, pitch: 0.8 }); } catch {}
			this.openMenu(player, onBack);
			return;
		}

		if (EconomyManager.removeBalance(player, cost)) {
			stats[attrKey] = currLvl + 1;
			this.saveStats(player, stats);

			// The armor health lease applies the HP increase once.
			try {
				player.dimension.playSound("random.levelup", player.location, { volume: 0.9, pitch: 1.2 });
			} catch {}

			Utils.tell(player, `§a[强化成功] ${def.name} 提升至 Lv.${stats[attrKey]}！当前效果: ${def.getStatText(stats[attrKey])}`);
			const totalTalentLevel = Object.values(stats).reduce((sum, lv) => sum + (Number(lv) || 0), 0);
			BattlePassManager.recordEvent(player, "talent_upgrade", 1);
			BattlePassManager.syncProgress(player, "talent_total_level", totalTalentLevel);
			this.openMenu(player, onBack);
		} else {
			Utils.tell(player, "§c[系统] 交易处理失败，请稍后重试。");
			this.openMenu(player, onBack);
		}
	}

	// The health signal also catches direct health writes which entityHurt misses.
	// Only watch injured players with a regeneration source until they are full.
	static watchHealth(player) {
		if (!this.healthEvents || !Utils.isValid(player)) return;
		try {
			const id = player.id;
			const health = player.getComponent("minecraft:health");
			let level = this.regenLevels.get(id);
			if (level === undefined) level = this.getStats(player).natural_regen;
			if (!level && health?.currentValue > 0 && health.currentValue < health.effectiveMax - 0.05) {
				const tag = player.getTags()?.find(t => t.startsWith("gene:regen:"));
				level = Number(tag?.split(":")[2]) || 0;
			}
			if (level > 0 && health?.currentValue > 0 && health.currentValue < health.effectiveMax - 0.05) {
				this.injured.set(id, { player, level });
				if (this.regenTimer === undefined) this.regenTimer = system.runInterval(() => this.tickRegen(), 10);
			} else this.unwatchHealth(id);
		} catch {}
	}

	static unwatchHealth(id) {
		this.injured.delete(id);
		if (!this.injured.size && this.healthEvents && this.regenTimer !== undefined) {
			system.clearRun(this.regenTimer);
			this.regenTimer = undefined;
		}
	}

	static tickRegen() {
		const currentTick = system.currentTick;
		const candidates = this.healthEvents ? this.injured : new Map(onlinePlayers().map(player => [player.id, { player }]));
		for (const [id, entry] of candidates) {
			const player = entry.player;
			try {
				if (!Utils.isValid(player)) { this.unwatchHealth(id); continue; }
				let regenLvl = entry.level;
				if (!this.healthEvents) {
					regenLvl = this.getStats(player).natural_regen;
					if (!regenLvl) {
						const tag = player.getTags()?.find(t => t.startsWith("gene:regen:"));
						regenLvl = Number(tag?.split(":")[2]) || 0;
					}
				}
				if (regenLvl <= 0) continue;
				const health = player.getComponent("minecraft:health");
				if (!health || health.currentValue <= 0 || health.currentValue >= health.effectiveMax - 0.05) {
					this.unwatchHealth(id);
					continue;
				}

				// 检查脱战状态 (5 秒 = 100 ticks 内未受到或造成伤害)
				const lastCombat = this.lastCombatTicks.get(player.id);
				if (lastCombat !== undefined) {
					if (currentTick >= lastCombat && currentTick - lastCombat < 100) continue;
					if (currentTick < lastCombat) this.lastCombatTicks.delete(player.id);
				}

				// 检查下一次回血的时间戳（独立计时器，彻底根除 modulo 周期取模不命中的问题）
				const nextHeal = this.nextHealTicks.get(player.id) || 0;
				if (currentTick < nextHeal) continue;

				if (player.hasTag("apoc:downed") || player.hasTag("apoc:downed_pending") ||
					player.hasTag("pvp:downed") || player.hasTag("pvp:dead") || player.hasTag("apoc:true_death")) continue;
				const intervalTicks = 20;
				const healAmount = health.effectiveMax * regenPercent[Math.min(5, regenLvl)] / 100;
				this.nextHealTicks.set(player.id, currentTick + intervalTicks);

				const targetHp = Math.min(health.effectiveMax, health.currentValue + healAmount);
				health.setCurrentValue(targetHp);
				if (targetHp >= health.effectiveMax - 0.05) this.unwatchHealth(id);

				// 播放微弱生命回升粒子与轻柔提示音
				try {
					player.dimension.spawnParticle("minecraft:villager_happy", {
						x: player.location.x,
						y: player.location.y + 0.8,
						z: player.location.z
					});
					player.dimension.playSound("random.pop", player.location, { volume: 0.25, pitch: 1.8 });
				} catch {}
			} catch {}
		}
	}

	/**
	 * 注册战斗伤害与免伤监听
	 */
	static registerEvents() {
		try {
			if (world.afterEvents?.entityHealthChanged?.subscribe) {
				world.afterEvents.entityHealthChanged.subscribe(({ entity }) => {
					if (entity?.typeId === "minecraft:player") this.watchHealth(entity);
				}, { entityTypes: ["minecraft:player"] });
				this.healthEvents = true;
			}
		} catch { this.healthEvents = false; }
		world.afterEvents?.playerSpawn?.subscribe((event) => {
			const player = event.player;
			if (Utils.isValid(player)) {
				this.syncPlayerTags(player);
			}
		});

		world.afterEvents?.entityDie?.subscribe((event) => {
			if (event.deadEntity?.typeId === "minecraft:player") {
				this.nextHealTicks.delete(event.deadEntity.id);
				this.lastCombatTicks.delete(event.deadEntity.id);
				this.regenLevels.delete(event.deadEntity.id);
				this.unwatchHealth(event.deadEntity.id);
			}
		});

		world.afterEvents?.playerLeave?.subscribe((event) => {
			this.nextHealTicks.delete(event.playerId);
			this.lastCombatTicks.delete(event.playerId);
			this.regenLevels.delete(event.playerId);
			this.unwatchHealth(event.playerId);
		});

		const hurt = world.afterEvents?.entityHurt;
		if (!hurt?.subscribe) return;

		hurt.subscribe((event) => {
			try {
				const { damage, damageSource, hurtEntity } = event;
				const attacker = damageSource?.damagingEntity;

				// 1. 受击者为玩家，记录战斗状态并处理非枪械伤害免伤补偿
				if (hurtEntity?.typeId === "minecraft:player") {
					this.markCombat(hurtEntity);

					// 枪械命中由 DamageHandler 在扣血前已直接扣减（cause === 'override' 且来自枪械/子弹）
					// 此处针对怪物攻击、骷髅射箭、爆炸、跌落、火焰、毒素等一切直接伤害进行免伤结算
					const isGunDamage = (damageSource.cause === "override") &&
						(damageSource.damagingEntity?.typeId === "minecraft:player" ||
						 (damageSource.damagingProjectile && damageSource.damagingProjectile.typeId.includes("bullet")));

					if (!isGunDamage && damage > 0) {
						const stats = this.getStats(hurtEntity);
						let reduction = COMBAT_ATTRIBUTES.damage_reduction.getBonus(stats.damage_reduction);
						if (reduction <= 0) {
							const tag = hurtEntity.getTags()?.find(t => t.startsWith("gene:dr:"));
							if (tag) reduction = Number(tag.split(":")[2]) || 0;
						}

						if (reduction > 0) {
							const health = hurtEntity.getComponent("minecraft:health");
							if (health && health.currentValue > 0) {
								const rawAbsorbed = damage * reduction;
								if (rawAbsorbed > 0.02) {
									const toRestore = Math.min(rawAbsorbed, health.effectiveMax - health.currentValue);
									if (toRestore > 0.01) {
										system.run(() => {
											try {
												if (hurtEntity.isValid()) {
													const h = hurtEntity.getComponent("minecraft:health");
													if (h && h.currentValue > 0) {
														h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + toRestore));
														try {
															hurtEntity.dimension.playSound("armor.equip_iron", hurtEntity.location, { volume: 0.35, pitch: 1.6 });
														} catch {}
													}
												}
											} catch {}
										});
									}
								}
							}
						}
					}
				}

				// 2. 攻击者为玩家，记录战斗状态并处理原版近战武器伤害加成与暴击
				if (attacker?.typeId === "minecraft:player") {
					this.markCombat(attacker);

					if (damageSource.cause === "entityAttack" && hurtEntity && hurtEntity.isValid()) {
						const stats = this.getStats(attacker);
						const meleeBonusPct = COMBAT_ATTRIBUTES.melee_dmg.getBonus(stats.melee_dmg);
						const critRate = COMBAT_ATTRIBUTES.crit_rate.getBonus(stats.crit_rate);

						let extraDamage = 0;
						let isCrit = false;

						if (meleeBonusPct > 0) {
							extraDamage += damage * meleeBonusPct;
						}

						if (critRate > 0 && Math.random() < critRate) {
							isCrit = true;
							extraDamage += (damage + extraDamage) * 0.6;
						}

						if (extraDamage > 0.1) {
							const finalExtra = extraDamage;
							system.run(() => {
								try {
									if (hurtEntity.isValid()) {
										hurtEntity.applyDamage(finalExtra, {
											cause: "override",
											damagingEntity: attacker
										});
										if (isCrit) {
											hurtEntity.dimension.spawnParticle("minecraft:critical_hit_emitter", hurtEntity.location);
											attacker.dimension.playSound("random.orb", attacker.location, { volume: 0.6, pitch: 1.5 });
										}
									}
								} catch {}
							});
						}
					}
				}
			} catch {}
		});
	}
}
