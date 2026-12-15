// Time is measured in game ticks. No per-player timers or world scans.
export const RULES = [
  {
    title: "请保持安静",
    hint: "15秒内只可潜行或静止，勿开柜、射击",
    seconds: 15,
    sound: "xp_backrooms:death_entity.footsteps",
  },
  { title: "不要回头", hint: "10秒内不要转身看身后", seconds: 10, sound: "xp_backrooms:block.damp_carpet.step" },
  { title: "大停电", hint: "停电25秒，保持理智，远离异常实体", seconds: 25, sound: "xp_backrooms:switches.off" },
  {
    title: "封存通知",
    hint: "红灯期间不要打开储物柜，等待18秒",
    seconds: 18,
    sound: "xp_backrooms:doors_death.slam",
  },
  { title: "红色警报", hint: "20秒内离开警报源至少14格", seconds: 20, sound: "xp_backrooms:death_entity.entry" },
];
export const TAG_SHOT = "apoc_backrooms:shot";
const STATUS = "apoc_backrooms:sanity",
  NOTICE = "apoc_backrooms:notice";
const clamp = (n) => Math.max(0, Math.min(n, 100));
const silent = (fn) => {
  try {
    return fn();
  } catch {}
};
const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = (a) => Math.abs((((a % 360) + 540) % 360) - 180);
const roll = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
// Dynamic properties belong to the writing pack. The existing vitals HUD
// is in another pack, so mirror a compact, non-authoritative tag on change.
export function clearMind(p) {
  for (const name of p.getTags()) if (name.startsWith("br_mind:")) p.removeTag(name);
}
function publish(p, s) {
  const value = Math.ceil(s.sanity);
  if (value !== s.shown) {
    p.setDynamicProperty(STATUS, value);
    s.shown = value;
  }
  const line = "br_mind:" + value + ":" + encodeURIComponent(s.notice || "");
  if (s.hud !== line) {
    if (s.hud) p.removeTag(s.hud);
    else clearMind(p);
    p.addTag(line);
    s.hud = line;
  }
}
export function alertText(s, now) {
  if (s.event) {
    const e = s.event;
    return "§e" + RULES[e.index].title + " " + Math.max(0, Math.ceil((e.end - now) / 20)) + "秒";
  }
  return s.noise >= 65 ? "§c噪音过高" : "";
}
export function createDirector(api, rng = Math.random) {
  const runs = new Map();
  const now = () => api.now();
  function sound(p, id, volume = 0.6, behind = false) {
    const options = { volume, pitch: 1 };
    if (behind) {
      const v = p.getViewDirection(),
        pos = p.location;
      options.location = { x: pos.x - v.x * 2, y: pos.y + 0.2, z: pos.z - v.z * 2 };
    }
    silent(() => p.playSound(id, options));
  }
  const observing = (p) => String(p.getGameMode?.()).toLowerCase() === "spectator";
  // Piggyback on the expedition pulse. No spawned actors or additional timers.
  function footsteps(p, s, t, pos) {
    if (s.event || s.noise >= 65) {
      s.steps = undefined;
      return;
    }
    if (!s.steps && t >= s.nextSteps && s.walked >= 8) {
      const yaw = (p.getRotation().y + (rng() < 0.5 ? -1 : 1) * roll(rng, 110, 165)) * Math.PI / 180;
      s.steps = {
        x: pos.x, y: pos.y + 0.2, z: pos.z, dx: -Math.sin(yaw), dz: Math.cos(yaw),
        count: roll(rng, 2, 4), next: t, pitch: 0.77 + rng() * 0.23,
        id: rng() < 0.7 ? "xp_backrooms:block.damp_carpet.step" : "xp_backrooms:bacteria.walk",
      };
      s.nextSteps = t + 20 * roll(rng, 35, 75);
      s.walked = 0;
    }
    const seq = s.steps;
    if (!seq || t < seq.next) return;
    const distance = 2 + seq.count;
    silent(() => p.playSound(seq.id, {
      location: { x: seq.x + seq.dx * distance, y: seq.y, z: seq.z + seq.dz * distance },
      volume: 0.42, pitch: seq.pitch,
    }));
    seq.next = t + roll(rng, 8, 14);
    if (--seq.count === 0) s.steps = undefined;
  }
  function schedule(s) {
    s.next = now() + 20 * roll(rng, 95, 165);
    s.distance = 0;
    s.event = null;
  }
  function join(p) {
    let s = runs.get(p.id);
    if (!s) {
      const value = p.getDynamicProperty(STATUS);
      s = {
        sanity: Number.isFinite(value) ? clamp(value) : 100,
        noise: 0,
        previous: -1,
        pulse: now(),
        alarm: 0,
        nextScare: now() + 400,
        blockUntil: 0,
      };
      runs.set(p.id, s);
    } else if (s.sanity <= 0) s.sanity = 35;
    if (p.hasTag(TAG_SHOT)) p.removeTag(TAG_SHOT);
    s.steps = undefined;
    s.walked = 0;
    s.explored = 0;
    s.encounterAt = now() + 20 * roll(rng, 55, 80);
    s.nextSteps = now() + 20 * roll(rng, 18, 35);
    s.last = p.location;
    s.lastJump = !!p.isJumping;
    s.pause = false;
    s.event = null;
    s.shown = undefined;
    s.notice = undefined;
    s.lastNode = "";
    schedule(s);
    publish(p, s);
  }
  function pause(p) {
    const s = runs.get(p.id);
    if (s) {
      s.pause = true;
      s.event = null;
    }
    silent(() => clearMind(p));
    if (s) s.hud = undefined;
    silent(() => p.setDynamicProperty(NOTICE, undefined));
  }
  function fresh(p) {
    const s = runs.get(p.id);
    return s && !s.pause ? s : undefined;
  }
  function reward(p, kind, count, seconds) {
    if (!api.eligible(p)) return;
    const key = "apoc_backrooms:reward_" + kind;
    const time = api.clock();
    if ((Number(p.getDynamicProperty(key)) || 0) > time) return;
    // Spend the entitlement before inventory callbacks can re-enter.
    p.setDynamicProperty(key, time + seconds * 1000);
    api.give(p, count);
    p.sendMessage("§6[后室] §f获得游戏券 ×" + count);
  }
  function start(p, index) {
    const s = fresh(p);
    if (!s || s.event) return;
    const rule = RULES[index];
    s.previous = index;
    s.event = {
      preview: !api.eligible(p),
      index,
      origin: p.location,
      yaw: p.getRotation().y,
      start: now() + 60,
      end: now() + 60 + rule.seconds * 20,
      safe: false,
      heard: false,
    };
    sound(p, rule.sound, 0.7, index === 1);
    p.sendMessage("§6[后室广播] §f" + rule.title + " §7· 3秒后生效\n§e" + rule.hint);
  }
  function finish(p, s, success) {
    const e = s.event;
    if (!e) return;
    if (e.index === 2) sound(p, "xp_backrooms:switches.on");
    if (e.preview || !api.eligible(p)) {
      p.sendMessage("§7[后室] 广播演练结束。");
    } else if (success) {
      s.sanity = clamp(s.sanity + 5);
      p.sendMessage("§a[后室] 异常解除，理智恢复5点。");
      reward(p, "event", roll(rng, 3, 6), 90);
    } else {
      s.sanity = clamp(s.sanity - (e.index === 4 ? 25 : 15));
      s.noise = 100;
      sound(p, "xp_backrooms:bacteria.scream", 0.55, true);
      p.sendMessage("§c[后室] 违反规则，理智下降，附近传来异响。");
    }
    schedule(s);
    publish(p, s);
  }
  function noise(p, amount, action) {
    const s = fresh(p);
    if (!s) return;
    s.noise = clamp(s.noise + amount);
    const e = s.event;
    if (!e || now() < e.start || now() >= e.end) return;
    if (
      (e.index === 0 && ["run", "locker", "print", "shot", "jump", "walk"].includes(action)) ||
      (e.index === 3 && action === "locker")
    )
      finish(p, s, false);
  }
  function almond(p) {
    const s = fresh(p);
    if (!s) return;
    s.sanity = clamp(s.sanity + 25);
    publish(p, s);
    p.sendMessage("§b[杏仁水] 理智恢复至 " + Math.ceil(s.sanity) + "/100");
  }
  function percept(p, s) {
    const t = now();
    if (s.sanity <= 0) {
      s.event = null;
      p.sendMessage("§4[后室] 理智耗尽，死亡层级正在接近。");
      api.lost(p);
      return;
    }
    if (s.sanity < 70 && t >= s.nextScare) {
      s.nextScare = t + 20 * roll(rng, 14, 32);
      sound(
        p,
        s.sanity < 40 ? "xp_backrooms:death_entity.groans" : "xp_backrooms:block.damp_carpet.step",
        0.45,
        true,
      );
      if (s.sanity < 40 && !s.event) p.sendMessage("§8[杂音] §7……出口就在你身后……");
      if (s.sanity < 20) api.darkness(p, 35);
    }
  }
  function second(p, s) {
    // Life publishes a one-shot marker only when swimming actually restored water.
    if (p.hasTag("apoc_water:uncanny")) {
      p.removeTag("apoc_water:uncanny");
      s.sanity = clamp(s.sanity - 5);
    }
    const t = now(),
      node = api.room(p);
    const friends = api.near(p);
    const together = friends.some((other) => other.id !== p.id && !!fresh(other));
    const hazmat = api.suit(p);
    const dark = (s.event?.index === 2 && t >= s.event.start) || node?.is_lit === false;
    const drain = ((4 + (dark ? 3 : 0)) / 60) * (hazmat ? 0.65 : 1) * (together ? 0.75 : 1);
    s.sanity = clamp(s.sanity - drain);
    if (node?.type === "rare") {
      const where = node.origin.x + "," + node.origin.z;
      if (where !== s.lastNode) {
        s.lastNode = where;
        if (api.discover(p, where)) reward(p, "rare", roll(rng, 5, 8), 180);
      }
    }
    if (!s.event && t >= s.next && s.distance >= 32 && !observing(p)) {
      const index = (s.previous + 1 + roll(rng, 0, s.previous === -1 ? 4 : 3)) % RULES.length;
      start(p, index);
      for (const other of friends) {
        const mate = fresh(other);
        if (
          other.id !== p.id &&
          mate &&
          !mate.event &&
          mate.distance >= 32 &&
          t >= mate.next - 400 &&
          !observing(other)
        )
          start(other, index);
      }
    }
    if (!s.event && s.noise < 65 && t >= s.encounterAt && s.explored >= 24 && api.eligible(p)) {
      s.explored = 0;
      s.encounterAt = t + 20 * roll(rng, 35, 60);
      if (rng() < (dark ? 0.8 : 0.5)) api.encounter?.(p);
    }
    if (s.noise >= 65 && t >= s.alarm && api.eligible(p)) {
      s.alarm = t + 600;
      sound(p, "xp_backrooms:death_entity.footsteps", 0.52, true);
      api.attract(p);
    }
    if (s.event?.index === 2 && t >= s.event.start) {
      api.darkness(p, 45);
      if (!s.event.heard && !s.event.preview && api.eligible(p)) {
        s.event.heard = true;
        api.attract(p, true);
      }
    }
    if (s.event?.index === 1 && t >= s.event.start && t % 40 < 20) sound(p, RULES[1].sound, 0.72, true);
    if (s.event?.index === 4 && t >= s.event.start && !s.event.safe && t % 60 < 20)
      sound(p, "xp_backrooms:death_lamp.start");
    if (s.event?.index === 3 && t >= s.event.start && t % 80 < 20)
      sound(p, "xp_backrooms:doors_death.slam", 0.42, true);
    percept(p, s);
    if (s.pause) return;
    const text = alertText(s, t);
    if (text !== s.notice) {
      p.setDynamicProperty(NOTICE, text || undefined);
      s.notice = text;
    }
    publish(p, s);
  }
  function tick(p) {
    const s = fresh(p);
    if (!s) return;
    const t = now(),
      pos = p.location;
    if (observing(p)) {
      if (s.event) schedule(s);
      s.steps = undefined;
      s.last = pos;
      if (s.notice) {
        s.notice = "";
        p.setDynamicProperty(NOTICE, undefined);
        publish(p, s);
      }
      return;
    }
    const dist = horizontal(s.last, pos);
    s.last = pos;
    s.noise = Math.max(0, s.noise - 2);
    if (dist > 0.05 && dist < 10) {
      s.distance += dist;
      s.walked += dist;
      s.explored += dist;
      if (p.isSneaking) noise(p, 0.25, "sneak");
      else if (p.isSprinting) noise(p, 4, "run");
      else noise(p, 0.75, "walk");
    }
    footsteps(p, s, t, pos);
    if (p.isJumping && !s.lastJump) noise(p, 10, "jump");
    s.lastJump = !!p.isJumping;
    if (p.hasTag(TAG_SHOT)) {
      p.removeTag(TAG_SHOT);
      noise(p, 35, "shot");
    }
    const e = s.event;
    if (e && t >= e.start) {
      if (e.index === 1 && wrap(p.getRotation().y - e.yaw) > 105) finish(p, s, false);
      else if (e.index === 4 && !e.safe && horizontal(e.origin, pos) >= 14) {
        e.safe = true;
        p.sendMessage("§a[后室] 已离开警报源，等待警报解除。");
      }
      if (s.event && t >= e.end) finish(p, s, e.index !== 4 || e.safe);
    } else if (e && e.index === 1) e.yaw = p.getRotation().y;
    if (t >= s.pulse) {
      s.pulse = t + 20;
      second(p, s);
    }
  }
  function hurt(p) {
    const s = fresh(p);
    if (!s || s.blockUntil > now()) return;
    s.blockUntil = now() + 60;
    s.sanity = clamp(s.sanity - 5);
    publish(p, s);
  }
  function deathExit(p) {
    const s = runs.get(p.id);
    if (!s || !s.pause || s.completed) return;
    s.completed = true;
    reward(p, "escape", roll(rng, 15, 25), 600);
  }
  function canPrint(p) {
    const s = fresh(p);
    return !!s && Math.ceil(s.sanity) >= 20;
  }
  function print(p, cost, anomaly) {
    const s = fresh(p);
    if (!s) return;
    s.sanity = clamp(s.sanity - cost);
    noise(p, 40, "print");
    if (anomaly) s.noise = 100;
    publish(p, s);
  }
  return { join, pause, tick, noise, almond, hurt, deathExit, canPrint, print, remove: (id) => runs.delete(id) };
}
