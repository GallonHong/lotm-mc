import { onlinePlayers } from "../runtime/online.js";
import { world, system } from "@minecraft/server";
import { SocialStore, normalizePlayerName } from "../data/socialStore.js";
import { Config } from "../config.js";
import { Utils } from "../utils.js";
import { AuditManager } from "./audit.js";
import { BattlePassManager } from "./battle_pass.js";

const WAR_STATE_KEY = "sapi:social:guild_wars:v1";

function readWarState() {
	try {
		const raw = world.getDynamicProperty(WAR_STATE_KEY);
		if (typeof raw !== "string" || !raw) return { wars: [], requests: [], cooldowns: {} };
		const parsed = JSON.parse(raw);
		return {
			wars: Array.isArray(parsed?.wars) ? parsed.wars : [],
			requests: Array.isArray(parsed?.requests) ? parsed.requests : [],
			cooldowns: parsed?.cooldowns && typeof parsed.cooldowns === "object" ? parsed.cooldowns : {},
		};
	} catch {
		return { wars: [], requests: [], cooldowns: {} };
	}
}

function saveWarState(state) {
	try {
		world.setDynamicProperty(WAR_STATE_KEY, JSON.stringify(state));
		GuildWarManager.watch(state);
		return true;
	} catch (error) {
		console.warn(`[GuildWar] Failed to save war state: ${error}`);
		return false;
	}
}

function pairKey(a, b) {
	return [String(a || ""), String(b || "")].sort().join(":");
}

function onlineMembers(guild) {
	const set = new Set((guild?.members || []).map(m => normalizePlayerName(m.name)));
	return onlinePlayers().filter(p => set.has(normalizePlayerName(p.name)));
}

function broadcastGuild(guild, msg) {
	for (const p of onlineMembers(guild)) {
		Utils.tell(p, msg);
	}
}

export class GuildWarManager {
	static killCooldowns = new Map();

	static init() {
		this.watch(readWarState());
	}

	static watch(state) {
		if (!state.wars.length && !state.requests.length) {
			if (this.timer !== undefined) system.clearRun(this.timer);
			this.timer = undefined;
			this.killCooldowns.clear();
			return;
		}
		if (this.timer !== undefined) return;
		this.timer = system.runInterval(() => {
			try { this.tickWars(); } catch (e) { console.warn(`[GuildWar] tick error: ${e}`); }
		}, 100);
	}

	static formatRemaining(ms) {
		const sec = Math.max(0, Math.floor(ms / 1000));
		const h = Math.floor(sec / 3600);
		const m = Math.floor((sec % 3600) / 60);
		const s = sec % 60;
		if (h > 0) return `${h}小时${m}分`;
		if (m > 0) return `${m}分${s}秒`;
		return `${s}秒`;
	}

	static tickWars() {
		const state = readWarState();
		const now = Date.now();
		let dirty = false;

		// Expire stale war requests (> 30 min)
		const nextRequests = state.requests.filter(r => now - Number(r.createdAt || 0) < 30 * 60 * 1000);
		if (nextRequests.length !== state.requests.length) {
			state.requests = nextRequests;
			dirty = true;
		}

		const remainingWars = [];
		for (const war of state.wars) {
			const gA = SocialStore.getGuild(war.attackerId);
			const gB = SocialStore.getGuild(war.defenderId);
			if (!gA || !gB) {
				dirty = true;
				continue;
			}
			if (war.status === "prep" && now >= war.prepEndsAt) {
				war.status = "active";
				dirty = true;
				const msg = `§4[公会战争] §6[${gA.tag}] ${gA.name} §f与 §6[${gB.tag}] ${gB.name} §c备战结束，正式开战！（持续 2 小时，可相互掠夺公会地皮物资）`;
				for (const p of onlinePlayers()) {
					Utils.tell(p, msg);
					Utils.sound.warn(p);
				}
			}
			if (now >= war.endsAt) {
				dirty = true;
				const endMsg = `§e[公会战争] §6[${gA.tag}] ${gA.name} §f与 §6[${gB.tag}] ${gB.name} §e的交战时间已结束，双方领地恢复和平保护！`;
				for (const p of onlinePlayers()) Utils.tell(p, endMsg);
				AuditManager.log("guild_war_end", null, `${gA.name} vs ${gB.name}`, `kills=${war.kills?.[gA.id] || 0}:${war.kills?.[gB.id] || 0}`);
				continue;
			}
			remainingWars.push(war);
		}
		if (remainingWars.length !== state.wars.length) state.wars = remainingWars;
		if (dirty) saveWarState(state);
		return state;
	}

	static getActiveWar(guildId) {
		if (!guildId) return null;
		const state = this.tickWars();
		return state.wars.find(w => w.attackerId === guildId || w.defenderId === guildId) || null;
	}

	static isWarLocked(guildId) {
		return !!this.getActiveWar(guildId);
	}

	static isGuildInActiveWar(guildId) {
		const war = this.getActiveWar(guildId);
		return !!war && war.status === "active";
	}

	static areAtWar(guildIdA, guildIdB) {
		if (!guildIdA || !guildIdB || guildIdA === guildIdB) return false;
		const war = this.getActiveWar(guildIdA);
		return !!war && war.status === "active" &&
			((war.attackerId === guildIdA && war.defenderId === guildIdB) ||
			 (war.attackerId === guildIdB && war.defenderId === guildIdA));
	}

	static getPendingRequestsFor(guildId) {
		const state = readWarState();
		const now = Date.now();
		return state.requests.filter(r => r.targetId === guildId && now - Number(r.createdAt || 0) < 30 * 60 * 1000);
	}

	static getOutgoingRequestsFrom(guildId) {
		const state = readWarState();
		const now = Date.now();
		return state.requests.filter(r => r.fromId === guildId && now - Number(r.createdAt || 0) < 30 * 60 * 1000);
	}

	static declareWar(fromGuild, targetGuild, leaderPlayer) {
		if (!fromGuild || !targetGuild || fromGuild.id === targetGuild.id) {
			return { ok: false, reason: "目标公会无效。" };
		}
		if (this.getActiveWar(fromGuild.id)) {
			return { ok: false, reason: "本公会当前已有进行中的战争或备战。" };
		}
		if (this.getActiveWar(targetGuild.id)) {
			return { ok: false, reason: "对方公会当前正在交战中，无法重复宣战。" };
		}
		const state = readWarState();
		const now = Date.now();
		const key = pairKey(fromGuild.id, targetGuild.id);
		const cooldownUntil = Number(state.cooldowns[key] || 0);
		if (now < cooldownUntil) {
			return { ok: false, reason: `刚被拒绝过宣战，需等待 ${this.formatRemaining(cooldownUntil - now)} 后再试。` };
		}
		if (state.requests.some(r => r.fromId === fromGuild.id && r.targetId === targetGuild.id)) {
			return { ok: false, reason: "已向该公会发送过宣战书，请等待对方会长回应。" };
		}
		const req = {
			id: `warreq_${now}_${Math.floor(Math.random() * 1000)}`,
			fromId: fromGuild.id,
			fromName: fromGuild.name,
			fromTag: fromGuild.tag,
			targetId: targetGuild.id,
			targetName: targetGuild.name,
			targetTag: targetGuild.tag,
			createdAt: now,
		};
		state.requests.push(req);
		saveWarState(state);
		broadcastGuild(targetGuild, `§c[公会战书] §6[${fromGuild.tag}] ${fromGuild.name} §e向本公会发起宣战！请会长前往「公会 -> 公会战争」选择承认应战或拒绝。`);
		AuditManager.log("guild_war_declare", leaderPlayer, targetGuild.name, fromGuild.name);
		BattlePassManager.recordEvent(leaderPlayer, "guild_war_action", 1);
		BattlePassManager.recordEvent(leaderPlayer, "guild_active", 1);
		return { ok: true };
	}

	static acceptWar(targetGuild, requestId, leaderPlayer) {
		const state = readWarState();
		const idx = state.requests.findIndex(r => r.id === requestId && r.targetId === targetGuild.id);
		if (idx < 0) return { ok: false, reason: "战书已过期或被撤回。" };
		const req = state.requests[idx];
		const fromGuild = SocialStore.getGuild(req.fromId);
		if (!fromGuild) {
			state.requests.splice(idx, 1);
			saveWarState(state);
			return { ok: false, reason: "宣战方公会已不存在。" };
		}
		if (state.wars.some(w => w.attackerId === fromGuild.id || w.defenderId === fromGuild.id || w.attackerId === targetGuild.id || w.defenderId === targetGuild.id)) {
			return { ok: false, reason: "有一方已进入其他战争。" };
		}
		state.requests.splice(idx, 1);
		// Clear other requests involving these two guilds
		state.requests = state.requests.filter(r => r.fromId !== fromGuild.id && r.targetId !== fromGuild.id && r.fromId !== targetGuild.id && r.targetId !== targetGuild.id);

		const now = Date.now();
		const prepMs = (Config.guildLand?.warPrepSeconds || 300) * 1000;
		const durMs = (Config.guildLand?.warDurationSeconds || 7200) * 1000;
		const war = {
			id: `war_${now}`,
			attackerId: fromGuild.id,
			defenderId: targetGuild.id,
			status: "prep",
			startedAt: now,
			prepEndsAt: now + prepMs,
			endsAt: now + prepMs + durMs,
			kills: { [fromGuild.id]: 0, [targetGuild.id]: 0 },
			lootedCoins: { [fromGuild.id]: 0, [targetGuild.id]: 0 },
			peaceRequestedBy: "",
		};
		state.wars.push(war);
		saveWarState(state);
		const msg = `§4[公会宣战成立] §6[${fromGuild.tag}] ${fromGuild.name} §fVS §6[${targetGuild.tag}] ${targetGuild.name} §e！进入 §c5 分钟备战阶段§e，之后将开启 §c2 小时相互掠夺期§e（期间锁定释放地皮与解散公会）！`;
		for (const p of onlinePlayers()) {
			Utils.tell(p, msg);
			Utils.sound.warn(p);
		}
		AuditManager.log("guild_war_accept", leaderPlayer, fromGuild.name, targetGuild.name);
		try {
			leaderPlayer?.runCommand?.(`scriptevent daily:hope_news 公会宣战爆发：[${fromGuild.tag}] VS [${targetGuild.tag}]|${fromGuild.name} 与 ${targetGuild.name} 正式进入公会战备战阶段！|荒野战区|3`);
		} catch {}
		BattlePassManager.recordEvent(leaderPlayer, "guild_war_action", 1);
		BattlePassManager.recordEvent(leaderPlayer, "guild_active", 1);
		return { ok: true, war };
	}

	static declineWar(targetGuild, requestId, leaderPlayer) {
		const state = readWarState();
		const idx = state.requests.findIndex(r => r.id === requestId && r.targetId === targetGuild.id);
		if (idx < 0) return false;
		const req = state.requests[idx];
		state.requests.splice(idx, 1);
		const cdMs = (Config.guildLand?.warDeclineCooldownSeconds || 600) * 1000;
		state.cooldowns[pairKey(req.fromId, req.targetId)] = Date.now() + cdMs;
		saveWarState(state);
		const fromGuild = SocialStore.getGuild(req.fromId);
		if (fromGuild) broadcastGuild(fromGuild, `§8[公会外交] §e[${targetGuild.tag}] ${targetGuild.name} 拒绝了你的宣战请求。`);
		AuditManager.log("guild_war_decline", leaderPlayer, req.fromName, targetGuild.name);
		return true;
	}

	static togglePeaceRequest(guild, leaderPlayer) {
		const state = readWarState();
		const idx = state.wars.findIndex(w => w.attackerId === guild.id || w.defenderId === guild.id);
		if (idx < 0) return { ok: false, reason: "当前没有进行中的战争。" };
		const war = state.wars[idx];
		const otherId = war.attackerId === guild.id ? war.defenderId : war.attackerId;
		const otherGuild = SocialStore.getGuild(otherId);
		if (!war.peaceRequestedBy) {
			war.peaceRequestedBy = guild.id;
			saveWarState(state);
			if (otherGuild) broadcastGuild(otherGuild, `§e[公会停战] §6[${guild.tag}] ${guild.name} §e请求提前停战，请会长前往「公会战争」同意或忽略。`);
			return { ok: true, ended: false };
		}
		if (war.peaceRequestedBy === guild.id) {
			war.peaceRequestedBy = "";
			saveWarState(state);
			return { ok: true, ended: false, canceled: true };
		}
		// Other side already requested -> mutual peace!
		state.wars.splice(idx, 1);
		saveWarState(state);
		const msg = `§a[公会停战] §6[${guild.tag}] ${guild.name} §f与 §6[${otherGuild?.tag || "?"}] ${otherGuild?.name || "对方"} §a已达成停战协议，双方领地恢复和平保护！`;
		for (const p of onlinePlayers()) Utils.tell(p, msg);
		AuditManager.log("guild_war_peace", leaderPlayer, guild.name, otherGuild?.name || otherId);
		return { ok: true, ended: true };
	}

	static onPlayerKilled(victim, killer) {
		if (!victim || !killer || victim.id === killer.id) return;
		const vGuild = SocialStore.guildForPlayer(victim.name);
		const kGuild = SocialStore.guildForPlayer(killer.name);
		if (!vGuild || !kGuild || !this.areAtWar(vGuild.id, kGuild.id)) return;

		const state = readWarState();
		const war = state.wars.find(w => w.status === "active" &&
			((w.attackerId === vGuild.id && w.defenderId === kGuild.id) ||
			 (w.attackerId === kGuild.id && w.defenderId === vGuild.id)));
		if (!war) return;

		war.kills = war.kills || {};
		war.kills[kGuild.id] = Number(war.kills[kGuild.id] || 0) + 1;

		// Treasury plunder with 60s per-victim cooldown to prevent kill-farming
		const now = Date.now();
		const cdKey = `${kGuild.id}:${normalizePlayerName(victim.name)}`;
		const lastSteal = Number(this.killCooldowns.get(cdKey) || 0);
		let stolen = 0;
		if (now - lastSteal >= 60000 && vGuild.treasury > 0) {
			this.killCooldowns.set(cdKey, now);
			const rate = Number(Config.guildLand?.warKillTreasuryStealRate || 0.02);
			stolen = Math.min(vGuild.treasury, Math.max(1, Math.floor(vGuild.treasury * rate)));
			vGuild.treasury -= stolen;
			kGuild.treasury += stolen;
			SocialStore.saveGuild(vGuild);
			SocialStore.saveGuild(kGuild);
			war.lootedCoins = war.lootedCoins || {};
			war.lootedCoins[kGuild.id] = Number(war.lootedCoins[kGuild.id] || 0) + stolen;
		}
		saveWarState(state);
		BattlePassManager.recordEvent(killer, "guild_war_action", 1);

		const stealMsg = stolen > 0 ? `并掠夺敌方公会资金 §6${stolen} 金币` : "";
		broadcastGuild(kGuild, `§a[公会战报] §e${killer.name} §a击杀了敌对公会 §c[${vGuild.tag}] ${victim.name}§a！${stealMsg}`);
		broadcastGuild(vGuild, `§c[公会战报] §e${victim.name} §c被敌对公会 §6[${kGuild.tag}] ${killer.name} §c击杀！${stolen > 0 ? `公会资金损失 §6${stolen} 金币` : ""}`);
	}
}
