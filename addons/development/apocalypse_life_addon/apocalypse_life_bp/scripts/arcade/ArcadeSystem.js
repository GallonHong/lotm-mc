import { freeHopePlay, endHopePlay, guestPayout, isTrial } from "../story/ChapterOne.js";
// ---- i18n runtime (auto-generated) ----
const __i18n = (() => {
  const g = globalThis, K = "__ADDON_I18N_hsqb0e";
  if (g[K]) return g[K];
  const m = new Map(), p = [], cache = new Map(), FUZZY_MAX = 600;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const T = (v) => {
    if (v !== null && typeof v === "object") return v;
    const s = String(v);
    return lookup(s) || { text: s };
  };
  // 多行文本按“每行去掉首尾空白”再比一次（代码常先 trim 每行再显示）
  const N = (s) => s.split("\n").map((l) => l.trim()).join("\n");
  const one = (s) => {
    let k = m.get(s);
    if (k) return [{ translate: k }];
    if (s.indexOf("\n") >= 0 && (k = m.get(N(s)))) return [{ translate: k }];
    const mm = /^((?:\u00a7.|\s)*)([\s\S]*?)((?:\u00a7.|\s)*)$/.exec(s);
    if (mm && mm[2] !== s && (k = m.get(mm[2]))) {
      const r = [{ translate: k }];
      if (mm[1]) r.unshift({ text: mm[1] });
      if (mm[3]) r.push({ text: mm[3] });
      return r;
    }
    // 下面是模糊匹配：太长、或去掉颜色码和图标字形后没有字母的（小地图、进度条这类字形画）直接放弃，
    // 否则每 tick 刷新的长字符串会让正则回溯卡死脚本（Watchdog hang）
    if (s.length > FUZZY_MAX || !/\p{L}/u.test(s.replace(/\u00a7./g, "").replace(/[\ue000-\uf8ff]/g, ""))) return null;
    const pat = (t) => {
      for (const [pk, re, , ord, lits] of p) {
        // 先用字面量片段快速排除：开头、结尾、中间片段按顺序都得出现
        const last = lits[lits.length - 1];
        if (!t.startsWith(lits[0]) || !t.endsWith(last)) continue;
        let at = lits[0].length, ok = true;
        for (let i = 1; i < lits.length - 1; i++) { if (!lits[i]) continue; const j = t.indexOf(lits[i], at); if (j < 0) { ok = false; break; } at = j + lits[i].length; }
        if (!ok || at > t.length - last.length) continue;
        const x = re.exec(t);
        if (!x) continue;
        let caps = x.slice(1);
        if (ord && ord.length) { const a = []; ord.forEach((g, i) => { if (a[g - 1] === undefined) a[g - 1] = caps[i]; }); for (let i = 0; i < a.length; i++) if (a[i] === undefined) a[i] = ""; caps = a; }
        return [{ translate: pk, with: { rawtext: caps.map(T) } }];
      }
      return null;
    };
    let r = pat(s);
    if (r) return r;
    // 句式两端多了颜色码（如 "§c" + reason）
    if (mm && mm[2] !== s && mm[2] && (r = pat(mm[2]))) {
      if (mm[1]) r.unshift({ text: mm[1] });
      if (mm[3]) r.push({ text: mm[3] });
      return r;
    }
    // 数值 + 名称（如 "+2.5 skill xp"、"12 xp"）：名称认识时只翻名称，数字和符号原样保留
    const nm = /^((?:\u00a7.|[\s\d+\-.,%:\/()\ue000-\uf8ff])*)([\s\S]*?)((?:\u00a7.|[\s\d+\-.,%:\/()\ue000-\uf8ff])*)$/.exec(s);
    if (nm && nm[2] && nm[2] !== s && /\d/.test(nm[1] + nm[3]) && (k = m.get(nm[2]))) {
      const r3 = [{ translate: k }];
      if (nm[1]) r3.unshift({ text: nm[1] });
      if (nm[3]) r3.push({ text: nm[3] });
      return r3;
    }
    // 颜色码被代码替换过（如浅色背景下把 §7 换成 §8）：忽略颜色码再比一次，用原文的颜色
    const core = mm ? mm[2] : s;
    const sf = F(core);
    if (sf && /[^\s\d\p{P}]/u.test(sf)) {
      if (!cf) { cf = new Map(); for (const [t, kk] of m) { const f = F(t); if (f && !cf.has(f)) cf.set(f, kk); } }
      if ((k = cf.get(sf))) {
        const r2 = [{ translate: k }];
        // 原文自带颜色码，两端只补回空白
        const w1 = mm ? F2(mm[1]) : "", w3 = mm ? F2(mm[3]) : "";
        if (w1) r2.unshift({ text: w1 });
        if (w3) r2.push({ text: w3 });
        return r2;
      }
    }
    return runs(s) || list(s);
  };
  // 按颜色码分段，每段都认识（或没有文字）时逐段翻译："§a+2 max health §8[flat]§r"
  const runs = (s) => {
    const parts = s.split(/(\u00a7.)/);
    if (parts.length < 3) return null;
    const els = []; let hit = false;
    for (const x of parts) {
      if (!x) continue;
      if (/^\u00a7.$/.test(x) || !/[^\s\d\p{P}\p{S}]/u.test(x)) { els.push({ text: x }); continue; }
      const nm2 = /^([\s\d+\-.,%:\/()]*)([\s\S]*?)([\s\d+\-.,%:\/()]*)$/.exec(x);
      const k2 = m.get(x) || (nm2 && m.get(nm2[2]));
      if (!k2) return null;
      hit = true;
      if (!m.get(x) && nm2[1]) els.push({ text: nm2[1] });
      els.push({ translate: k2 });
      if (!m.get(x) && nm2[3]) els.push({ text: nm2[3] });
    }
    return hit ? els : null;
  };
  const F = (t) => t.replace(/§./g, "").trim();
  const F2 = (t) => t.replace(/§./g, "");
  let cf = null;
  // 用逗号 / 分号 / 竖线等拼起来的列表（如 names.join(", ")）：每一项都认识时逐项翻译
  // join("§7 or §f") 这类带文字的分隔符（静态扫描时登记）
  const seps = [];
  const list = (s) => {
    const alt = seps.filter((x) => s.indexOf(x) >= 0).map(esc);
    const parts = s.split(new RegExp("(" + (alt.length ? alt.join("|") + "|" : "") + "(?:\\s|\u00a7.)*[,;|&\u00b7\u2022\\/\uff0c\u3001](?:\\s|\u00a7.)*)"));
    if (parts.length < 3) return null;
    const els = [];
    for (let i = 0; i < parts.length; i++) {
      const x = parts[i];
      if (i % 2) {
        if (/[A-Za-z\u00c0-\uffff]{2,}/.test(x.replace(/\u00a7./g, ""))) { const t = one(x); if (t) { els.push(...t); continue; } }
        els.push({ text: x }); continue;
      }
      if (!x) continue;
      let k = m.get(x), y = null;
      // 分隔符吃掉了这一项开头的颜色码（", \u00a7eMagic connector"）：带上颜色码再找
      const lead = i > 0 ? (/(?:\u00a7.)+$/.exec(parts[i - 1]) || [""])[0] : "";
      if (!k && lead && (k = m.get(lead + x))) {
        const last = els[els.length - 1];
        if (last && typeof last.text === "string" && last.text.endsWith(lead)) last.text = last.text.slice(0, -lead.length);
        else k = null;
      }
      if (k) y = [{ translate: k }];
      else {
        const mm = /^((?:\u00a7.|\s)*)([\s\S]*?)((?:\u00a7.|\s)*)$/.exec(x);
        if (mm && (k = m.get(mm[2]))) { y = [{ translate: k }]; if (mm[1]) y.unshift({ text: mm[1] }); if (mm[3]) y.push({ text: mm[3] }); }
      }
      if (!y) return null;
      els.push(...y);
    }
    return els;
  };
  // 资源包界面拿来比较的文字（标题等于 'Magic' 时用自定义界面）：保持原文
  // 界面按前缀识别的数据（"inspecting:" + 方块名…）：前缀原样保留，后面的文字照常翻译
  const kept = new Set(), prefixes = [];
  const keep = (a, p) => { for (const x of a || []) kept.add(x); for (const x of p || []) if (prefixes.indexOf(x) < 0) prefixes.push(x); cache.clear(); };
  // 名字后面跟着等级、时间、数量（"Illumination III (0:44)"、"Speed II 1:30"）：只翻译名字，后面原样保留
  const tailOne = (s) => {
    const t = /^([\s\S]*?[^\s\u00a7])((?:\s+(?:\u00a7.)*(?:[IVXLCDM]+|[\d:.,%+\-\/\u00d7x]+|\([\d:.,%+\-\/\s]+\))(?:\u00a7.)*)+\s*)$/.exec(s);
    if (!t || !/[A-Za-z\u00c0-\uffff]{2,}/.test(t[1])) return null;
    const h = one(t[1]);
    return h ? [...h, { text: t[2] }] : null;
  };
  // " §8(chest/legs)"、"§a> Disable"：括号、斜杠、箭头等分开的几个词，每个都登记过 → 逐段换成译文
  const pieces = (s) => {
    if (s.length > 160 || !/[()\[\]\/,·|<>«»•*:]/.test(s)) return null;
    const parts = s.split(/(\u00a7.|[()\[\]\/,·|<>«»•*:]+)/);
    const els = []; let hit = false;
    for (const part of parts) {
      if (!part) continue;
      if (!/\p{L}/u.test(part) || /^\u00a7.$/.test(part)) { els.push({ text: part }); continue; }
      const core = part.trim(), x = one(core);
      if (!x) return null;
      const a = part.indexOf(core);
      if (a > 0) els.push({ text: part.slice(0, a) });
      els.push(...x); hit = true;
      if (a + core.length < part.length) els.push({ text: part.slice(a + core.length) });
    }
    return hit ? els : null;
  };
  const lookup = (s) => {
    if (cache.has(s)) return cache.get(s);
    if (kept.size && kept.has(s.replace(/^(?:§.|\s)+|(?:§.|\s)+$/g, ""))) { cache.set(s, null); return null; }
    for (const p of prefixes) {
      if (s.length > p.length && s.startsWith(p)) {
        const tail = lookup(s.slice(p.length));
        const r = tail ? { rawtext: [{ text: p }, ...tail.rawtext] } : null;
        cache.set(s, r);
        return r;
      }
    }
    // 按固定宽度排版的表单正文（"textures/...png" + 制表符补齐 + 进度 + 制表符补齐 + 描述）：只翻译最后一段，前面的位置不动
    let r = null;
    const tab = s.lastIndexOf("\t");
    if (tab >= 0 && tab < s.length - 1 && !m.has(s)) {
      const tail = lookup(s.slice(tab + 1));
      if (tail) r = [{ text: s.slice(0, tab + 1) }, ...tail.rawtext];
    }
    if (!r) r = one(s);
    if (!r) r = tailOne(s);
    if (!r && tab < 0 && s.indexOf("\n") >= 0) {
      // 自动换行过的文字（作者按宽度把空格换成了换行）：换行还原成空格再找
      const un = (t) => t.indexOf("\n") >= 0 ? one(t.replace(/\n/g, " ")) : null;
      const lines = (t, els, endR) => {
        let hit = false;
        const ls = t.split("\n");
        ls.forEach((l, i) => {
          if (i) els.push({ text: "\n" });
          if (!l) return;
          const x = one(l) || tailOne(l) || (endR && i === ls.length - 1 && one(l + "\u00a7r")) || pieces(l);
          if (x) { hit = true; els.push(...x); } else els.push({ text: l });
        });
        return hit;
      };
      if (s.indexOf("\u00a7r\n") < 0) r = un(s);
      if (!r) {
        // 多条拼在一起的（动作栏 "§r\n" 分隔）：逐条找，每条再试还原换行、逐行
        const blocks = s.split("\u00a7r\n");
        const els = []; let hit = false;
        blocks.forEach((b, i) => {
          if (i) els.push({ text: "\u00a7r\n" });
          if (!b) return;
          // 句尾的 §r 被当成了分隔符的一部分：补回来再找一次
          const x = blocks.length > 1 ? (one(b) || (i < blocks.length - 1 && one(b + "§r")) || un(b)) : null;
          if (x) { hit = true; els.push(...x); return; }
          if (lines(b, els, i < blocks.length - 1)) hit = true;
        });
        if (hit) r = els;
      }
    }
    if (!r && tab < 0 && s.indexOf("\n") < 0) r = pieces(s);
    r = r ? { rawtext: r } : null;
    // 满了只丢最早的一批，不整个清空（每帧都变的字符串不会把常用文本挤掉）
    if (cache.size >= 2000) { let n = 0; for (const x of cache.keys()) { cache.delete(x); if (++n >= 500) break; } }
    cache.set(s, r);
    return r;
  };
  const M = (v) => (typeof v === "string" ? lookup(v) || v : v);
  const MA = (a) => (Array.isArray(a) ? a.map(M) : a);
  const J = (v) => JSON.stringify(String(v)).slice(1, -1);
  const TJ = (v) => JSON.stringify(T(v));
  const C = (cmd) => {
    if (typeof cmd !== "string") return cmd;
    const t = /^([\s\S]*?(?:^|[\s\/]))title(\s+(?:@[a-z]+(?:\[[^\]]*\])?|"[^"]*"|\S+)\s+(?:title|subtitle|actionbar)\s+)([\s\S]+)$/.exec(cmd);
    if (t && (t[1] === "" || /(?:^\/?|\srun\s)$/.test(t[1]))) {
      const r = lookup(t[3].trim());
      return r ? t[1] + "titleraw" + t[2] + JSON.stringify(r) : cmd;
    }
    if (/\b(?:tellraw|titleraw)\b/.test(cmd)) {
      return cmd.replace(/"text"\s*:\s*"((?:[^"\\]|\\.)*)"/g, (all, raw) => {
        let s; try { s = JSON.parse('"' + raw + '"'); } catch (e) { return all; }
        const k = m.get(s);
        return k ? '"translate":' + JSON.stringify(k) : all;
      });
    }
    return cmd;
  };
  // 键 → 原文（第一条登记的是源语言）：读回 lore 时还原
  const srcText = new Map(), srcPat = new Map();
  const back = (e) => {
    if (e == null) return "";
    if (typeof e === "string") return e;
    if (typeof e.text === "string") return e.text;
    if (Array.isArray(e.rawtext)) { let o = ""; for (const x of e.rawtext) { const y = back(x); if (y == null) return null; o += y; } return o; }
    if (typeof e.translate !== "string") return null;
    const w = e.with && Array.isArray(e.with.rawtext) ? e.with.rawtext.map(back) : (Array.isArray(e.with) ? e.with.map(String) : []);
    if (w.some((x) => x == null)) return null;
    const sp = srcPat.get(e.translate);
    if (sp) {
      const [lits, ord] = sp;
      let o = lits[0];
      for (let i = 1; i < lits.length; i++) { const g = ord && ord.length ? ord[i - 1] : i; o += (w[g - 1] == null ? "" : w[g - 1]) + lits[i]; }
      return o;
    }
    return srcText.has(e.translate) ? srcText.get(e.translate) : null;
  };
  const GL = (it, opt) => {
    if (opt && (it == null || typeof it.getLore !== "function")) return undefined;
    if (it == null || typeof it.getLore !== "function") return it.getLore();   // 和原来一样抛错，让外面的 catch 接住
    try {
      if (typeof it.getRawLore === "function") {
        const r = it.getRawLore();
        if (Array.isArray(r) && r.length) { const out = r.map(back); if (out.every((x) => x != null)) return out; }
      }
    } catch (e) { /* 读不了就用原来的 */ }
    return it.getLore();
  };
  const reg = (exact, pats, sp, srcs) => {
    cf = null;
    for (const [k, lits] of srcs || []) if (!srcPat.has(k)) srcPat.set(k, [lits, null]);
    if (sp) for (const x of sp) if (seps.indexOf(x) < 0) seps.push(x);
    for (const [s, k] of exact) {
      if (!m.has(s)) m.set(s, k);
      if (!srcText.has(k)) srcText.set(k, s);
      if (s.indexOf("\n") >= 0 && !m.has(N(s))) m.set(N(s), k);
    }
    for (const [k, lits, ord] of pats) {
      if (!srcPat.has(k)) srcPat.set(k, [lits, ord]);
      // 两头都是占位符、中间只有一个词的句式（"%1$s %2$sSettings%3$s"）会吞掉整段正文：不参与模糊匹配
      const wd = lits.join(" ").replace(/\u00a7./g, " ").match(/\p{L}[\p{L}'’-]*/gu) || [];
      if (lits.length > 2 && !/\p{L}/u.test(lits[0]) && !/\p{L}/u.test(lits[lits.length - 1]) && wd.length <= 1 && !/[^\s\p{L}'’-]/u.test(lits.join("").replace(/\u00a7./g, ""))) continue;
      const len = lits.join("").length;
      p.push([k, new RegExp("^" + lits.map(esc).join("([\\s\\S]*?)") + "$"), len, ord, lits]);
    }
    p.sort((a, b) => b[2] - a[2]);
    cache.clear();
  };
  // 把 ID 拼成英文名的函数（"minecraft:iron_sword" → "Iron Sword"）：记下这段文字对应的翻译键
  const ids = new Map(), ents = new Map();
  const H = (id, text) => {
    if (id && typeof id === "object" && typeof id.typeId === "string") id = id.typeId;   // 传的是 ItemStack / 方块
    if (typeof id === "string" && typeof text === "string" && text) {
      const full = id.indexOf(":") >= 0 ? id : "minecraft:" + id;
      const k = ids.get(full) || ents.get(full);
      if (k && m.get(text) !== k) { m.set(text, k); cache.delete(text); }
      if (k && !srcText.has(k)) srcText.set(k, text);
    }
    return text;
  };
  const regIds = (a, b) => {
    for (const k in a || {}) ids.set(k, a[k]);
    for (const k in b || {}) ents.set(k, b[k]);
  };
  // 固定写入某种语言（名字标签等只认纯文字的位置）：按键查预先写入的译文，拼成纯文字
  const baked = new Map();
  const bake = (o) => { for (const k in o || {}) baked.set(k, o[k]); };
  const render = (els, tb) => {
    tb = tb || baked;
    let out = "";
    for (const e of els || []) {
      if (!e) continue;
      if (typeof e.text === "string") { out += e.text; continue; }
      if (Array.isArray(e.rawtext)) { const r = render(e.rawtext, tb); if (r == null) return null; out += r; continue; }
      if (typeof e.translate !== "string") return null;
      const v = tb.get(e.translate);
      if (v == null) return null;
      const w = e.with && Array.isArray(e.with.rawtext) ? e.with.rawtext : (Array.isArray(e.with) ? e.with.map((x) => ({ text: String(x) })) : []);
      const args = w.map((x) => render([x], tb));
      if (args.some((a) => a == null)) return null;
      let i = 0;
      out += v.replace(/%(\d+)\$[sd]|%[sd]|%%/g, (m0, n) => m0 === "%%" ? "%" : n ? (args[n - 1] ?? "") : (args[i++] ?? ""));
    }
    return out;
  };
  const bakeWith = (tb, s) => {
    if (typeof s !== "string" || !tb || !tb.size) return s;
    const r = lookup(s);
    let t = r ? render(r.rawtext, tb) : null;
    if (t != null) return t;
    // 最先匹配上的句式在这种语言里没有译文（同一句在别处又登记了一个键）：只在有译文的句式里再找一次
    for (const [pk, re, , ord] of p) {
      if (!tb.has(pk)) continue;
      const x = re.exec(s);
      if (!x) continue;
      let caps = x.slice(1);
      if (ord && ord.length) { const a = []; ord.forEach((g, i) => { if (a[g - 1] === undefined) a[g - 1] = caps[i]; }); for (let i = 0; i < a.length; i++) if (a[i] === undefined) a[i] = ""; caps = a; }
      t = render([{ translate: pk, with: { rawtext: caps.map((c) => { const y = bakeWith(tb, c); return { text: y }; }) } }], tb);
      if (t != null) return t;
    }
    // 整句对不上（"\u00a7fIron Sword \u00a76x64"）：按颜色码 / 换行切开，逐段换
    let hit = false;
    const out = s.split(/(\u00a7.|\n)/).map((seg) => {
      if (!seg || /^(\u00a7.|\n)$/.test(seg)) return seg;
      const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(seg);
      const x = m[2] ? lookup(m[2]) : null;
      const y = x ? render(x.rawtext, tb) : null;
      if (y == null) return seg;
      hit = true;
      return m[1] + y + m[3];
    }).join("");
    return hit ? out : s;
  };
  const B = (s) => bakeWith(baked, s);
  // 按玩家语言写入（包作者自己的 localizeText(player, …) 只认几种语言、只能返回纯文字的地方）：
  // 每种语言一张 键→译文 表，按 player.clientSystemInfo.locale 选表
  const bakedL = new Map(), locCache = new Map();
  const bakeL = (o) => {
    for (const l in o || {}) {
      let t = bakedL.get(l);
      if (!t) bakedL.set(l, (t = new Map()));
      for (const k in o[l]) t.set(k, o[l][k]);
    }
    locCache.clear();
  };
  const tableFor = (loc) => {
    if (locCache.has(loc)) return locCache.get(loc);
    const L = loc.toLowerCase().replace("-", "_");
    let t = null;
    for (const [l, tb] of bakedL) if (l.toLowerCase() === L) t = tb;
    if (!t) { const pre = L.split("_")[0]; const c = [...bakedL].filter(([l]) => l.toLowerCase().split("_")[0] === pre); if (c.length) t = c[0][1]; }
    locCache.set(loc, t);
    return t;
  };
  const BL = (pl, s) => {
    if (typeof s !== "string" || !bakedL.size) return s;
    let loc = "";
    try { loc = String((pl && pl.clientSystemInfo && pl.clientSystemInfo.locale) || ""); } catch (e) { return s; }
    const tb = loc ? tableFor(loc) : null;
    return tb ? bakeWith(tb, s) : s;
  };
  const BA = (a) => (Array.isArray(a) ? a.map(B) : a);
  return (g[K] = { T, M, MA, J, TJ, C, reg, H, regIds, keep, bake, B, BA, GL, bakeL, BL });
})();
__i18n.reg([["Teleported to §evol_arcade:void_test§a. If you're standing on a platform in the void with no Beta APIs experiment enabled, the Custom Dimension API is stable.","script.main.sendmessage"],["No arcade cabinet within 24 blocks.","script.main.sendmessage_2"],["Teleport to the test void dimension (confirms the Custom Dimension API is stable).","script.main.str"],["Run this as a player.","script.main.str_1"],["Clear the Pocket Arcade venue and place it again from its structures.","script.main.str_2"],["TEST: make the nearest arcade cabinet dispense N tickets (default 10).","script.main.str_3"],["Someone","script.main.str_4"],["Toggle the Dino collision debug HUD (lane / hearts / score / object windows).","script.main.str_5"],["Dino collision debug §aON","script.main.str_6"],["Dino collision debug §cOFF","script.main.str_7"],["§cOFF","script.main.str_8"],["§eDino High Scores","script.main.str_9"],["§dBeat Rush High Scores","script.main.str_10"],["Max score!","script.main.str_11"],["Time!","script.main.str_12"],["§eBonk-a-Mole High Scores","script.main.str_13"],["OFF","script.main.word"],["§eBowling High Scores","script.main.str_14"],["§bAir Hockey Wins","script.main.str_15"],["§eBall Drop High Scores","script.main.str_16"],["Panda","script.main.str_17"],["Alien Kitty","script.main.str_18"],["Allay","script.main.str_19"],["Axolotl","script.main.str_20"],["Capybara","script.main.str_21"],["Dolphin","script.main.str_22"],["Mushroom","script.main.str_23"],["Pink Kitty","script.main.str_24"],["Sulfur Block","script.main.str_25"],["Neon Block Kit","script.main.str_26"],["§c[claw test] cabinet is gone — aborting.","script.main.str_27"],["§c[kit test] run this as a player.","script.main.str_28"],["§e[kit test] your bag was emptied, the next kit starts a fresh shuffle.","script.main.str_29"],["§c[kit test] count must be 1-32.","script.main.str_30"],["§cempty (the bundle refused every stack)","script.main.str_31"],["§7[claw test] nothing running.","script.main.str_32"],["§c[claw test] already running — `/scriptevent vol_arcade:clawtest stop` first.","script.main.str_33"],["§c[claw test] no claw machine loaded.","script.main.str_34"],["§c[claw test] that machine is mid-game — try again when it's idle.","script.main.str_35"],["§c[claw test] pose slot must be 0 or higher.","script.main.str_36"],["§dClaw Machine — Plushies Won","script.main.str_37"],["§dMemory — Longest Sequence","script.main.str_38"],["Billy The Jogger","script.main.str_39"],["Bonk-a-Mole","script.main.str_40"],["Beat Rush","script.main.str_41"],["Strike Zone","script.main.str_42"],["Air Hockey","script.main.str_43"],["Ball Drop","script.main.str_44"],["Claw Machine","script.main.str_45"],["Memory","script.main.str_46"],["Pocket Arcade Portal","script.main.str_47"]], [["script.main.fmt",["§a[anchor] "," entities put back under grief protection in ","."]],["script.main.fmt_1",["§e[anchor] "," entities exempted from grief protection in ",". Safe to export."]],["script.main.fmt_2",["§a[arcade] venue rebuilt at v"," from "," structures."]],["script.main.fmt_3",["§eDispensing §l","§r§e tickets from the nearest cabinet."]],["script.main.fmt_4",["   §7+§e","§7 tickets"]],["script.main.fmt_4",["   §7+§e","§7 tickets"]],["script.main.fmt_5",["§d[claw test] §f"," §8(kind ",") §7pose §f"," §7scale §f"," §7carry §f"," §7dy §f"," §7hang §f"," §8[","/","]"]],["script.main.fmt_6",["§a[claw test] finished — ","/"," case(s) run, field restocked to ","."]],["script.main.fmt_7",["§d[kit test] §f","/"," §7",""]],["script.main.fmt_8",["§8[kit test] "," of "," blocks left in your bag before it reshuffles."]],["script.main.fmt_9",["§c[claw test] unknown plushie \"","\"."]],["script.main.fmt_10",["§c[claw test] "," uses poses ","."]],["script.main.fmt_11",["§d[claw test] §f"," case(s) §7(~"," min) — stock cleared, forced wins."]]]);
// ---- end i18n runtime ----

import { system as system7, world as world5, Player as Player4 } from "@minecraft/server";
import {
  world as world4,
  system as system6,
  Player as Player3,
  GameMode,
  EquipmentSlot,
  ItemStack,
  ItemTypes,
  BlockTypes,
  BlockPermutation as BlockPermutation2
} from "@minecraft/server";
import { ActionFormData as ArcadeActionForm } from "@minecraft/server-ui";

// scripts/core/utils.ts
import { system as system2, world as world2 } from "@minecraft/server";
import { ActiveMap } from "../runtime/ActiveMap.js";
import { forPlayersOnLoad } from "../runtime/online.js";
var _overworld;
function overworld() {
  return _overworld ??= world2.getDimension("overworld");
}
var MACHINE_DIM_IDS = ["overworld", "vol_arcade:arcade"];
var _machineDims;
function machineDims() {
  if (!_machineDims) {
    const dims = [];
    for (const id of MACHINE_DIM_IDS) {
      const d = safe(() => world2.getDimension(id));
      if (d) dims.push(d);
    }
    _machineDims = dims;
  }
  return _machineDims;
}
function isMachineDim(dimId) {
  if (dimId === void 0) return false;
  return machineDims().some((d) => safe(() => d.id) === dimId);
}
function findEntities(query) {
  const out = [];
  for (const d of machineDims()) {
    const found = safe(() => d.getEntities(query));
    if (found) out.push(...found);
  }
  return out;
}
function safe(fn) {
  try {
    return fn();
  } catch {
    return void 0;
  }
}

// Persist only the controls an arcade session actually changed. A late
// cabinet cleanup must not reset another add-on's camera or unseat players.
const ARCADE_CONTROLS = "vol_arcade:controls_v1";
function controlState(player) {
  const raw = safe(() => player.getDynamicProperty(ARCADE_CONTROLS));
  if (!raw) return {};
  const parsed = safe(() => JSON.parse(raw));
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
}
function saveControls(player, state) {
  return safe(() => {
    player.setDynamicProperty(ARCADE_CONTROLS, Object.keys(state).length ? JSON.stringify(state) : void 0);
    return true;
  });
}
function wasEnabled(player, category) {
  return safe(() => player.inputPermissions.isPermissionCategoryEnabled(category)) !== false;
}
function changePermission(player, category, value) {
  safe(() => player.inputPermissions.setPermissionCategory(category, value));
}
function arcadeSeat(player, owner, locked) {
  const state = controlState(player);
  const { LateralMovement, Jump } = InputPermissionCategory;
  if (locked) {
    if (state.seat?.owner === owner) return;
    const saved = state.seat || { move:wasEnabled(player,LateralMovement), jump:wasEnabled(player,Jump) };
    state.seat = { ...saved, owner };
    if (!saveControls(player, state)) return;
    changePermission(player, LateralMovement, false);
    changePermission(player, Jump, false);
  } else if (state.seat?.owner === owner) {
    changePermission(player, LateralMovement, state.seat.move);
    changePermission(player, Jump, state.seat.jump);
    delete state.seat;
    saveControls(player, state);
  }
}
function finishDanceAudio(player) {
  const state = controlState(player);
  if (!state.music) return;
  safe(() => player.stopMusic());
  delete state.music;
  saveControls(player,state);
}
function finishDanceView(player) {
  const state = controlState(player);
  if (!state.view) return;
  safe(() => player.camera.clear());
  delete state.view;
  saveControls(player,state);
}
function recoverArcadeControls(player) {
  const state = controlState(player);
  if (!state.seat && !state.music && !state.view) return;
  if (state.seat) {
    const {owner} = state.seat;
    const games = owner === "memory" ? sessions8 : owner === "claw" ? sessions7 : sessions4;
    let seated = false;
    for (const s of games.values()) if (s.playerId === player.id) { seated = true; break; }
    if (!seated) {
      arcadeSeat(player, owner, false);
      if (owner === "claw") safe(() => player.camera.setFov());
    }
  }
  if (sessionOf(player.id)) return;
  if (state.view && !pendingCamClear.has(player.id)) {
    setLook(player, state.view.enabled);
    safe(() => player.camera.setFov());
    finishDanceView(player);
  }
  if (state.music) finishDanceAudio(player);
}
function setProp(entity, name, value) {
  safe(() => entity.setProperty(name, value));
}
function removeEntitiesOfTypes(types) {
  for (const type of types) {
    if (type === "minecraft:player") continue;
    for (const e of overworld().getEntities({type})) safe(() => e.remove());
  }
}
function posKey(x, y, z) {
  return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
}

// scripts/core/neon_rod.ts
import { system as system4 } from "@minecraft/server";
var P_OPEN2 = "vol_arcade:open";
function onRodInteract(e) {
  const block = e.block;
  const open = safe(() => block.permutation.getState(P_OPEN2)) === true;
  safe(() => block.setPermutation(block.permutation.withState(P_OPEN2, !open)));
  safe(() => e.player?.playSound("block.click", { location: block.center(), pitch: open ? 0.9 : 1.1 }));
}
system4.beforeEvents.startup.subscribe((event) => {
  event.blockComponentRegistry.registerCustomComponent("vol_arcade:neon_rod", {
    onPlayerInteract: onRodInteract
  });
});

// scripts/core/text.ts
function tr(key, ...args) {
  return args.length ? { translate: key, with: args.map((a) => `${a}`) } : { translate: key };
}
function trWith(key, ...args) {
  return {
    translate: key,
    with: { rawtext: args.map((a) => typeof a === "object" ? a : { text: `${a}` }) }
  };
}
function raw(...parts) {
  return { rawtext: parts.map((p) => typeof p === "string" ? { text: p } : p) };
}

// scripts/core/clock.ts
import { system as system5 } from "@minecraft/server";
function currentTick() {
  return system5.currentTick;
}

// scripts/core/layout.ts
function cardinalToYaw(c) {
  switch (c) {
    case "south":
      return 0;
    case "west":
      return 90;
    case "north":
      return 180;
    default:
      return -90;
  }
}
function yawToCardinal(yaw) {
  const y = (Math.round(yaw / 90) * 90 % 360 + 360) % 360;
  switch (y) {
    case 0:
      return "south";
    case 90:
      return "west";
    case 180:
      return "north";
    default:
      return "east";
  }
}
function normYaw(yaw) {
  return (yaw % 360 + 360) % 360;
}
var RING = ["south", "west", "north", "east"];
function stepCardinal(c, steps) {
  const i = RING.indexOf(c);
  const n = ((i + steps) % 4 + 4) % 4;
  return RING[n];
}
function blockFacing(block) {
  const s = safe(() => block.permutation.getState("minecraft:cardinal_direction"));
  return s ?? "south";
}
function forwardVec(facing) {
  const rad = cardinalToYaw(facing) * Math.PI / 180;
  return { x: -Math.round(Math.sin(rad)), y: 0, z: Math.round(Math.cos(rad)) };
}
function rightVec(facing) {
  const rad = cardinalToYaw(facing) * Math.PI / 180;
  return { x: Math.round(Math.cos(rad)), y: 0, z: Math.round(Math.sin(rad)) };
}
function rotateLocal(facing, o) {
  const f = forwardVec(facing);
  const r = rightVec(facing);
  return {
    x: o.x * r.x + o.z * f.x,
    y: o.y,
    z: o.x * r.z + o.z * f.z
  };
}
function worldCell(coreLoc, facing, o) {
  const d = rotateLocal(facing, o);
  return {
    x: Math.floor(coreLoc.x) + d.x,
    y: Math.floor(coreLoc.y) + d.y,
    z: Math.floor(coreLoc.z) + d.z
  };
}
function areaCells(coreLoc, facing, origin, size) {
  const out = [];
  for (let dx = 0; dx < size.w; dx++) {
    for (let dy = 0; dy < size.h; dy++) {
      for (let dz = 0; dz < size.d; dz++) {
        out.push(worldCell(coreLoc, facing, { x: origin.x + dx, y: origin.y + dy, z: origin.z + dz }));
      }
    }
  }
  return out;
}
function cellsCenter(cells) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const c of cells) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.z < minZ) minZ = c.z;
    if (c.z > maxZ) maxZ = c.z;
  }
  return { x: (minX + maxX + 1) / 2, y: minY, z: (minZ + maxZ + 1) / 2 };
}
function cabinetYaw(facing, bakedFrontYaw) {
  return normYaw(cardinalToYaw(facing) + bakedFrontYaw);
}

// 排行榜已移除。保留各机台的结算接口，不再为它们遍历玩家或订阅出生事件。
function getHighscore() { return 0; }
function addToLeaderboard() { return 0; }
function commitHighscore() { return false; }

// scripts/core/build.ts
var CORE = "vol_arcade:cabinet_core";
var SCREEN = "vol_arcade:cabinet_screen";
var PAD = "vol_arcade:dance_pad_blank";
var RACK = "vol_arcade:cabinet_tube";
var PINDECK = "vol_arcade:bowling_pindeck";
var GHOST = "vol_arcade:core_ghost";
var AREA_GHOST = "vol_arcade:core_area_ghost";
var P_GHOST_STATE = "vol_arcade:ghost_state";
var P_GHOST_GEO = "vol_arcade:ghost_geo";
var P_AREA_W = "vol_arcade:area_w";
var P_AREA_H = "vol_arcade:area_h";
var P_AREA_D = "vol_arcade:area_d";
var P_GHOST_MODE = "vol_arcade:ghost_mode";
var D_GHOST_OWNER = "vol_arcade:ghost_owner";
function ghostGeoIndex(block) {
  if (block === SCREEN) return 1;
  if (block === PAD) return 2;
  if (block === RACK) return 3;
  if (block === PINDECK) return 4;
  if (block === "minecraft:iron_block") return 5;
  if (block === "minecraft:copper_block") return 6;
  if (block === "minecraft:glass") return 7;
  return 0;
}
function nameText(id) {
  const full = id.includes(":") ? id : `minecraft:${id}`;
  const block = () => safe(() => BlockTypes.get(full)?.localizationKey);
  const item = () => safe(() => ItemTypes.get(full)?.localizationKey);
  const key = full.startsWith("vol_arcade:") ? block() ?? item() : item() ?? block();
  return key ? { translate: key } : { text: full };
}
var SCREEN_GHOST_BAKED = 0;
var PROP_PREFIX2 = "vol_arcade:core_";
var POLL_TICK = 10;
var AIR = "minecraft:air";
var SMOKE = "vol_arcade:build_smoke";
var M_CART = "vol_arcade:m_cart";
var M_EGG = "vol_arcade:m_egg";
var M_CELLS = "vol_arcade:m_cells";
var M_REGION = "vol_arcade:m_region";
var recipes = /* @__PURE__ */ new Map();
function buildRequirements(cartridge) {
  const recipe = recipes.get(cartridge);
  if (!recipe) return [];
  const counts = new NameCounts();
  for (const c of recipe.cells ?? []) counts.add(c.block, nameText(c.block), 1);
  for (const a of recipe.areas ?? []) {
    if (a.optional) continue;
    counts.add(a.acceptKey ?? a.block, areaWants(a), Math.max(1, a.w) * Math.max(1, a.h) * Math.max(1, a.d));
  }
  return counts.entries().map(({ name, n }) => ({ label: name, count: n }));
}
var NameCounts = class {
  constructor() {
    this.m = /* @__PURE__ */ new Map();
  }
  add(id, name, n) {
    if (n <= 0) return;
    const e = this.m.get(id);
    if (e) e.n += n;
    else this.m.set(id, { name, n });
  }
  entries() {
    return [...this.m.values()];
  }
};
function reprovisionCabinet(cabinet) {
  const typeId = safe(() => cabinet.typeId);
  const loc = safe(() => cabinet.location);
  if (!typeId || !loc) return false;
  let recipe;
  for (const r of recipes.values()) if (r.cabinet === typeId) recipe = r;
  if (!recipe?.onBuilt) return false;
  const stored = safe(() => cabinet.getDynamicProperty("vol_arcade:m_facing"));
  const facing = typeof stored === "string" ? stored : yawToCardinal(normYaw((safe(() => cabinet.getRotation().y) ?? 0) - (recipe.bakedFrontYaw ?? 0)));
  const off = rotateLocal(facing, recipe.cabinetOffset);
  const coreLoc = {
    x: Math.floor(loc.x) - Math.round(off.x),
    y: Math.floor(loc.y) - Math.round(off.y),
    z: Math.floor(loc.z) - Math.round(off.z)
  };
  safe(() => recipe.onBuilt?.({ cabinet, coreLoc, facing }));
  return true;
}
function registerRecipe(recipe) {
  recipes.set(recipe.cartridge, recipe);
  if (!recipe.adminOnlyDestroy && !String(recipe.cartridge).endsWith("_admin")) {
    recipes.set(`${recipe.cartridge}_admin`, { ...recipe, cartridge: `${recipe.cartridge}_admin`, adminOnlyDestroy: true });
  }
  cabinetTypes = void 0;
}
var cabinetTypes;
function machineCabinetTypes() {
  return cabinetTypes ??= new Set([...recipes.values()].map((r) => r.cabinet));
}
var PLACERS = {
  "vol_arcade:dino_placer": { cabinet: "vol_arcade:dino_main", cart: "vol_arcade:cartridge_dino" },
  "vol_arcade:dance_placer": { cabinet: "vol_arcade:dance_main", cart: "vol_arcade:cartridge_dance" },
  "vol_arcade:bonk_placer": { cabinet: "vol_arcade:bonk_main", cart: "vol_arcade:cartridge_bonk" }
};
function nearestPlayer(dim, loc, maxDist) {
  // Game cabinets can be placed in two dimensions with overlapping coordinates.
  return safe(() => dim.getPlayers({ location: loc, maxDistance: maxDist, closest: 1 })[0]);
}
function puff(cell, dim = overworld()) {
  const c = { x: Math.floor(cell.x) + 0.5, y: Math.floor(cell.y) + 0.5, z: Math.floor(cell.z) + 0.5 };
  for (let i = 0; i < 4; i++) safe(() => dim.spawnParticle(SMOKE, c));
}
function buildSound(cell, id) {
  safe(() => overworld().playSound(id, { x: cell.x + 0.5, y: cell.y + 0.5, z: cell.z + 0.5 }));
}
function finalizePlacer(placer, info) {
  const loc = safe(() => ({ x: placer.location.x, y: placer.location.y, z: placer.location.z }));
  if (!loc) return;
  const player = nearestPlayer(safe(() => placer.dimension), loc, 8);
  if (!isMachineDim(safe(() => placer.dimension.id))) {
    safe(() => placer.remove());
    safe(() => player?.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.build.wrong_dim"))));
    return;
  }
  const facing = yawToCardinal(player ? player.getRotation().y : safe(() => placer.getRotation().y) ?? 0);
  const yaw = cabinetYaw(facing, recipes.get(info.cart)?.bakedFrontYaw ?? 0);
  safe(() => placer.remove());
  const pos = { x: Math.floor(loc.x) + 0.5, y: Math.floor(loc.y), z: Math.floor(loc.z) + 0.5 };
  const cabinet = safe(() => overworld().spawnEntity(info.cabinet, pos, { initialRotation: yaw }));
  if (cabinet) registerBuiltMachine(cabinet, info.cart, [], true);
}
var sessions = /* @__PURE__ */ new Map();

const PLAY_COST = 888;
const MONEY_OBJECTIVE = "money";
const TICKET_SCORE_OBJECTIVE = "arcade_tickets";
const TICKET_DEPOSIT_HOLD_TICKS = 12;

function getMoneyObjective() {
  let obj = safe(() => world4.scoreboard.getObjective(MONEY_OBJECTIVE));
  if (!obj) {
    obj = safe(() => world4.scoreboard.addObjective(MONEY_OBJECTIVE, "§6金币§r"));
  }
  return obj;
}

function getTicketObjective() {
  let obj = safe(() => world4.scoreboard.getObjective(TICKET_SCORE_OBJECTIVE));
  if (!obj) {
    obj = safe(() => world4.scoreboard.addObjective(TICKET_SCORE_OBJECTIVE, "§d游戏券§r"));
  }
  return obj;
}

function getPlayerTicketBalance(player) {
  const obj = getTicketObjective();
  if (!obj) return 0;
  try {
    const val = obj.getScore(player);
    if (typeof val === "number") return Math.max(0, val);
    obj.setScore(player, 0);
    return 0;
  } catch {
    try {
      obj.setScore(player, 0);
    } catch {}
    return 0;
  }
}

function renderHoldBar(progress) {
  const slots = 8;
  const filled = Math.min(slots, Math.max(0, Math.round(progress * slots)));
  return "§d" + "█".repeat(filled) + "§7" + "░".repeat(slots - filled);
}

const ticketHoldSessions = new ActiveMap(2,tickTicketHolds);

function depositTicketsFromPlayer(player, depositAllInBag) {
  const c=inv(player),obj=getTicketObjective();
  if(!c||!obj)return 0;
  const main=player.selectedSlotIndex,items=[];
  let deposited=0,prior,newTotal;
  try{
    if(c.getItem(main)?.typeId!==TICKET_ITEM)return 0;
    for(let i=depositAllInBag?0:main;i<(depositAllInBag?c.size:main+1);i++){
      const it=c.getItem(i);
      if(it?.typeId!==TICKET_ITEM)continue;
      items.push([i,it]);
      deposited+=it.amount;
    }
    if(!deposited)return 0;
    prior=obj.getScore(player)??0;
    newTotal=prior+deposited;
    if(!Number.isSafeInteger(newTotal)||newTotal>2147483647)throw Error("ticket balance limit");
    for(const [i] of items)c.setItem(i,undefined);
    obj.setScore(player,newTotal);
    if(obj.getScore(player)!==newTotal)throw Error("ticket receipt");
  }catch{
    for(const [i,it] of items)safe(()=>c.setItem(i,it));
    if(prior!==undefined)safe(()=>obj.setScore(player,prior));
    safe(()=>player.onScreenDisplay.setActionBar("§e存券失败，请稍后再试。"));
    return 0;
  }
  safe(() => player.playSound("random.pop", {pitch:1.4,volume:.8}));
  safe(() => player.onScreenDisplay?.setActionBar?.(`§d游戏券 +${deposited}  §f余额 ${newTotal}`));
  if(player.hasTag("hope_orientation"))safe(()=>player.runCommand("scriptevent hope:lesson deposit"));
  return deposited;
}

function initTicketDeposit() {
  getTicketObjective();
  world4.afterEvents?.itemStartUse?.subscribe((ev) => {
    const player = ev?.source;
    const item = ev?.itemStack;
    if (!player?.isValid || player.typeId !== "minecraft:player" || item?.typeId !== TICKET_ITEM) return;
    ticketHoldSessions.set(player.id, {
      player,
      startTick: system6.currentTick,
      sneakAll: Boolean(safe(() => player.isSneaking)),
    });
    safe(() => player.onScreenDisplay?.setActionBar?.(`§d[游戏券] 长按继续存入账号... [${renderHoldBar(0.1)}§d]`));
  });

  const cancelHold = (ev) => {
    const id = ev?.source?.id;
    if (id) ticketHoldSessions.delete(id);
  };
  world4.afterEvents?.itemStopUse?.subscribe(cancelHold);
  world4.afterEvents?.itemReleaseUse?.subscribe(cancelHold);
  world4.afterEvents?.playerLeave?.subscribe((ev) => {
    if (ev?.playerId) ticketHoldSessions.delete(ev.playerId);
  });

}

function tickTicketHolds() {
    const now = system6.currentTick;
    for (const [playerId, sess] of [...ticketHoldSessions.entries()]) {
      const player = sess.player;
      if (!safe(() => player?.isValid)) {
        ticketHoldSessions.delete(playerId);
        continue;
      }
      const held = safe(() => {
        const c = inv(player);
        const slot = player.selectedSlotIndex ?? 0;
        return c?.getItem(slot);
      });
      if (held?.typeId !== TICKET_ITEM) {
        ticketHoldSessions.delete(playerId);
        continue;
      }
      if (safe(() => player.isSneaking)) sess.sneakAll = true;
      const elapsed = now - sess.startTick;
      if (elapsed >= TICKET_DEPOSIT_HOLD_TICKS) {
        ticketHoldSessions.delete(playerId);
        depositTicketsFromPlayer(player, sess.sneakAll);
      } else {
        const pct = Math.min(0.95, elapsed / TICKET_DEPOSIT_HOLD_TICKS);
        const modeTag = sess.sneakAll ? "全背包存入" : "存入当前组";
        safe(() => player.onScreenDisplay?.setActionBar?.(`§d[游戏券·${modeTag}] [${renderHoldBar(pct)}§d]`));
      }
    }
}

function getPlayerMoney(player) {
  const obj = getMoneyObjective();
  if (!obj) return 0;
  try {
    const val = obj.getScore(player);
    if (typeof val === "number") return val;
    obj.setScore(player, 1000);
    return 1000;
  } catch {
    return 0;
  }
}

function trySpendMoney(player, amount, gameName) {
  const obj = getMoneyObjective();
  if (!obj) return false;
  const bal = getPlayerMoney(player);
  if (bal < amount) {
    safe(() => player.sendMessage(`§c[街机厅] 金币不足！游玩【${gameName}】每次需要 §e${amount} §c金币（当前余额: §e${bal} §c金币）。`));
    safe(() => player.playSound("vol_arcade.busy"));
    return false;
  }
  try {
    obj.setScore(player, bal - amount);
    safe(() => player.onScreenDisplay.setActionBar(`§6-${amount} 金币`));
    safe(() => player.runCommand("scriptevent daily:arcade_play"));
    return true;
  } catch {
    return false;
  }
}

function trySpendTickets(player, amount, gameName) {
  const obj = getTicketObjective();
  if (!obj) return false;
  const bal = getPlayerTicketBalance(player);
  if (bal < amount) {
    const bagCount = getBalance(player);
    const bagTip = bagCount > 0 ? `；背包内有 §e${bagCount} §c张实体券，手持长按右键可存入账户` : "";
    safe(() => player.sendMessage(`§c[街机厅] 账户游戏券不足！游玩【${gameName}】每次需要 §e${amount} §c张游戏券（当前账户: §d${bal} §c张${bagTip}）。`));
    safe(() => player.playSound("vol_arcade.busy"));
    return false;
  }
  try {
    obj.setScore(player, bal - amount);
    safe(() => player.onScreenDisplay.setActionBar(`§d-${amount} 游戏券`));
    safe(() => player.runCommand("scriptevent daily:arcade_play"));
    return true;
  } catch {
    return false;
  }
}

function getBoolPref(player, prop, def) {
  const v = safe(() => player.getDynamicProperty(prop));
  return typeof v === "boolean" ? v : def;
}
function getNumPref(player, prop, def) {
  const v = safe(() => player.getDynamicProperty(prop));
  return typeof v === "number" ? v : def;
}

function machineTitle(recipe) {
  return recipe ? recipe.name : "街机";
}

var M_ADMIN_ONLY = "vol_arcade:m_admin_only";
function isAdminPlayer(player) {
  if (!player) return false;
  try {
    if (typeof player.hasTag === "function" && player.hasTag("admin")) return true;
    if (Number(player.commandPermissionLevel ?? 0) >= 2) return true;
    if (Number(player.playerPermissionLevel ?? 0) >= 2) return true;
  } catch {}
  return false;
}
function isCabinetAdminOnly(cabinet) {
  if (safe(() => cabinet.getDynamicProperty(M_ADMIN_ONLY)) === true) return true;
  const cart = safe(() => cabinet.getDynamicProperty(M_CART));
  return typeof cart === "string" && (cart.endsWith("_admin") || recipes.get(cart)?.adminOnlyDestroy === true);
}
function resolveCabinetCart(cabinet) {
  const cart = safe(() => cabinet.getDynamicProperty(M_CART));
  if (typeof cart === "string" && cart) return cart;
  const typeId = safe(() => cabinet.typeId);
  if (typeof typeId !== "string") return void 0;
  for (const [id, r] of recipes) {
    if (r.cabinet === typeId && !r.adminOnlyDestroy) return id;
  }
  return void 0;
}

function openModifyForm(cabinet, player, cart) {
  const recipe = recipes.get(cart);
  const adminOnly = isCabinetAdminOnly(cabinet);
  const canDestroy = player.getGameMode() !== GameMode.Adventure && (!adminOnly || isAdminPlayer(player));
  const form = new ArcadeActionForm().title(machineTitle(recipe));
  const descText = recipe?.desc ? __i18n.M(tr(recipe.desc)) : "";
  if (adminOnly) {
    form.body(descText ? `${descText}\n\n§e[管理员街机] §7仅限管理员可拆除。` : "§e[管理员街机] §7仅限管理员可拆除。");
  } else if (descText) {
    form.body(descText);
  }
  const actions = [];
  const toggles = recipe?.toggles ?? [];
  if (toggles.length > 0) {
    const t = toggles[0];
    const cur = getBoolPref(player, t.prop, t.default);
    form.button(`俯视角镜头: ${cur ? "§a开启" : "§c关闭"}`);
    actions.push(() => {
      safe(() => player.setDynamicProperty(t.prop, !cur));
      system6.run(() => openModifyForm(cabinet, player, cart));
    });
  }
  if (canDestroy) {
    form.button(__i18n.M(tr("vol_arcade.build.destroy")));
    actions.push(() => destroyMachine(cabinet, player));
  }
  if (actions.length === 0) return;
  safe(() => form.show(player).then((res) => {
    if (res.canceled || res.selection === undefined) return;
    const act = actions[res.selection];
    if (act) system6.run(() => act());
  }).catch(() => {}));
}

const TIP_MODIFY = "vol_arcade:tip_modify_shown";
function showFirstPlayTip(player) {
  if (safe(() => player.getDynamicProperty(TIP_MODIFY)) === true) return;
  safe(() => player.setDynamicProperty(TIP_MODIFY, true));
  safe(() => player.sendMessage("§b[街机提示] §7潜行+右键点击任意街机可切换设置或拆除收回卡带！"));
}

function handleSneakModify(cabinet, player) {
  const cart = safe(() => cabinet.getDynamicProperty(M_CART));
  if (typeof cart !== "string") return false;
  openModifyForm(cabinet, player, cart);
  return true;
}

function offsetFacing(base, off) {
  return off ? stepCardinal(base, Math.round(off / 90)) : base;
}

function placeCellInDim(dim, loc, blockId, facing) {
  try {
    let perm = BlockPermutation2.resolve(blockId);
    if (facing && perm.getState("minecraft:cardinal_direction") !== undefined) {
      perm = perm.withState("minecraft:cardinal_direction", facing);
    }
    dim.getBlock(loc)?.setPermutation(perm);
    return true;
  } catch {
    return false;
  }
}

function isReplaceableBlock(b) {
  if (!b) return false;
  if (b.isAir) return true;
  return ["minecraft:short_grass", "minecraft:tall_grass", "minecraft:snow_layer", "minecraft:fern", "minecraft:deadbush"].includes(b.typeId);
}

function placeCartridgeDirect(player, block, cartId) {
  const recipe = recipes.get(cartId);
  if (!recipe) return;
  const dim = block.dimension;
  const coreLoc = { x: block.location.x, y: block.location.y, z: block.location.z };
  const facing = yawToCardinal(player.getRotation().y);

  safe(() => dim.setBlockType(coreLoc, AIR));

  const fills = recipe.fill ?? [];
  for (const f of fills) {
    const w = worldCell(coreLoc, facing, f);
    if (w.x === coreLoc.x && w.y === coreLoc.y && w.z === coreLoc.z) continue;
    const targetBlk = safe(() => dim.getBlock(w));
    if (!isReplaceableBlock(targetBlk)) {
      safe(() => player.sendMessage("§c[街机厅] 此处空间不足或被方块阻挡，无法生成完整街机！"));
      safe(() => player.playSound("vol_arcade.busy"));
      if (player.getGameMode() !== GameMode.Creative) {
        const cont = player.getComponent("minecraft:inventory")?.container;
        const leftover = cont?.addItem(new ItemStack(cartId, 1));
        if (leftover) safe(() => dim.spawnItem(leftover, { x: coreLoc.x + 0.5, y: coreLoc.y + 0.5, z: coreLoc.z + 0.5 }));
      }
      return;
    }
  }

  const base = worldCell(coreLoc, facing, recipe.cabinetOffset);
  const cabPos = { x: base.x + 0.5, y: base.y, z: base.z + 0.5 };
  const cabYaw = cabinetYaw(facing, recipe.bakedFrontYaw ?? 0);
  const cabinet = safe(() => dim.spawnEntity(recipe.cabinet, cabPos, { initialRotation: cabYaw }));
  if (!cabinet) {
    safe(() => player.sendMessage("§c[街机厅] 生成街机失败，请换一个空旷位置重试。"));
    if (player.getGameMode() !== GameMode.Creative) {
      const cont = player.getComponent("minecraft:inventory")?.container;
      cont?.addItem(new ItemStack(cartId, 1));
    }
    return;
  }

  const anchors2 = [];
  for (const f of fills) {
    const w = worldCell(coreLoc, facing, f);
    placeCellInDim(dim, w, f.block, offsetFacing(facing, f.facingOffset));
    safe(() => {
      const c = { x: w.x + 0.5, y: w.y + 0.5, z: w.z + 0.5 };
      dim.spawnParticle(SMOKE, c);
    });
    anchors2.push({ x: w.x, y: w.y, z: w.z, block: f.block });
  }

  registerBuiltMachine(cabinet, cartId, anchors2, false);
  safe(() => dim.playSound("vol_arcade.build.complete", cabPos));
  if (recipe.onBuilt) safe(() => recipe.onBuilt({ cabinet, coreLoc, facing }));
}

function recoverMachines() {
  anchorToCabinet.clear();
  const cabTypes = new Set([...recipes.values()].map((r) => r.cabinet));
  for (const e of anchorEntities.values()) {
    if (!safe(() => e.isValid)) continue;
    if (!cabTypes.has(e.typeId)) continue;
    for (const c of machineCells(e)) anchorToCabinet.set(posKey(c.x, c.y, c.z), e.id);
  }
}

function initBuildSystem() {
  recoverMachines();
  system6.runTimeout(recoverMachines, 60);
  world4.afterEvents.playerPlaceBlock.subscribe((e) => {
    const id = e.block?.typeId;
    if (!id || !recipes.has(id)) return;
    placeCartridgeDirect(e.player, e.block, id);
  });
  world4.beforeEvents?.playerBreakBlock?.subscribe((e) => {
    const loc = e.block.location;
    const key = posKey(loc.x, loc.y, loc.z);
    const cabId = anchorToCabinet.get(key);
    if (!cabId) return;
    const cab = world4.getEntity(cabId);
    if (cab && isCabinetAdminOnly(cab) && !isAdminPlayer(e.player)) {
      e.cancel = true;
      safe(() => e.player?.onScreenDisplay.setActionBar("§c[街机保护] 此街机仅限管理员拆除！"));
    }
  });
  world4.beforeEvents?.explosion?.subscribe((e) => {
    const impacted = safe(() => e.getImpactedBlocks()) ?? [];
    if (!impacted.length) return;
    const filtered = [];
    for (const blk of impacted) {
      const key = posKey(blk.location.x, blk.location.y, blk.location.z);
      const cabId = anchorToCabinet.get(key);
      if (cabId) {
        const cab = world4.getEntity(cabId);
        if (cab && isCabinetAdminOnly(cab)) continue;
      }
      filtered.push(blk);
    }
    if (filtered.length !== impacted.length) safe(() => e.setImpactedBlocks(filtered));
  });
  world4.afterEvents.playerBreakBlock.subscribe((e) => {
    const loc = e.block.location;
    const key = posKey(loc.x, loc.y, loc.z);
    const cabId = anchorToCabinet.get(key);
    if (!cabId) return;
    const cab = world4.getEntity(cabId);
    if (cab) destroyMachine(cab, e.player);
    else anchorToCabinet.delete(key);
  });
}

system6.beforeEvents.startup.subscribe((event) => {
  event.blockComponentRegistry.registerCustomComponent("vol_arcade:cartridge_placer", {});
});

var anchorToCabinet = /* @__PURE__ */ new Map();
function registerBuiltMachine(cabinet, cart, cells, egg) {
  safe(() => {
    cabinet.setDynamicProperty(M_CART, cart);
    cabinet.setDynamicProperty(M_EGG, egg);
    cabinet.setDynamicProperty(M_CELLS, JSON.stringify(cells));
    if (String(cart).endsWith("_admin") || recipes.get(cart)?.adminOnlyDestroy === true) {
      cabinet.setDynamicProperty(M_ADMIN_ONLY, true);
    }
  });
  for (const c of cells) anchorToCabinet.set(posKey(c.x, c.y, c.z), cabinet.id);
}
function machineCells(cabinet) {
  const raw2 = safe(() => cabinet.getDynamicProperty(M_CELLS));
  if (typeof raw2 !== "string") return [];
  return safe(() => JSON.parse(raw2)) ?? [];
}
function destroyMachine(cabinet, breaker) {
  if (safe(() => cabinet.isValid) !== true) return;
  if (breaker && isCabinetAdminOnly(cabinet) && !isAdminPlayer(breaker)) {
    safe(() => breaker.sendMessage("§c[街机保护] 此街机仅限管理员拆除！"));
    return;
  }
  const cart = resolveCabinetCart(cabinet);
  const recipe = typeof cart === "string" ? recipes.get(cart) : void 0;
  const cells = machineCells(cabinet);
  const dim = safe(() => cabinet.dimension) ?? overworld();
  const at = safe(() => cabinet.location) ?? { x: 0, y: 0, z: 0 };
  safe(() => dim.playSound("vol_arcade.build.destroy", at));
  const creative = breaker?.getGameMode() === GameMode.Creative;
  for (const c of cells) {
    anchorToCabinet.delete(posKey(c.x, c.y, c.z));
    const here = { x: c.x, y: c.y, z: c.z };
    const b = safe(() => dim.getBlock(here));
    if (b && b.typeId === c.block) {
      safe(() => dim.setBlockType(here, AIR));
      puff(here, dim);
    }
  }
  const regionRaw = safe(() => cabinet.getDynamicProperty(M_REGION));
  if (typeof regionRaw === "string") {
    const region = safe(() => JSON.parse(regionRaw)) ?? [];
    for (const c of region) {
      const here = { x: c.x, y: c.y, z: c.z };
      const b = safe(() => dim.getBlock(here));
      if (b && b.typeId === c.block) {
        safe(() => dim.setBlockType(here, AIR));
        const drop = creative ? void 0 : recipe?.regionDrops?.[c.block];
        if (drop) safe(() => dim.spawnItem(new ItemStack(drop, 1), { x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 }));
      }
    }
  }
  puff(at, dim);
  if (!creative) {
    const drop = breaker?.dimension ?? dim;
    const dropAt = { x: at.x, y: at.y + 0.5, z: at.z };
    if (typeof cart === "string") safe(() => drop.spawnItem(new ItemStack(cart, 1), dropAt));
  }
  if (recipe?.onDestroy) safe(() => recipe.onDestroy({ cabinet }));
  safe(() => cabinet.remove());
}
// scripts/core/anchor.ts
var ANCHOR = "vol_arcade:anchor";
var NO_WATCH = "vol_arcade:no_anchor";
var OWNER = "vol_arcade:owner";
var CHECK_TICKS = 60;
var EPS2 = 0.05 * 0.05;
var SMOKE2 = "vol_arcade:build_smoke";
var EXCLUDE = /* @__PURE__ */ new Set([
  "vol_arcade:bowling_roller",
  // rolls down the lane under script control
  "vol_arcade:dino_placer",
  // spawn-egg placers live under a tick — not worth anchoring
  "vol_arcade:dance_placer",
  "vol_arcade:bonk_placer",
  "vol_arcade:memory_button",
  // transient invisible input hit-detectors, spawned/removed per round
  "vol_arcade:memory_button_front",
  // ditto — the lower-hitbox front variant
  "vol_arcade:memory_starter"
  // idle-only big-hitbox start target; spawned/removed with the idle state
]);
var cache = /* @__PURE__ */ new Map();
// Only arcade machines use the inv family in this world. Track their
// native lifetimes, including chunk reloads, instead of walking dimensions.
const anchorEntities = new ActiveMap(CHECK_TICKS, checkAnchors);
function rememberMachine({entity}) {
  try {
    const type = entity.typeId;
    if (!type.startsWith("vol_arcade:") || EXCLUDE.has(type) || !isMachineDim(entity.dimension.id)) return;
    anchorEntities.set(entity.id,entity);
    if (type === CABINET4) {
      if (!clawCabinets.size) lastMaintainTick = currentTick();
      clawCabinets.set(entity.id,entity);
      fieldsDirty = true;
    }
  } catch {}
}
function forgetMachine(id) {
  anchorEntities.delete(id);
  cache.delete(id);
  if(clawCabinets.delete(id)){
    fields.delete(id);
    fieldsDirty = true;
  }
}
function reanchorDimension(dim) {
  let cleared = 0;
  for (const e of safe(() => dim.getEntities({ families: ["inv"] })) ?? []) {
    if (safe(() => e.getDynamicProperty(ANCHOR)) === void 0) continue;
    safe(() => e.setDynamicProperty(ANCHOR, void 0));
    cache.delete(safe(() => e.id) ?? "");
    cleared++;
  }
  return cleared;
}
function setAnchorWatch(dim, watch) {
  let n = 0;
  for (const e of safe(() => dim.getEntities({ families: ["inv"] })) ?? []) {
    safe(() => e.setDynamicProperty(NO_WATCH, watch ? void 0 : true));
    if (watch) safe(() => e.setDynamicProperty(ANCHOR, void 0));
    cache.delete(safe(() => e.id) ?? "");
    n++;
  }
  return n;
}
function initAnchorWatch() {
  system7.afterEvents.scriptEventReceive.subscribe(
    (e) => {
      if (e.id !== "vol_arcade:unprotect") return;
      const src = e.sourceEntity;
      const dim = safe(() => src?.dimension) ?? safe(() => e.sourceBlock?.dimension);
      if (!dim) return;
      const watch = e.message.trim().toLowerCase() === "on";
      const n = setAnchorWatch(dim, watch);
      const msg = watch ? `\xA7a[anchor] ${n} entities put back under grief protection in ${dim.id}.` : `\xA7e[anchor] ${n} entities exempted from grief protection in ${dim.id}. Safe to export.`;
      if (src instanceof Player4) safe(() => src.sendMessage(__i18n.M(msg)));
      else safe(() => world5.sendMessage(__i18n.M(msg)));
    },
    { namespaces: ["vol_arcade"] }
  );
  world5.afterEvents.entitySpawn.subscribe(rememberMachine);
  world5.afterEvents.entityLoad.subscribe(rememberMachine);
  world5.afterEvents.entityRemove.subscribe(({removedEntityId:id}) => {
    if(anchorEntities.has(id)) forgetMachine(id);
  });
  for(const entity of findEntities({families:["inv"]})) rememberMachine({entity});
}
function checkAnchors() {
    const cabinets = machineCabinetTypes();
    for (const [id,e] of anchorEntities) {
      if(!safe(() => e.isValid)){forgetMachine(id);continue;}
      let info = cache.get(id);
      if (!info) {
        const typeId = safe(() => e.typeId) ?? "";
        if (EXCLUDE.has(typeId) || safe(() => e.getDynamicProperty(NO_WATCH)) === true) {
          cache.set(id, { typeId, excluded: true, ax: 0, ay: 0, az: 0 });
          continue;
        }
        const loc0 = safe(() => e.location);
        if (!loc0) continue;
        const raw2 = safe(() => e.getDynamicProperty(ANCHOR));
        if (typeof raw2 !== "string") {
          safe(() => e.setDynamicProperty(ANCHOR, `${loc0.x},${loc0.y},${loc0.z}`));
          cache.set(id, { typeId, excluded: false, ax: loc0.x, ay: loc0.y, az: loc0.z });
          continue;
        }
        const [ax, ay, az] = raw2.split(",").map(Number);
        if (Number.isNaN(ax) || Number.isNaN(ay) || Number.isNaN(az)) continue;
        info = { typeId, excluded: false, ax, ay, az };
        cache.set(id, info);
      }
      if (info.excluded) continue;
      const loc = safe(() => e.location);
      if (!loc) continue;
      const dx = loc.x - info.ax;
      const dy = loc.y - info.ay;
      const dz = loc.z - info.az;
      if (dx * dx + dy * dy + dz * dz <= EPS2) continue;
      cache.delete(id);
      if (cabinets.has(info.typeId)) {
        safe(() => destroyMachine(e));
        continue;
      }
      const ownerId = safe(() => e.getDynamicProperty(OWNER));
      const owner = typeof ownerId === "string" ? safe(() => world5.getEntity(ownerId)) : void 0;
      removeWithPuff(e);
      if (owner) safe(() => destroyMachine(owner));
    }
}
function removeWithPuff(e) {
  const loc = safe(() => e.location);
  if (loc) safe(() => e.dimension.spawnParticle(SMOKE2, { x: loc.x, y: loc.y + 0.3, z: loc.z }));
  safe(() => e.remove());
}

// scripts/core/neon_carpet.ts
import { system as system10 } from "@minecraft/server";
var LIT_STATE = "vol_arcade:lit";
function setLit(block, lit) {
  safe(() => block.setPermutation(block.permutation.withState(LIT_STATE, lit)));
}
function onStepOn(event) {
  const block = event.block;
  setLit(block, true);
  const c = { x: block.location.x + 0.5, y: block.location.y + 0.3, z: block.location.z + 0.5 };
  safe(() => block.dimension.playSound("vol_arcade.step", c));
  safe(() => block.dimension.spawnParticle("vol_arcade:step", c));
}
function onStepOff(event) {
  setLit(event.block, false);
}
system10.beforeEvents.startup.subscribe((e) => {
  e.blockComponentRegistry.registerCustomComponent("vol_arcade:neon_carpet", { onStepOn, onStepOff });
});

// scripts/core/ticket_dispenser.ts
import {
  world as world9,
  system as system12,
  ItemStack as ItemStack4,
  Player as Player9,
  CommandPermissionLevel as CommandPermissionLevel3,
  CustomCommandStatus as CustomCommandStatus3
} from "@minecraft/server";

// scripts/core/tickets.ts
import { ItemStack as ItemStack3 } from "@minecraft/server";
var TICKET_ITEM = "vol_arcade:core_ticket";
var TICKET_STACK = 64;
function inv(player) {
  return player.getComponent("minecraft:inventory")?.container;
}
function getBalance(player) {
  const c = inv(player);
  if (!c) return 0;
  let total = 0;
  for (let i = 0; i < c.size; i++) {
    const it = c.getItem(i);
    if (it?.typeId === TICKET_ITEM) total += it.amount;
  }
  return total;
}
function giveTickets(player, n) {
  if (n <= 0) return;
  const c = inv(player);
  if (!c) return;
  let remaining = n;
  while (remaining > 0) {
    const amt = Math.min(TICKET_STACK, remaining);
    const leftover = c.addItem(new ItemStack3(TICKET_ITEM, amt));
    remaining -= amt;
    if (leftover) safe(() => player.dimension.spawnItem(leftover, player.location));
  }
}
function spendHeld(player, n) {
  if (n <= 0) return 0;
  const c = inv(player);
  if (!c) return 0;
  const main = safe(() => player.selectedSlotIndex) ?? 0;
  let remaining = n;
  for (let step = 0; step < c.size && remaining > 0; step++) {
    const i = step === 0 ? main : step <= main ? step - 1 : step;
    const it = c.getItem(i);
    if (it?.typeId !== TICKET_ITEM) continue;
    if (it.amount <= remaining) {
      remaining -= it.amount;
      c.setItem(i);
    } else {
      it.amount -= remaining;
      c.setItem(i, it);
      remaining = 0;
    }
  }
  return n - remaining;
}
function scaleTickets(value, unit) {
  return value > 0 ? Math.round(value * 16 / unit) : 0;
}

// scripts/core/ticket_dispenser.ts
var DISPENSER = "vol_arcade:ticket_dispenser";
var ANIM_TICKS = 28;
var BURST_SPEED = 0.2;
var BURST_UP = 0.1;
var LINGER_TICKS = 10;
var active = [];
var ticketRun;
function locatorToWorld(cab, mx, my, mz) {
  const yaw = (safe(() => cab.getRotation().y) ?? 0) * (Math.PI / 180);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const ax = -mx / 16;
  const az = -mz / 16;
  const loc = cab.location;
  return { x: loc.x + ax * cos - az * sin, y: loc.y + my / 16, z: loc.z + ax * sin + az * cos };
}
function dispenseTickets(cab, locator, count, delayTicks = 0) {
  if (count <= 0) return;
  const run = () => {
    if (safe(() => cab.isValid) !== true) return;
    const entPos = locatorToWorld(cab, locator.x, locator.y, locator.z);
    const itemPos = locator.item ? locatorToWorld(cab, locator.item.x, locator.item.y, locator.item.z) : entPos;
    const loc = cab.location;
    let dx = itemPos.x - loc.x;
    let dz = itemPos.z - loc.z;
    const mag = Math.hypot(dx, dz);
    if (mag < 1e-3) {
      dx = 0;
      dz = 1;
    } else {
      dx /= mag;
      dz /= mag;
    }
    const yaw = Math.atan2(-dx, dz) * 180 / Math.PI + (locator.yaw ?? 0);
    const yr = yaw * Math.PI / 180;
    const dim = cab.dimension;
    const entity = safe(() => dim.spawnEntity(DISPENSER, entPos, { initialRotation: yaw }));
    if(ticketRun === undefined) ticketRun = system12.runInterval(tick,1);
    active.push({
      entity,
      dim,
      pos: itemPos,
      dir: { x: -Math.sin(yr), y: 0, z: Math.cos(yr) },
      speed: locator.speed ?? BURST_SPEED,
      up: locator.up ?? BURST_UP,
      remaining: count,
      emitAt: currentTick() + ANIM_TICKS
    });
  };
  if (delayTicks > 0) system12.runTimeout(run, delayTicks);
  else run();
}
function tick() {
  const now = currentTick();
  for (let i = active.length - 1; i >= 0; i--) {
    const a = active[i];
    if (now < a.emitAt) continue;
    if (a.remaining > 0) {
      const item = safe(() => a.dim.spawnItem(new ItemStack4(TICKET_ITEM, 1), a.pos));
      if (item) safe(() => item.applyImpulse({ x: a.dir.x * a.speed, y: a.up, z: a.dir.z * a.speed }));
      a.remaining--;
      if (a.remaining === 0) a.finishedAt = now;
    } else if (a.finishedAt !== void 0 && now >= a.finishedAt + LINGER_TICKS) {
      if (a.entity) safe(() => a.entity?.remove());
      active.splice(i, 1);
    }
  }
  if (!active.length && ticketRun !== undefined) {
    system12.clearRun(ticketRun);
    ticketRun = undefined;
  }
}
function initTicketDispenser() {
  removeEntitiesOfTypes([DISPENSER]);
  world9.afterEvents.entityLoad.subscribe((e) => {
    if (safe(() => e.entity.typeId) !== DISPENSER) return;
    if (active.some((a) => a.entity?.id === e.entity.id)) return;
    safe(() => e.entity.remove());
  });
}
var anchors = /* @__PURE__ */ new Map();
function registerTicketAnchor(cabinetType, locator) {
  anchors.set(cabinetType, locator);
}
function sqDist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}
function nearestCabinet(player, radius) {
  const here = player.location;
  let best;
  let bestD = Infinity;
  const found = safe(() => player.dimension.getEntities({ location: here, maxDistance: radius })) ?? [];
  for (const e of found) {
    if (!anchors.has(safe(() => e.typeId) ?? "")) continue;
    const d = sqDist(here, e.location);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}
// scripts/machines/dino/index.ts
import { world as world10, system as system13, Player as Player10, CommandPermissionLevel as CommandPermissionLevel4, CustomCommandStatus as CustomCommandStatus4 } from "@minecraft/server";
var GAME_ID = "dino";
var MAIN = "vol_arcade:dino_main";
var OBJECT = "vol_arcade:dino_object";
var P_STARTED = "vol_arcade:started";
var P_JUMP_PHASE = "vol_arcade:jump_phase";
var P_GAME_OVER = "vol_arcade:game_over";
var P_HEARTS = "vol_arcade:hearts";
var P_DIGIT_ONES = "vol_arcade:digit_ones";
var P_DIGIT_TENS = "vol_arcade:digit_tens";
var P_DIGIT_HUNDREDS = "vol_arcade:digit_hundreds";
var P_JUMP_LEN = "vol_arcade:jump_len";
var P_LAND_LEN = "vol_arcade:land_len";
var P_OVER_LEN = "vol_arcade:over_len";
var P_OBJ_TYPE = "vol_arcade:obj_type";
var P_OBJ_LANE = "vol_arcade:obj_lane";
var P_PICKED = "vol_arcade:picked";
var P_SCROLL_LEN = "vol_arcade:scroll_len";
var P_PICK_LEN = "vol_arcade:pick_len";
var DAMAGED_ANIM = "animation.vol_arcade.dino.main.damaged";
var TICK2 = 2;
var SPAWN_INTERVAL = 12;
var PROXIMITY = 6;
var MAX_HEARTS = 3;
var MAX_SCORE = 999;
var PICK_TICKS = 11;
var GAME_OVER_TICKS = 130;
var TICKET_LOC = { x: 0, y: 12, z: -5, item: { x: 0, y: 7, z: -10 } };
var SCORE_PER_16 = 50;
var JUMP_RISE_TICKS = 15;
var LAND_FALL_TICKS = 7;
var JUMP_APEX_FRACTION = 0.3 / 1.3;
var HIT_HALF_WINDOW = 4;
var REACH_FRACTION = 0.7;
var OBJECT_REACH_TICKS = 57;
var LIFETIME = Math.round(OBJECT_REACH_TICKS / REACH_FRACTION);
var OBJ_SPRITE = {
  cactus: { type: 0, lane: 0 },
  fly: { type: 1, lane: 0 },
  coin_down: { type: 2, lane: 0 },
  coin_up: { type: 2, lane: 1 },
  heart_down: { type: 3, lane: 0 },
  heart_up: { type: 3, lane: 1 }
};
var sessions2 = new ActiveMap(TICK2, gameTick);
var gameOverUntil = new ActiveMap(10, lockReapTick);
var busyNotice = /* @__PURE__ */ new Map();
function dist2(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}
function setHeartsVisual(machine, hearts) {
  setProp(machine, P_HEARTS, Math.max(0, Math.min(MAX_HEARTS, hearts)));
}
function setScoreDisplay(machine, score2) {
  const s = Math.max(0, Math.min(MAX_SCORE, score2));
  setProp(machine, P_DIGIT_ONES, s % 10);
  setProp(machine, P_DIGIT_TENS, Math.floor(s / 10) % 10);
  setProp(machine, P_DIGIT_HUNDREDS, Math.floor(s / 100) % 10);
}
function resetMachineToIdle(machine) {
  setProp(machine, P_STARTED, false);
  setProp(machine, P_GAME_OVER, false);
  setProp(machine, P_JUMP_PHASE, 0);
  setHeartsVisual(machine, MAX_HEARTS);
  setScoreDisplay(machine, 0);
  syncMachineAnimTimings(machine);
}
function syncMachineAnimTimings(machine) {
  setProp(machine, P_JUMP_LEN, JUMP_RISE_TICKS);
  setProp(machine, P_LAND_LEN, LAND_FALL_TICKS);
  setProp(machine, P_OVER_LEN, GAME_OVER_TICKS);
}
function removeObject(obj) {
  safe(() => obj.entity.remove());
}
function clearObjects(session) {
  for (const o of session.objects) removeObject(o);
  session.objects = [];
}
function onDinoInteract(machine, player) {
  if (player.isSneaking && handleSneakModify(machine, player)) return;
  const session = sessions2.get(machine.id);
  if (!session) {
    const lockedUntil = gameOverUntil.get(machine.id);
    if (lockedUntil !== void 0 && currentTick() < lockedUntil) return;
    if (!freeHopePlay(player, machine) && !trySpendMoney(player, PLAY_COST, "慢跑比利")) return;
    const s = {
      machine,
      playerId: player.id,
      player,
      score: 0,
      hearts: MAX_HEARTS,
      jumpStartTick: -1e3,
      // far in the past → grounded until the first jump
      jumpUntilTick: -1e3,
      jumpApexTick: -1e3,
      jumpFallTick: -1e3,
      jumping: false,
      jumpPhase: 0,
      lastSpawnTick: currentTick(),
      obstacleStreak: 0,
      objects: []
    };
    sessions2.set(machine.id, s);
    showFirstPlayTip(player);
    setProp(machine, P_GAME_OVER, false);
    setProp(machine, P_STARTED, true);
    setProp(machine, P_JUMP_PHASE, 0);
    setHeartsVisual(machine, MAX_HEARTS);
    setScoreDisplay(machine, 0);
    syncMachineAnimTimings(machine);
    return;
  }
  if (session.playerId !== player.id) {
    const owner = world10.getEntity(session.playerId);
    const last = busyNotice.get(player.id) ?? -1e3;
    if (currentTick() - last >= 20) {
      busyNotice.set(player.id, currentTick());
      safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "其他玩家"))));
      safe(() => player.playSound("vol_arcade.busy"));
    }
    return;
  }
  if (session.jumping) return;
  const now = currentTick();
  session.jumping = true;
  session.jumpStartTick = now;
  session.jumpApexTick = now + Math.round(JUMP_RISE_TICKS * JUMP_APEX_FRACTION);
  session.jumpFallTick = now + JUMP_RISE_TICKS;
  session.jumpUntilTick = now + JUMP_RISE_TICKS + LAND_FALL_TICKS;
  session.jumpPhase = 1;
  setProp(machine, P_JUMP_PHASE, 1);
}
function dinoLane(session, t) {
  const dt = t - session.jumpStartTick;
  if (dt < 0) return "ground";
  if (dt < Math.round(JUMP_RISE_TICKS * JUMP_APEX_FRACTION)) return "ramp";
  if (dt < JUMP_RISE_TICKS) return "air";
  if (dt < JUMP_RISE_TICKS + LAND_FALL_TICKS) return "ramp";
  return "ground";
}
function endGame(session, player, silent = false) {
  setProp(session.machine, P_STARTED, false);
  if (silent) {
    setProp(session.machine, P_GAME_OVER, false);
  } else {
    setProp(session.machine, P_GAME_OVER, true);
    gameOverUntil.set(session.machine.id, currentTick() + GAME_OVER_TICKS);
  }
  clearObjects(session);
  sessions2.delete(session.machine.id);
  if (player) {
    commitHighscore(GAME_ID, player, session.score);
    if (!silent) {
      const reward = guestPayout(player,session.machine)?0:scaleTickets(session.score, SCORE_PER_16);
      if (reward > 0) dispenseTickets(session.machine, TICKET_LOC, reward, GAME_OVER_TICKS - 20);
      safe(
        () => player.onScreenDisplay.setActionBar(
          {"rawtext":[{"text":"§e"},{"translate":"script.main.setactionbar","with":{"rawtext":[__i18n.T(session.score),__i18n.T(reward > 0 ? `   \xA77+\xA7e${reward}\xA77 tickets` : "")]}}]}
        )
      );
    }
  }
}
function pickType(session) {
  const r = Math.random();
  if (r < 0.4 && session.obstacleStreak < 2) {
    session.obstacleStreak++;
    return Math.random() < 0.55 ? "cactus" : "fly";
  }
  session.obstacleStreak = 0;
  if (r < 0.9 || session.hearts >= MAX_HEARTS) return Math.random() < 0.5 ? "coin_down" : "coin_up";
  return Math.random() < 0.5 ? "heart_down" : "heart_up";
}
function spawnObject(session) {
  safe(() => {
    const m = session.machine;
    const type = pickType(session);
    const obj = m.dimension.spawnEntity(OBJECT, m.location, { initialRotation: m.getRotation().y });
    const sprite = OBJ_SPRITE[type];
    setProp(obj, P_OBJ_TYPE, sprite.type);
    setProp(obj, P_OBJ_LANE, sprite.lane);
    setProp(obj, P_SCROLL_LEN, LIFETIME);
    setProp(obj, P_PICK_LEN, PICK_TICKS);
    const reach = currentTick() + OBJECT_REACH_TICKS;
    session.objects.push({
      entity: obj,
      type,
      hitStart: reach - HIT_HALF_WINDOW,
      hitEnd: reach + HIT_HALF_WINDOW,
      resolved: false,
      removeTick: currentTick() + LIFETIME
    });
  });
}
function evaluateContact(type, lane) {
  switch (type) {
    case "cactus":
      return lane === "ground" ? "hit" : "none";
    case "fly":
      return lane === "air" ? "hit" : "none";
    case "coin_down":
    case "heart_down":
      return lane !== "air" ? "collect" : "none";
    case "coin_up":
    case "heart_up":
      return lane !== "ground" ? "collect" : "none";
  }
}
function collectObject(session, obj) {
  if (obj.type === "coin_down" || obj.type === "coin_up") addScore(session);
  else addHeart(session);
  setProp(obj.entity, P_PICKED, true);
  obj.removeTick = currentTick() + PICK_TICKS;
}
function hit(session) {
  session.hearts--;
  safe(() => session.machine.runCommand(`playanimation @s ${DAMAGED_ANIM}`));
  setHeartsVisual(session.machine, session.hearts);
}
function addScore(session) {
  session.score = Math.min(MAX_SCORE, session.score + 1);
  setScoreDisplay(session.machine, session.score);
}
function addHeart(session) {
  if (session.hearts < MAX_HEARTS) {
    session.hearts++;
    setHeartsVisual(session.machine, session.hearts);
  }
}
var debugEnabled = false;
var lastOutcome = null;
var OUTCOME_PARTICLE = {
  hit: "minecraft:villager_angry",
  collect: "minecraft:villager_happy",
  dodge: "minecraft:basic_smoke_particle",
  miss: "minecraft:basic_smoke_particle"
};
function debugOutcome(session, kind) {
  if (!debugEnabled) return;
  lastOutcome = { kind, tick: currentTick() };
  safe(() => session.machine.runCommand(`particle ${OUTCOME_PARTICLE[kind]} ~ ~1.6 ~`));
}
function laneColor(lane) {
  return lane === "air" ? "\xA7b" : lane === "ramp" ? "\xA7e" : "\xA7a";
}
function drawCollisionDebug(session, player, now) {
  const lane = dinoLane(session, now);
  const objs = session.objects.filter((o) => !o.resolved).sort((a, b) => a.hitStart - b.hitStart).slice(0, 4).map((o) => {
    const short = o.type.replace("_down", "\u2193").replace("_up", "\u2191");
    return now < o.hitStart ? `\xA78${short}+${o.hitStart - now}` : `\xA7f[${short}]`;
  }).join(" ");
  let flash = "";
  if (lastOutcome && now - lastOutcome.tick < 8) {
    flash = { hit: " \xA7c\xA7lHIT", collect: " \xA7a\xA7lGET", dodge: " \xA7b dodge", miss: " \xA77 miss" }[lastOutcome.kind];
  }
  safe(
    () => player.onScreenDisplay.setActionBar(
      `${laneColor(lane)}${lane.toUpperCase()}\xA7r \xA77| \xA7c\u2665${session.hearts} \xA7e\u2605${session.score} \xA77| ${objs}${flash}`
    )
  );
}
function cleanupDinoState() {
  const liveObjects = /* @__PURE__ */ new Set();
  for (const s of sessions2.values()) for (const o of s.objects) liveObjects.add(o.entity.id);
  safe(() => {
    for (const e of findEntities({ type: OBJECT })) if (!liveObjects.has(e.id)) e.remove();
    for (const m of findEntities({ type: MAIN })) if (!sessions2.has(m.id)) resetMachineToIdle(m);
  });
}
function lockReapTick() {
  if (gameOverUntil.size === 0) return;
  const now = currentTick();
  for (const [id, tick4] of [...gameOverUntil]) {
    if (now < tick4) continue;
    gameOverUntil.delete(id);
    if (sessions2.has(id)) continue;
    const cab = safe(() => world10.getEntity(id));
    if (cab) safe(() => resetMachineToIdle(cab));
  }
}
function gameTick() {
  if (sessions2.size === 0) return;
  const now = currentTick();
  for (const session of [...sessions2.values()]) {
    let player = safe(() => session.player.isValid) === true ? session.player : void 0;
    if (!player) {
      const p = safe(() => world10.getEntity(session.playerId));
      if (p instanceof Player10) session.player = player = p;
    }
    if (!session.machine.isValid) {
      endGame(session, player, true);
      continue;
    }
    const machinePos = session.machine.location;
    if (!player || dist2(player.location, machinePos) > PROXIMITY * PROXIMITY) {
      endGame(session, player);
      continue;
    }
    if (session.jumping) {
      const phase = now >= session.jumpUntilTick ? 0 : now >= session.jumpFallTick ? 3 : now >= session.jumpApexTick ? 2 : 1;
      if (phase !== session.jumpPhase) {
        session.jumpPhase = phase;
        setProp(session.machine, P_JUMP_PHASE, phase);
      }
      if (phase === 0) session.jumping = false;
    }
    if (now - session.lastSpawnTick >= SPAWN_INTERVAL) {
      session.lastSpawnTick = now;
      spawnObject(session);
    }
    const keep = [];
    for (const obj of session.objects) {
      if (!obj.entity.isValid) continue;
      if (!obj.resolved && now >= obj.hitStart) {
        if (now <= obj.hitEnd) {
          const contact = evaluateContact(obj.type, dinoLane(session, now));
          if (contact === "hit") {
            hit(session);
            obj.resolved = true;
            debugOutcome(session, "hit");
          } else if (contact === "collect") {
            collectObject(session, obj);
            obj.resolved = true;
            debugOutcome(session, "collect");
          }
        } else {
          obj.resolved = true;
          const isObstacle = obj.type === "cactus" || obj.type === "fly";
          debugOutcome(session, isObstacle ? "dodge" : "miss");
        }
      }
      if (now >= obj.removeTick) {
        removeObject(obj);
        continue;
      }
      keep.push(obj);
    }
    session.objects = keep;
    if (debugEnabled) drawCollisionDebug(session, player, now);
    if (session.hearts <= 0 || session.score >= MAX_SCORE) {
      endHopePlay(player,session.machine);
      endGame(session, player);
    }
  }
}
function initDino() {
  registerTicketAnchor(MAIN, TICKET_LOC);
  cleanupDinoState();
  system13.runTimeout(cleanupDinoState, 60);
  world10.beforeEvents.playerInteractWithEntity.subscribe((event) => {
    if (event.target?.typeId !== MAIN) return;
    const machine = event.target;
    const player = event.player;
    system13.run(() => {
      onDinoInteract(machine, player);
    });
  });
  world10.afterEvents.entityHitEntity.subscribe((event) => {
    if (event.hitEntity?.typeId !== MAIN) return;
    const player = event.damagingEntity;
    if (!(player instanceof Player10)) return;
    onDinoInteract(event.hitEntity, player);
  });
}
// scripts/machines/dance/index.ts
import {
  world as world11,
  system as system14,
  Player as Player11,
  BlockPermutation as BlockPermutation3,
  InputPermissionCategory,
  EasingType as EasingType2
} from "@minecraft/server";
var GAME_ID2 = "dance";
var MAIN2 = "vol_arcade:dance_main";
var ARROW = "vol_arcade:dance_arrow";
var P_STARTED2 = "vol_arcade:started";
var P_GAME_OVER2 = "vol_arcade:game_over";
var P_DIGIT_ONES2 = "vol_arcade:digit_ones";
var P_DIGIT_TENS2 = "vol_arcade:digit_tens";
var P_DIGIT_HUNDREDS2 = "vol_arcade:digit_hundreds";
var P_ACTIVE_DIR = "vol_arcade:active_dir";
var P_STRIKES = "vol_arcade:strikes";
var P_DIR = "vol_arcade:dir";
var P_NOTED = "vol_arcade:noted";
var LIT_STATE2 = "vol_arcade:lit";
var SEEN_INTRO = "vol_arcade:dance_seen_intro";
var DIR_NONE = 4;
var DIR_UP = 1;
var PAD_DIR = {
  "vol_arcade:dance_pad_left": 0,
  "vol_arcade:dance_pad_up": 1,
  "vol_arcade:dance_pad_down": 2,
  "vol_arcade:dance_pad_right": 3
};
var NOTED_ANIM = [
  "animation.vol_arcade.dance.main.noted_left",
  "animation.vol_arcade.dance.main.noted_up",
  "animation.vol_arcade.dance.main.noted_down",
  "animation.vol_arcade.dance.main.noted_right"
];
var DANCE_ANIM = [
  "animation.vol_arcade.player.dance_left",
  "animation.vol_arcade.player.dance_up",
  "animation.vol_arcade.player.dance_down",
  "animation.vol_arcade.player.dance_right"
];
var STEP_PARTICLE = [
  "vol_arcade:dance_step_left",
  "vol_arcade:dance_step_up",
  "vol_arcade:dance_step_down",
  "vol_arcade:dance_step_right"
];
var TICK3 = 2;
var LOCK_TICK = 10;
var PROXIMITY2 = 3;
var START_RANGE = 6;
var MAX_STRIKES = 3;
var MAX_SCORE2 = 999;
var SCORE_PER_162 = 500;
var FALL_TICKS = 49;
var PERFECT_WINDOW = 3;
var GOOD_WINDOW = 6;
var OKAY_WINDOW = 10;
var PERFECT_SCORE = 10;
var GOOD_SCORE = 8;
var OKAY_SCORE = 6;
var NOTE_TICKS = 4;
var MUSIC_TRACK = "vol_arcade.dance.music";
var MUSIC_SILENCE = "vol_arcade.dance.silence";
var MUSIC_VOLUME = 0.7;
var MUSIC_FADE_IN = 0.5;
var MUSIC_FADE_OUT = 1.5;
var BEAT_TICKS = 20 * 60 / 130;
var GAME_OVER_TICKS2 = 87;
var TICKET_LOC2 = { x: 0, y: 21, z: 30.5, yaw: 180 };
var ACTIVE_FLASH_TICKS = 8;
var HALF_BEAT_TICKS = BEAT_TICKS / 2;
function noteSpacingUnits(score2) {
  if (score2 < 1) return 12;
  if (score2 < 10) return 10;
  if (score2 < 50) return 8;
  if (score2 < 100) return 7;
  if (score2 < 150) return 6;
  if (score2 < 200) return 4;
  return 3;
}
var CAM_PREF = "vol_arcade:dance_birdseye";
var CAM_DIST = 2.5;
var CAM_RIGHT = 0;
var CAM_HEIGHT = 4;
var CAM_LOOK_Y = 1.75;
var CAM_EASE_IN = 1;
var CAM_EASE_OUT = 0.3;
var CAM_FOV = 80;
var sessions3 = new ActiveMap(TICK3, danceTick);
var gameOverUntil2 = new ActiveMap(LOCK_TICK, lockReapTick2);
var cachedMachines = [];
var pendingCamClear = /* @__PURE__ */ new Map();
function dist22(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}
function setScoreDisplay2(machine, score2) {
  const s = Math.max(0, Math.min(MAX_SCORE2, score2));
  setProp(machine, P_DIGIT_ONES2, s % 10);
  setProp(machine, P_DIGIT_TENS2, Math.floor(s / 10) % 10);
  setProp(machine, P_DIGIT_HUNDREDS2, Math.floor(s / 100) % 10);
}
function resetMachineToIdle2(machine) {
  setProp(machine, P_STARTED2, false);
  setProp(machine, P_GAME_OVER2, false);
  setProp(machine, P_ACTIVE_DIR, DIR_NONE);
  setProp(machine, P_STRIKES, 0);
  setScoreDisplay2(machine, 0);
}
function refreshMachines() {
  if (cachedMachines.length === 0 || cachedMachines.some((m) => !m.isValid)) {
    cachedMachines = findEntities({ type: MAIN2 });
  }
  return cachedMachines;
}
function setPadLit(block, lit) {
  safe(() => {
    const states = { [LIT_STATE2]: lit };
    const cardinal = block.permutation.getState("minecraft:cardinal_direction");
    if (cardinal !== void 0) states["minecraft:cardinal_direction"] = cardinal;
    block.setPermutation(BlockPermutation3.resolve(block.typeId, states));
  });
}
function sessionOf(playerId) {
  for (const s of sessions3.values()) if (s.playerId === playerId) return s;
  return void 0;
}
function clearArrows(session) {
  for (const a of session.arrows) safe(() => a.entity.remove());
  session.arrows = [];
}
function useBirdseye(player) {
  return safe(() => player.getDynamicProperty(CAM_PREF)) !== false;
}
function setLook(player, enabled) {
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, enabled));
}
function enterBirdseye(session, player) {
  const pending = pendingCamClear.get(player.id);
  if (pending !== void 0) {
    system14.clearRun(pending);
    pendingCamClear.delete(player.id);
  }
  const m = session.machine;
  const loc = safe(() => m.location);
  if (!loc) return;
  const v = safe(() => m.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
  const h = Math.hypot(v.x, v.z) || 1;
  const fx = v.x / h, fz = v.z / h;
  const rx = -fz, rz = fx;
  const camPos = {
    x: loc.x + fx * CAM_DIST + rx * CAM_RIGHT,
    y: loc.y + (m.getDynamicProperty("vol_arcade:hope101")?2.58:CAM_HEIGHT),
    z: loc.z + fz * CAM_DIST + rz * CAM_RIGHT
  };
  const ok = safe(() => {
    player.camera.setCamera("minecraft:free", {
      location: camPos,
      facingLocation: { x: loc.x, y: loc.y + CAM_LOOK_Y, z: loc.z },
      easeOptions: { easeTime: CAM_EASE_IN, easeType: EasingType2.InOutSine }
    });
    return true;
  });
  if (!ok) return;
  const state = controlState(player);
  state.view = {enabled:wasEnabled(player, InputPermissionCategory.Camera)};
  if (!saveControls(player,state)) {
    safe(() => player.camera.clear());
    return;
  }
  session.birdseye = true;
  safe(
    () => player.camera.setFov({ fov: CAM_FOV, easeOptions: { easeTime: CAM_EASE_IN, easeType: EasingType2.InOutSine } })
  );
  const yaw = Math.atan2(v.x, -v.z) * 180 / Math.PI;
  const ploc = safe(() => player.location);
  if (ploc) safe(() => player.teleport(ploc, { rotation: { x: 0, y: yaw } }));
  system14.run(() => {
    if (session.birdseye) setLook(player, false);
  });
}
function exitBirdseye(session, player) {
  if (!session.birdseye) return;
  session.birdseye = false;
  setLook(player, controlState(player).view?.enabled ?? true);
  safe(() => player.camera.setFov());
  const eye = safe(() => player.getHeadLocation());
  const vd = safe(() => player.getViewDirection());
  if (eye && vd) {
    safe(
      () => player.camera.setCamera("minecraft:free", {
        location: eye,
        facingLocation: { x: eye.x + vd.x, y: eye.y + vd.y, z: eye.z + vd.z },
        easeOptions: { easeTime: CAM_EASE_OUT, easeType: EasingType2.InOutSine }
      })
    );
    const handle = system14.runTimeout(
      () => {
        pendingCamClear.delete(player.id);
        finishDanceView(player);
      },
      Math.ceil(CAM_EASE_OUT * 20) + 2
    );
    pendingCamClear.set(player.id, handle);
  } else {
    finishDanceView(player);
  }
}
function showDanceIntro(player, cab) {
  const form = new ArcadeActionForm()
    .title(__i18n.M(tr("vol_arcade.dance.intro_title")))
    .body(__i18n.M(tr("vol_arcade.dance.intro_music")))
    .button(__i18n.M(tr("vol_arcade.dance.intro_play")));
  safe(
    () => form.show(player).then((res) => {
      if (res.canceled) return;
      safe(() => player.setDynamicProperty(SEEN_INTRO, true));
      system14.run(() => {
        if (safe(() => cab.isValid) === true && !sessionOf(player.id)) {
          if (freeHopePlay(player,cab) || trySpendMoney(player, PLAY_COST, "节拍冲刺")) startSession2(cab, player);
        }
      });
    }).catch(() => {})
  );
}
function startSession2(machine, player) {
  const s = {
    machine,
    playerId: player.id,
    player,
    // cached handle — danceTick revalidates isValid and re-resolves by id only when stale (dino pattern)
    score: 0,
    strikes: 0,
    // first arrival ~1 s of lead after the fall time, snapped up onto the eighth grid
    nextNoteUnit: Math.ceil((FALL_TICKS + 20) / HALF_BEAT_TICKS),
    arrows: [],
    activeUntil: 0,
    birdseye: false,
    musicStartTick: currentTick()
    // when playMusic starts — the beat grid for the on-beat fade-out
  };
  sessions3.set(machine.id, s);
  showFirstPlayTip(player);
  setProp(machine, P_GAME_OVER2, false);
  setProp(machine, P_STARTED2, true);
  setProp(machine, P_ACTIVE_DIR, DIR_NONE);
  setProp(machine, P_STRIKES, 0);
  setScoreDisplay2(machine, 0);
  if (saveControls(player,{...controlState(player),music:true}))
    safe(() => player.playMusic(MUSIC_TRACK, { loop: true, fade: MUSIC_FADE_IN, volume: MUSIC_VOLUME }));
  if (useBirdseye(player)) enterBirdseye(s, player);
  return s;
}
function stopMusicOnBeat(playerId, musicStartTick) {
  const now = currentTick();
  const nextK = Math.floor((now - musicStartTick) / BEAT_TICKS) + 1;
  const beatTick = musicStartTick + Math.round(nextK * BEAT_TICKS);
  system14.runTimeout(
    () => {
      if (sessionOf(playerId)) return;
      const p = safe(() => world11.getEntity(playerId));
      if (!p || !controlState(p).music) return;
      safe(() => p.playMusic(MUSIC_SILENCE, { loop: false, fade: MUSIC_FADE_OUT, volume: MUSIC_VOLUME }));
      system14.runTimeout(
        () => {
          if (!sessionOf(playerId)) finishDanceAudio(p);
        },
        Math.ceil(MUSIC_FADE_OUT * 20) + 4
      );
    },
    Math.max(1, beatTick - now)
  );
}
function nearestStartableCabinet(player) {
  const now = currentTick();
  let best;
  let bestD = START_RANGE * START_RANGE;
  for (const m of refreshMachines()) {
    if (!m.isValid || sessions3.has(m.id)) continue;
    const lock = gameOverUntil2.get(m.id);
    if (lock !== void 0 && now < lock) continue;
    const d = dist22(player.location, m.location);
    if (d <= bestD) {
      bestD = d;
      best = m;
    }
  }
  return best;
}
function onDanceInteract(machine, player) {
  if (player.isSneaking) handleSneakModify(machine, player);
}
function spawnArrow(session) {
  safe(() => {
    const m = session.machine;
    const dir = Math.floor(Math.random() * 4);
    const arrow = m.dimension.spawnEntity(ARROW, m.location, { initialRotation: m.getRotation().y });
    setProp(arrow, P_DIR, dir);
    const arrive = currentTick() + FALL_TICKS;
    session.arrows.push({
      entity: arrow,
      dir,
      arriveTick: arrive,
      hitStart: arrive - OKAY_WINDOW,
      // grace BEFORE the line
      hitEnd: arrive + OKAY_WINDOW,
      // grace AFTER the line
      resolved: false,
      removeTick: arrive + OKAY_WINDOW + 8
    });
  });
}
function resolveStep(session, dir, now, player) {
  let best;
  for (const a of session.arrows) {
    if (a.resolved || a.dir !== dir || now < a.hitStart || now > a.hitEnd) continue;
    if (!best || Math.abs(now - a.arriveTick) < Math.abs(now - best.arriveTick)) best = a;
  }
  if (!best) return;
  best.resolved = true;
  best.removeTick = now + NOTE_TICKS;
  setProp(best.entity, P_NOTED, true);
  const delta = Math.abs(now - best.arriveTick);
  let ratingKey, gain;
  if (delta <= PERFECT_WINDOW) {
    ratingKey = "vol_arcade.dance.perfect";
    gain = PERFECT_SCORE;
  } else if (delta <= GOOD_WINDOW) {
    ratingKey = "vol_arcade.dance.good";
    gain = GOOD_SCORE;
  } else {
    ratingKey = "vol_arcade.dance.okay";
    gain = OKAY_SCORE;
  }
  session.score = Math.min(MAX_SCORE2, session.score + gain);
  setScoreDisplay2(session.machine, session.score);
  safe(() => session.machine.runCommand(`playanimation @s ${NOTED_ANIM[dir]}`));
  safe(() => session.machine.dimension.playSound(`vol_arcade.dance.note${dir + 1}`, session.machine.location));
  safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr(ratingKey, gain))));
}
function onPadStepOn(event) {
  const block = event.block;
  const dir = PAD_DIR[block.typeId];
  if (dir === void 0) return;
  setPadLit(block, true);
  const entity = event.entity;
  if (!(entity instanceof Player11)) return;
  const player = entity;
  const now = currentTick();
  const c = { x: block.location.x + 0.5, y: block.location.y + 0.4, z: block.location.z + 0.5 };
  safe(() => block.dimension.spawnParticle(STEP_PARTICLE[dir], c));
  let session = sessionOf(player.id);
  if (!session && dir === DIR_UP) {
    const cab = nearestStartableCabinet(player);
    if (cab) {
      if (safe(() => player.getDynamicProperty(SEEN_INTRO)) !== true) {
        system14.run(() => showDanceIntro(player, cab));
        return;
      }
      if (!freeHopePlay(player,cab) && !trySpendMoney(player, PLAY_COST, "节拍冲刺")) return;
      session = startSession2(cab, player);
    }
  }
  if (session) {
    setProp(session.machine, P_ACTIVE_DIR, dir);
    session.activeUntil = now + ACTIVE_FLASH_TICKS;
    safe(() => player.playAnimation(DANCE_ANIM[dir]));
    resolveStep(session, dir, now, player);
  } else {
    safe(() => block.dimension.playSound("vol_arcade.step", player.location));
  }
}
function onPadStepOff(event) {
  if (PAD_DIR[event.block.typeId] === void 0) return;
  setPadLit(event.block, false);
}
function endGame2(session, player, silent = false) {
  if (player) exitBirdseye(session, player);
  setProp(session.machine, P_STARTED2, false);
  setProp(session.machine, P_ACTIVE_DIR, DIR_NONE);
  if (silent) {
    setProp(session.machine, P_GAME_OVER2, false);
  } else {
    setProp(session.machine, P_GAME_OVER2, true);
    gameOverUntil2.set(session.machine.id, currentTick() + GAME_OVER_TICKS2);
  }
  clearArrows(session);
  sessions3.delete(session.machine.id);
  stopMusicOnBeat(session.playerId, session.musicStartTick);
  if (player) {
    commitHighscore(GAME_ID2, player, session.score);
    if (!silent) {
      const reward = guestPayout(player,session.machine)?0:scaleTickets(session.score, SCORE_PER_162);
      if (reward > 0) dispenseTickets(session.machine, TICKET_LOC2, reward, GAME_OVER_TICKS2 - 20);
      safe(
        () => player.onScreenDisplay.setActionBar(
          reward > 0 ? __i18n.M(tr("vol_arcade.dance.over_tickets", session.score, reward)) : __i18n.M(tr("vol_arcade.dance.over", session.score))
        )
      );
    }
  }
}
function danceTick() {
  if (sessions3.size === 0) return;
  const now = currentTick();
  for (const session of [...sessions3.values()]) {
    let player = session.player;
    if (safe(() => player?.isValid) !== true) {
      const p = safe(() => world11.getEntity(session.playerId));
      player = p instanceof Player11 ? p : void 0;
      session.player = player;
    }
    if (!session.machine.isValid) {
      endGame2(session, player, true);
      continue;
    }
    if (!player || dist22(player.location, session.machine.location) > PROXIMITY2 * PROXIMITY2) {
      endGame2(session, player);
      continue;
    }
    if (session.activeUntil !== 0 && now >= session.activeUntil) {
      setProp(session.machine, P_ACTIVE_DIR, DIR_NONE);
      session.activeUntil = 0;
    }
    const nextArrive = session.musicStartTick + Math.round(session.nextNoteUnit * HALF_BEAT_TICKS);
    if (now >= nextArrive - FALL_TICKS) {
      spawnArrow(session);
      session.nextNoteUnit += noteSpacingUnits(session.score);
    }
    const keep = [];
    for (const a of session.arrows) {
      if (!a.entity.isValid) continue;
      if (!a.resolved && now > a.hitEnd) {
        a.resolved = true;
        a.removeTick = now + 6;
        session.strikes++;
        setProp(session.machine, P_STRIKES, Math.min(MAX_STRIKES, session.strikes));
        safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.dance.miss"))));
      }
      if (now >= a.removeTick) {
        safe(() => a.entity.remove());
        continue;
      }
      keep.push(a);
    }
    session.arrows = keep;
    if (session.strikes >= MAX_STRIKES || session.score >= MAX_SCORE2) { endHopePlay(player,session.machine);endGame2(session, player); }
  }
}
function lockReapTick2() {
  if (gameOverUntil2.size === 0) return;
  const now = currentTick();
  for (const [id, tick4] of [...gameOverUntil2]) {
    if (now < tick4) continue;
    gameOverUntil2.delete(id);
    const cab = world11.getEntity(id);
    if (cab && cab.isValid) {
      setProp(cab, P_GAME_OVER2, false);
      setProp(cab, P_STARTED2, false);
    }
  }
}
function cleanupDanceState() {
  const liveArrows = /* @__PURE__ */ new Set();
  for (const s of sessions3.values()) for (const a of s.arrows) liveArrows.add(a.entity.id);
  safe(() => {
    for (const e of findEntities({ type: ARROW })) if (!liveArrows.has(e.id)) e.remove();
    for (const m of findEntities({ type: MAIN2 })) if (!sessions3.has(m.id)) resetMachineToIdle2(m);
  });
}
system14.beforeEvents.startup.subscribe((e) => {
  e.blockComponentRegistry.registerCustomComponent("vol_arcade:dance_pad", {
    onStepOn: onPadStepOn,
    onStepOff: onPadStepOff
  });
});
function initDance() {
  registerTicketAnchor(MAIN2, TICKET_LOC2);
  cleanupDanceState();
  system14.runTimeout(cleanupDanceState, 60);
  world11.afterEvents.entitySpawn.subscribe((e) => {
    if (e.entity.typeId === MAIN2) cachedMachines = [];
  });
  world11.afterEvents.entityLoad.subscribe((e) => {
    if (e.entity.typeId === MAIN2) cachedMachines = [];
  });
  world11.beforeEvents.playerInteractWithEntity.subscribe((event) => {
    if (event.target?.typeId !== MAIN2) return;
    const machine = event.target;
    const player = event.player;
    system14.run(() => onDanceInteract(machine, player));
  });
  world11.afterEvents.entityHitEntity.subscribe((event) => {
    if (event.hitEntity?.typeId !== MAIN2) return;
    const player = event.damagingEntity;
    if (!(player instanceof Player11)) return;
    onDanceInteract(event.hitEntity, player);
  });
}
// scripts/machines/bonk/index.ts
import {
  world as world12,
  system as system15,
  Player as Player12,
  InputButton,
  ButtonState
} from "@minecraft/server";
var GAME_ID3 = "bonk";
var MAIN3 = "vol_arcade:bonk_main";
var MOLE = "vol_arcade:bonk_mole";
var MOLE_FRONT = "vol_arcade:bonk_mole_front";
var MOLE_TYPES = [MOLE, MOLE_FRONT];
var isMole = (typeId) => typeId === MOLE || typeId === MOLE_FRONT;
var P_STARTED3 = "vol_arcade:started";
var P_GAME_OVER3 = "vol_arcade:game_over";
var P_DIGIT_ONES3 = "vol_arcade:digit_ones";
var P_DIGIT_TENS3 = "vol_arcade:digit_tens";
var P_DIGIT_HUNDREDS3 = "vol_arcade:digit_hundreds";
var P_MOLE_TYPE = "vol_arcade:mole_type";
var P_STATE = "vol_arcade:state";
var TICK4 = 2;
var LOCK_TICK2 = 10;
var PROXIMITY3 = 6;
var MAX_SCORE3 = 999;
var ROUND_TICKS = 1200;
var END_SCREEN_TICKS = 60;
var TICKET_LOC3 = { x: 0, y: 16, z: -8 };
var SPAWN_RISE = 5;
var BONK_POP = 10;
var FAIL_SINK = 5;
var SCORE_PER_163 = 500;
var SEAT_LOCAL = { x: 0, y: 0, z: -0.8 };
var SEAT_PITCH = 22;
var MODEL_YAW_OFFSET = 180;
var TYPE_INFO = {
  normal: { idx: 0, up: 50, score: 7 },
  // up 2.5s
  gold: { idx: 1, up: 10, score: 18 },
  // up 0.5s (fast reflex bonus)
  angry: { idx: 2, up: 40, score: -25 }
  // up 2.0s (do NOT hit)
};
var TABLE0 = [
  { type: "normal", w: 10 },
  { type: "gold", w: 1 }
];
var TABLE1 = [
  { type: "normal", w: 10 },
  { type: "gold", w: 1 },
  { type: "angry", w: 4 }
];
var TABLE2 = [
  { type: "normal", w: 12 },
  { type: "gold", w: 2 },
  { type: "angry", w: 8 }
];
var HOLE_OFFSETS = [
  { x: 0.223, z: 0.16 },
  { x: -0.223, z: 0.16 },
  { x: 0.195, z: -0.18 },
  { x: -0.195, z: -0.18 }
];
var sessions4 = new ActiveMap(TICK4, gameTick2);
var gameOverUntil3 = new ActiveMap(LOCK_TICK2, lockReapTick3);
var busyNotice2 = /* @__PURE__ */ new Map();
var debug = false;
function dist23(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}
function setScoreDisplay3(machine, score2) {
  const s = Math.max(0, Math.min(MAX_SCORE3, score2));
  setProp(machine, P_DIGIT_ONES3, s % 10);
  setProp(machine, P_DIGIT_TENS3, Math.floor(s / 10) % 10);
  setProp(machine, P_DIGIT_HUNDREDS3, Math.floor(s / 100) % 10);
}
function resetMachineToIdle3(machine) {
  setProp(machine, P_STARTED3, false);
  setProp(machine, P_GAME_OVER3, false);
  setScoreDisplay3(machine, 0);
}
function localToWorld(machine, ox, oy, oz) {
  const rad = (machine.getRotation().y + MODEL_YAW_OFFSET) * Math.PI / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const loc = machine.location;
  return { x: loc.x + ox * cos - oz * sin, y: loc.y + oy, z: loc.z + ox * sin + oz * cos };
}
function holeWorldPos(machine, hole) {
  const o = HOLE_OFFSETS[hole];
  return localToWorld(machine, o.x, 1, o.z);
}
function yawToward(from, to) {
  return Math.atan2(-(to.x - from.x), to.z - from.z) * 180 / Math.PI;
}
function seatPlayer(machine, player) {
  const seat = localToWorld(machine, SEAT_LOCAL.x, SEAT_LOCAL.y, SEAT_LOCAL.z);
  const seatYaw = yawToward(seat, machine.location);
  safe(() => player.teleport(seat, { rotation: { x: SEAT_PITCH, y: seatYaw } }));
  arcadeSeat(player, "bonk", true);
}
function unseatPlayer(player) {
  arcadeSeat(player, "bonk", false);
}
function pickType2(table) {
  let total = 0;
  for (const e of table) total += e.w;
  let r = Math.random() * total;
  for (const e of table) {
    r -= e.w;
    if (r < 0) return e.type;
  }
  return table[0].type;
}
function pickHoles(count) {
  const pool = [0, 1, 2, 3];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
function moleOwner(moleId) {
  for (const session of sessions4.values()) {
    const mole = session.moles.find((m) => m.entity.id === moleId);
    if (mole) return { session, mole };
  }
  return void 0;
}
function onBonkInteract(machine, player) {
  if (player.isSneaking && handleSneakModify(machine, player)) return;
  if (sessions4.has(machine.id)) {
    const s = sessions4.get(machine.id);
    if (s.playerId !== player.id) {
      const owner = world12.getEntity(s.playerId);
      const last = busyNotice2.get(player.id) ?? -1e3;
      if (currentTick() - last >= 20) {
        busyNotice2.set(player.id, currentTick());
        safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "其他玩家"))));
        safe(() => player.playSound("vol_arcade.busy"));
      }
    }
    return;
  }
  const lock = gameOverUntil3.get(machine.id);
  if (lock !== void 0 && currentTick() < lock) return;
  if (!freeHopePlay(player, machine) && !trySpendMoney(player, PLAY_COST, "敲地鼠")) return;
  const now = currentTick();
  seatPlayer(machine, player);
  sessions4.set(machine.id, {
    machine,
    playerId: player.id,
    player,
    score: 0,
    roundEndTick: now + ROUND_TICKS,
    moles: [],
    lastSecsShown: -1
  });
  showFirstPlayTip(player);
  setProp(machine, P_GAME_OVER3, false);
  setProp(machine, P_STARTED3, true);
  setScoreDisplay3(machine, 0);
}
function onMoleBonk(mole, player) {
  const found = moleOwner(mole.id);
  if (!found) return;
  const { session, mole: m } = found;
  if (session.playerId !== player.id) return;
  const now = currentTick();
  if (m.resolved || now < m.bonkableAt || now >= m.upUntil) return;
  m.resolved = true;
  const info = TYPE_INFO[m.type];
  session.score = Math.max(0, Math.min(MAX_SCORE3, session.score + info.score));
  setScoreDisplay3(session.machine, session.score);
  setProp(m.entity, P_STATE, 2);
  m.removeTick = now + BONK_POP;
  if (session.score >= MAX_SCORE3) {endHopePlay(player,session.machine);endRound(session, player);}
}
function spawnWave(session) {
  const score2 = session.score;
  const band = score2 < 100 ? 0 : score2 < 400 ? 1 : 2;
  const count = band === 0 ? 1 : band === 1 ? 2 : Math.random() < 0.2 ? 4 : 3;
  const table = band === 0 ? TABLE0 : band === 1 ? TABLE1 : TABLE2;
  const holes = pickHoles(count);
  const types = holes.map(() => pickType2(table));
  const allAngry = !types.some((t) => t !== "angry");
  if (allAngry) {
    const nonAngry = table.filter((e) => e.type !== "angry");
    types[Math.floor(Math.random() * types.length)] = pickType2(nonAngry);
  }
  const now = currentTick();
  for (let i = 0; i < holes.length; i++) {
    const hole = holes[i];
    const type = types[i];
    safe(() => {
      const info = TYPE_INFO[type];
      const pos = holeWorldPos(session.machine, hole);
      const moleType = HOLE_OFFSETS[hole].z < 0 ? MOLE_FRONT : MOLE;
      const mole = session.machine.dimension.spawnEntity(moleType, pos, {
        initialRotation: session.machine.getRotation().y
      });
      setProp(mole, P_MOLE_TYPE, info.idx);
      setProp(mole, P_STATE, 0);
      const risePitch = type === "gold" ? 1.15 : type === "angry" ? 0.9 : 1;
      session.machine.dimension.playSound("vol_arcade.bonk.rise", pos, {
        volume: 0.85 - 0.1 * holes.length,
        pitch: risePitch
      });
      session.moles.push({
        entity: mole,
        type,
        hole,
        bonkableAt: now + SPAWN_RISE,
        upUntil: now + SPAWN_RISE + info.up,
        resolved: false,
        removeTick: 0
      });
    });
  }
}
function endRound(session, player, silent = false) {
  setProp(session.machine, P_STARTED3, false);
  if (silent) {
    setProp(session.machine, P_GAME_OVER3, false);
  } else {
    setProp(session.machine, P_GAME_OVER3, true);
    gameOverUntil3.set(session.machine.id, currentTick() + END_SCREEN_TICKS);
  }
  for (const m of session.moles) {
    const e = m.entity;
    setProp(e, P_STATE, 3);
    system15.runTimeout(() => safe(() => e.remove()), FAIL_SINK);
  }
  session.moles = [];
  if (player) unseatPlayer(player);
  sessions4.delete(session.machine.id);
  if (player) {
    commitHighscore(GAME_ID3, player, session.score);
    if (!silent) {
      const reward = guestPayout(player,session.machine)?0:scaleTickets(session.score, SCORE_PER_163);
      if (reward > 0) dispenseTickets(session.machine, TICKET_LOC3, reward, END_SCREEN_TICKS - 20);
      const title = session.score >= MAX_SCORE3 ? "Max score!" : "Time!";
      safe(
        () => player.onScreenDisplay.setActionBar(
          {"rawtext":[{"text":"§e"},{"translate":"script.main.setactionbar_1","with":{"rawtext":[__i18n.T(title),__i18n.T(session.score),__i18n.T(reward > 0 ? `   \xA77+\xA7e${reward}\xA77 tickets` : "")]}}]}
        )
      );
    }
  }
}
function gameTick2() {
  if (sessions4.size === 0) return;
  const now = currentTick();
  for (const session of [...sessions4.values()]) {
    let player = safe(() => session.player.isValid) === true ? session.player : void 0;
    if (!player) {
      const p = safe(() => world12.getEntity(session.playerId));
      if (p instanceof Player12) session.player = player = p;
    }
    if (!session.machine.isValid) {
      endRound(session, player, true);
      continue;
    }
    if (!player || dist23(player.location, session.machine.location) > PROXIMITY3 * PROXIMITY3) {
      endRound(session, player);
      continue;
    }
    if (now >= session.roundEndTick) {
      endHopePlay(player,session.machine);
      endRound(session, player);
      continue;
    }
    const secsLeft = Math.max(0, Math.ceil((session.roundEndTick - now) / 20));
    if (secsLeft !== session.lastSecsShown) {
      session.lastSecsShown = secsLeft;
      const bar = player;
      safe(() => bar.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bonk.hud", secsLeft))));
    }
    const keep = [];
    for (const m of session.moles) {
      if (!m.entity.isValid) continue;
      if (!m.resolved && now >= m.upUntil) {
        m.resolved = true;
        setProp(m.entity, P_STATE, 3);
        m.removeTick = now + FAIL_SINK;
      }
      if (m.removeTick > 0 && now >= m.removeTick) {
        safe(() => m.entity.remove());
        continue;
      }
      keep.push(m);
    }
    session.moles = keep;
    const goodInPlay = session.moles.some((m) => !m.resolved && m.type !== "angry");
    if (!goodInPlay) {
      for (const m of session.moles) {
        if (!m.resolved) {
          m.resolved = true;
          setProp(m.entity, P_STATE, 3);
          m.removeTick = now + FAIL_SINK;
        }
      }
      if (session.moles.length === 0) spawnWave(session);
    }
  }
}
function lockReapTick3() {
  if (gameOverUntil3.size === 0) return;
  const now = currentTick();
  for (const [id, tick4] of [...gameOverUntil3]) {
    if (now < tick4) continue;
    gameOverUntil3.delete(id);
    if (sessions4.has(id)) continue;
    const cab = safe(() => world12.getEntity(id));
    if (cab) safe(() => resetMachineToIdle3(cab));
  }
}
function cleanupBonkState() {
  const liveMoles = /* @__PURE__ */ new Set();
  for (const s of sessions4.values()) {
    for (const m of s.moles) liveMoles.add(m.entity.id);
  }
  for (const t of MOLE_TYPES)
    for (const e of findEntities({ type: t })) if (!liveMoles.has(e.id)) safe(() => e.remove());
  for (const m of findEntities({ type: MAIN3 })) if (!sessions4.has(m.id)) safe(() => resetMachineToIdle3(m));
}
function initBonk() {
  registerTicketAnchor(MAIN3, TICKET_LOC3);
  cleanupBonkState();
  system15.runTimeout(cleanupBonkState, 60);
  world12.beforeEvents.playerInteractWithEntity.subscribe((event) => {
    const target = event.target;
    if (!target) return;
    const player = event.player;
    if (debug) system15.run(() => safe(() => player.sendMessage(`\xA77[bonk] interact \u2192 \xA7f${target.typeId}`)));
    if (target.typeId === MAIN3) system15.run(() => onBonkInteract(target, player));
    else if (isMole(target.typeId)) system15.run(() => onMoleBonk(target, player));
  });
  world12.afterEvents.entityHitEntity.subscribe((event) => {
    const hit2 = event.hitEntity;
    const player = event.damagingEntity;
    if (!(player instanceof Player12) || !hit2) return;
    if (debug) safe(() => player.sendMessage(`\xA77[bonk] hit \u2192 \xA7f${hit2.typeId}`));
    if (hit2.typeId === MAIN3) onBonkInteract(hit2, player);
    else if (isMole(hit2.typeId)) onMoleBonk(hit2, player);
  });
  system15.afterEvents.scriptEventReceive.subscribe((event) => {
    if (event.id === "vol_arcade:bonkdebug") {
      debug = !debug;
      safe(() => event.sourceEntity?.sendMessage({"rawtext":[{"text":"§7"},{"translate":"script.main.sendmessage_3","with":{"rawtext":[__i18n.T(debug ? "ON" : "OFF")]}}]}));
    }
  });
  world12.afterEvents.playerButtonInput.subscribe((event) => {
    if (event.button !== InputButton.Sneak || event.newButtonState !== ButtonState.Pressed) return;
    for (const session of sessions4.values()) {
      if (session.playerId === event.player.id) {
        endRound(session, event.player);
        break;
      }
    }
  });
}
// scripts/machines/balldrop/index.ts
import { world as world15, system as system18, Player as Player15 } from "@minecraft/server";
var CABINET3 = "vol_arcade:ball_drop_main";
var BALL = "vol_arcade:ball_drop_ball";
var BUCKET = "vol_arcade:ball_drop_bucket";
var OWNER3 = "vol_arcade:owner";
var GAME_ID5 = "balldrop";
var REACT_FALL = 0;
var REACT_LEFT = 1;
var REACT_RIGHT = 2;
var REACT_SCORE = 3;
var REACTION_LEN = [0.1, 0.775, 0.775, 0.1];
var WIN_LEFT = [0.3, 0.4];
var WIN_SCORE = [0.4, 0.6];
var WIN_RIGHT = [0.6, 0.7];
var TICK6 = 2;
var BALLS_PER_SESSION = 50;
var SESSION_TICKS = 600;
var END_GRACE_TICKS = 30;
var GAME_OVER_FLASH_TICKS2 = 60;
var TICKET_LOC6 = { x: 0, y: 12.75, z: -10.25 };
var FALL_BAKED = 0.4;
var FALL_MIN_S = 0.3;
var FALL_MAX_S = 0.4;
var DROP_DEBOUNCE = 2;
var PROXIMITY4 = 5;
var PRESS_TICKS = 4;
var SCORE_PER_165 = 25;
var SPAWN_LATENCY_TICKS = 0;
var SPAWN_FORWARD = 0.15;
var MAX_BUCKETS = 3;
var SPIN_MIN_S = 0.75;
var SPIN_MAX_S = 2.5;
var BUCKET_GAP = 0.34;
var sessions6 = new ActiveMap(TICK6, gameTick3);
var gameOverSeq = /* @__PURE__ */ new Map();
var gameOverUntil4 = /* @__PURE__ */ new Map();
var busyNotice3 = /* @__PURE__ */ new Map();
function frac(x) {
  return x - Math.floor(x);
}
function dist24(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return dx * dx + dz * dz;
}
function randomSpin() {
  return 1 / (SPIN_MIN_S + Math.random() * (SPIN_MAX_S - SPIN_MIN_S));
}
function frontOf(loc, yaw) {
  if (!SPAWN_FORWARD) return loc;
  const rad = yaw * Math.PI / 180;
  return { x: loc.x + Math.sin(rad) * SPAWN_FORWARD, y: loc.y, z: loc.z - Math.cos(rad) * SPAWN_FORWARD };
}
function isLive2(e) {
  return !!e && (safe(() => e.isValid) ?? false);
}
function getCab2(s) {
  if (isLive2(s.cabEnt)) return s.cabEnt;
  s.cabEnt = safe(() => world15.getEntity(s.cabinetId));
  return s.cabEnt;
}
function getPlayer(s) {
  if (safe(() => s.player?.isValid) === true) return s.player;
  const p = safe(() => world15.getEntity(s.playerId));
  s.player = p instanceof Player15 ? p : void 0;
  return s.player;
}
function spawnBucket(s, cab, speed) {
  const loc = safe(() => cab.location);
  const yaw = safe(() => cab.getRotation().y) ?? 0;
  if (!loc) return;
  const e = safe(() => cab.dimension.spawnEntity(BUCKET, frontOf(loc, yaw), { initialRotation: yaw }));
  if (!e) return;
  safe(() => e.setDynamicProperty(OWNER3, cab.id));
  setProp(e, "vol_arcade:speed", speed);
  const now = currentTick();
  const life = Math.round(1 / speed * 20);
  s.buckets.push({ entity: e, spawnTick: now, speed, despawnTick: now + life });
}
function earliestSpawn(s) {
  const rear = s.buckets[s.buckets.length - 1];
  if (!rear) return -Infinity;
  const pl = 1 / rear.speed * 20;
  const pn = 1 / s.nextSpeed * 20;
  return rear.spawnTick + Math.max(BUCKET_GAP * pl, pl - (1 - BUCKET_GAP) * pn);
}
function bucketPhase(b, atTick) {
  const seconds = (atTick - b.spawnTick - SPAWN_LATENCY_TICKS) / 20;
  return frac(seconds * b.speed);
}
function tickConveyor(s, cab, now) {
  for (let i = s.buckets.length - 1; i >= 0; i--) {
    if (now >= s.buckets[i].despawnTick) {
      const [gone] = s.buckets.splice(i, 1);
      safe(() => gone.entity.remove());
    }
  }
  if (s.buckets.length < MAX_BUCKETS && now >= earliestSpawn(s)) {
    spawnBucket(s, cab, s.nextSpeed);
    s.nextSpeed = randomSpin();
  }
}
function startSession3(cab, player) {
  const s = {
    cabinetId: cab.id,
    cabEnt: cab,
    playerId: player.id,
    player,
    ballsLeft: BALLS_PER_SESSION,
    endTick: currentTick() + SESSION_TICKS,
    score: 0,
    goalsShown: 0,
    buckets: [],
    nextSpeed: randomSpin(),
    lastDropTick: -1e3,
    timerQ: 0,
    // matches the timer=0 write just below
    catchStreak: 0
  };
  sessions6.set(cab.id, s);
  setProp(cab, "vol_arcade:game_over", false);
  setProp(cab, "vol_arcade:started", true);
  setProp(cab, "vol_arcade:timer", 0);
  setProp(cab, "vol_arcade:balls", BALLS_PER_SESSION);
  setProp(cab, "vol_arcade:goals", 0);
  spawnBucket(s, cab, randomSpin());
  showFirstPlayTip(player);
  return s;
}
function dropBall(s) {
  const now = currentTick();
  if (now - s.lastDropTick < DROP_DEBOUNCE) return;
  const cab = getCab2(s);
  const player = getPlayer(s);
  if (!cab || !player) return;
  if (s.ballsLeft <= 0) {
    s.lastDropTick = now;
    safe(() => cab.dimension.playSound("vol_arcade.balldrop.empty", cab.location));
    return;
  }
  if (now >= s.endTick) return;
  s.lastDropTick = now;
  s.ballsLeft--;
  safe(() => cab.dimension.playSound("vol_arcade.balldrop.drop", cab.location));
  setProp(cab, "vol_arcade:press", true);
  system18.runTimeout(() => {
    const c = getCab2(s);
    if (c) setProp(c, "vol_arcade:press", false);
  }, PRESS_TICKS);
  const fallTime = FALL_MIN_S + Math.random() * (FALL_MAX_S - FALL_MIN_S);
  const speed = FALL_BAKED / fallTime;
  const fallTicks = Math.max(1, Math.round(fallTime * 20));
  const impact = now + fallTicks;
  let target;
  let phase = -1;
  let best = Infinity;
  for (const b of s.buckets) {
    if (impact >= b.despawnTick) continue;
    const ph = bucketPhase(b, impact);
    const d = Math.abs(ph - 0.5);
    if (d < best) {
      best = d;
      phase = ph;
      target = b;
    }
  }
  let reaction = REACT_FALL;
  let scored = false;
  if (phase >= WIN_SCORE[0] && phase < WIN_SCORE[1]) {
    reaction = REACT_SCORE;
    scored = true;
  } else if (phase >= WIN_LEFT[0] && phase < WIN_LEFT[1]) {
    reaction = REACT_LEFT;
  } else if (phase >= WIN_RIGHT[0] && phase < WIN_RIGHT[1]) {
    reaction = REACT_RIGHT;
  } else {
    reaction = REACT_FALL;
  }
  const loc = safe(() => cab.location);
  const yaw = safe(() => cab.getRotation().y) ?? 0;
  if (loc) {
    const ball = safe(() => cab.dimension.spawnEntity(BALL, frontOf(loc, yaw), { initialRotation: yaw }));
    if (ball) {
      safe(() => ball.setDynamicProperty(OWNER3, cab.id));
      setProp(ball, "vol_arcade:speed", speed);
      setProp(ball, "vol_arcade:reaction", reaction);
      const lifeTicks = Math.ceil((FALL_BAKED + REACTION_LEN[reaction]) / speed * 20) + 2;
      system18.runTimeout(() => safe(() => ball.remove()), lifeTicks);
    }
  }
  if (scored) s.score++;
  const scoredBucket = scored ? target?.entity : void 0;
  system18.runTimeout(() => {
    const c = getCab2(s);
    if (!c) return;
    const at = safe(() => c.location);
    if (scored) {
      if (scoredBucket) setProp(scoredBucket, "vol_arcade:filled", true);
      s.goalsShown++;
      setProp(c, "vol_arcade:goals", Math.min(99, s.goalsShown));
      s.catchStreak++;
      const pitch = Math.min(1 + (s.catchStreak - 1) * 0.05, 1.6);
      if (at) {
        safe(() => c.dimension.playSound("vol_arcade.balldrop.catch", at, { pitch }));
        safe(() => c.dimension.playSound("vol_arcade.balldrop.catch_cabinet", at));
      }
    } else {
      s.catchStreak = 0;
      const miss = reaction === REACT_FALL ? "vol_arcade.balldrop.hit_big" : "vol_arcade.balldrop.hit_small";
      if (at) safe(() => c.dimension.playSound(miss, at));
    }
  }, fallTicks);
  setProp(cab, "vol_arcade:balls", s.ballsLeft);
}
function endGame5(s) {
  const player = getPlayer(s);
  const cabId = s.cabinetId;
  const cab = getCab2(s);
  if (player) {
    const reward = guestPayout(player,cab)?0:scaleTickets(s.score, SCORE_PER_165);
    if (reward > 0 && cab) dispenseTickets(cab, TICKET_LOC6, reward, GAME_OVER_FLASH_TICKS2 - 20);
    commitHighscore(GAME_ID5, player, s.score);
  }
  if (cab) {
    setProp(cab, "vol_arcade:press", false);
    setProp(cab, "vol_arcade:game_over", true);
    gameOverUntil4.set(cabId, currentTick() + GAME_OVER_FLASH_TICKS2);
    const seq = (gameOverSeq.get(cabId) ?? 0) + 1;
    gameOverSeq.set(cabId, seq);
    system18.runTimeout(() => {
      if (gameOverSeq.get(cabId) !== seq) return;
      gameOverUntil4.delete(cabId);
      gameOverSeq.delete(cabId);
      if (sessions6.has(cabId)) return;
      const c = safe(() => world15.getEntity(cabId));
      if (!c) return;
      setProp(c, "vol_arcade:game_over", false);
      setProp(c, "vol_arcade:started", false);
      setProp(c, "vol_arcade:timer", 0);
      setProp(c, "vol_arcade:goals", 0);
      setProp(c, "vol_arcade:balls", 0);
    }, GAME_OVER_FLASH_TICKS2);
  }
  const now = currentTick();
  for (const b of s.buckets) {
    const e = b.entity;
    system18.runTimeout(() => safe(() => e.remove()), Math.max(1, b.despawnTick - now));
  }
  s.buckets = [];
  sessions6.delete(s.cabinetId);
}
function gameTick3() {
  if (sessions6.size === 0) return;
  const now = currentTick();
  for (const [, s] of [...sessions6]) {
    const cab = getCab2(s);
    if (!cab) {
      sessions6.delete(s.cabinetId);
      continue;
    }
    const player = getPlayer(s);
    if (!player || dist24(player.location, cab.location) > PROXIMITY4 * PROXIMITY4) {
      endGame5(s);
      continue;
    }
    if (now >= s.endTick || s.ballsLeft <= 0 && now >= s.lastDropTick + END_GRACE_TICKS) {
      endHopePlay(player,cab);
      endGame5(s);
      continue;
    }
    tickConveyor(s, cab, now);
    const progress = Math.min(1, Math.max(0, (now - (s.endTick - SESSION_TICKS)) / SESSION_TICKS));
    const q = Math.min(112, Math.floor(progress * 112));
    if (q !== s.timerQ) {
      s.timerQ = q;
      setProp(cab, "vol_arcade:timer", q / 112);
    }
  }
}
function onInteract(cab, player) {
  if (player.isSneaking && handleSneakModify(cab, player)) return;
  let s = sessions6.get(cab.id);
  if (!s) {
    if (currentTick() < (gameOverUntil4.get(cab.id) ?? 0)) return;
    if (!freeHopePlay(player, cab) && !trySpendMoney(player, PLAY_COST, "落球")) return;
    startSession3(cab, player);
    return;
  }
  if (s.playerId !== player.id) {
    const last = busyNotice3.get(player.id) ?? -1e3;
    if (currentTick() - last >= 20) {
      busyNotice3.set(player.id, currentTick());
      const owner = getPlayer(s);
      safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "其他玩家"))));
      safe(() => player.playSound("vol_arcade.busy"));
    }
    return;
  }
  dropBall(s);
}
function cleanup() {
  for (const [, s] of [...sessions6]) {
    const cab = getCab2(s);
    if (cab) setProp(cab, "vol_arcade:press", false);
  }
  sessions6.clear();
  safe(() => {
    for (const cab of findEntities({ type: CABINET3 })) {
      setProp(cab, "vol_arcade:started", false);
      setProp(cab, "vol_arcade:game_over", false);
      setProp(cab, "vol_arcade:press", false);
    }
  });
  safe(() => {
    for (const e of findEntities({ type: BALL })) e.remove();
  });
  safe(() => {
    for (const e of findEntities({ type: BUCKET })) e.remove();
  });
}
function initBallDrop() {
  registerTicketAnchor(CABINET3, TICKET_LOC6);
  cleanup();
  system18.runTimeout(cleanup, 60);
  world15.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    if (e.target?.typeId !== CABINET3) return;
    const cab = e.target;
    const player = e.player;
    system18.run(() => {
      onInteract(cab, player);
    });
  });
  world15.afterEvents.entityHitEntity.subscribe((e) => {
    if (e.hitEntity.typeId !== CABINET3 || !(e.damagingEntity instanceof Player15)) return;
    onInteract(e.hitEntity, e.damagingEntity);
  });
}
// scripts/machines/claw/index.ts
import {
  world as world16,
  system as system19,
  Player as Player16,
  ItemStack as ItemStack6,
  InputButton as InputButton3,
  ButtonState as ButtonState3,
  EasingType as EasingType4,
  GameMode as GameMode3
} from "@minecraft/server";
var CABINET4 = "vol_arcade:claw_main";
var PLUSHIE = "vol_arcade:claw_plushie";
var GAME_ID6 = "claw";
var OWNER4 = "vol_arcade:owner";
var D_PX = "vol_arcade:px";
var D_PZ = "vol_arcade:pz";
var D_STOCKED = "vol_arcade:stocked";
var D_RESTOCK = "vol_arcade:restock_age";
var S_IDLE = 0;
var S_ARMING = 1;
var S_CONTROL = 2;
var S_RELEASED = 3;
var S_LOWERING = 4;
var S_RETURNING = 5;
var FIELD_MARGIN = 2;
var X_MIN = -23 + FIELD_MARGIN;
var X_MAX = 23 - FIELD_MARGIN;
var Z_MIN = -23 + FIELD_MARGIN;
var Z_MAX = 7 - FIELD_MARGIN;
var FLOOR_Y = 17;
var BACK_Z = Z_MAX;
var IDLE_X = -14;
var IDLE_Z = -15.5;
var HOLE_X_MAX = -6;
var HOLE_Z_MAX = -10;
var HOLE_MARGIN = 4;
var ARM_X = 0;
var DROP_Y = 17;
var STAND_Z = -44;
var CLAW_FOV = 90;
var FOV_EASE_IN = 0.5;
var FOV_EASE_OUT = 0.25;
var CLAW_YAW_OFFSET = 180;
var PLUSHIE_YAW_OFFSET = 0;
var LTW_X_SIGN = -1;
var SIGN_X = -1;
var SIGN_Z = 1;
var TICK7 = 2;
var CLAW_SPEED = 0.9;
var ARM_TICKS = 20;
var DOWN_TICKS = 12;
var CLASP_HOLD = 32;
var DROP_HOLD = 6;
var UP_TICKS = 44;
var SUCCESS_SWITCH = 84;
var RETURN_TICKS = 26;
var PROXIMITY5 = 6;
var GRAB_RADIUS = 3.5;
var NEAR_RADIUS = 6;
var NUDGE_RADIUS = 9;
var GRIP_WIN = "w";
var GRIP_RIG = "r";
var GRIP_BAG = [GRIP_WIN, GRIP_WIN, GRIP_RIG, GRIP_RIG, GRIP_RIG];
var D_GRIP_BAG = "vol_arcade:grip_bag";
var GRAB_NONE = 0;
var GRAB_SUCCESS = 1;
var GRAB_FAIL = 2;
var GRAB_NUDGE = 3;
var GRAB_NUDGE2 = 4;
var GRAB_INITIAL = 5;
var NUDGE_TICKS = 32;
var FAIL_TICKS = 88;
var UPRIGHT_POSES = [
  { pose: 0, dy: 0, hang: 2 },
  { pose: 1, dy: 0, hang: 2 },
  { pose: 2, dy: 0, hang: 2 }
];
var DEFAULT_POSES = [
  ...UPRIGHT_POSES,
  { pose: 3, dy: -2, hang: 4 },
  { pose: 4, dy: -2, hang: 4 },
  { pose: 5, dy: -2, hang: 4 }
];
var KIT_ITEM = "minecraft:bundle";
var KIT_BLOCKS = 6;
var KIT_CAPACITY = 64;
var KIT_POOL = [
  "vol_arcade:light_blue_neon_block",
  "vol_arcade:lime_neon_block",
  "vol_arcade:yellow_neon_block",
  "vol_arcade:red_neon_block",
  "vol_arcade:purple_neon_block",
  "vol_arcade:black_neon_block",
  "vol_arcade:animated_neon_block",
  "vol_arcade:light_blue_neon_rod",
  "vol_arcade:lime_neon_rod",
  "vol_arcade:yellow_neon_rod",
  "vol_arcade:red_neon_rod",
  "vol_arcade:purple_neon_rod",
  "vol_arcade:black_neon_rod",
  "vol_arcade:step",
  "vol_arcade:neon_carpet"
];
var D_KIT_BAG = "vol_arcade:kit_bag";
var PLUSHIE_KINDS = [
  { name: "Panda", scale: 0.5, carryScale: 0.5, item: "vol_arcade:plushie_panda", poses: DEFAULT_POSES },
  {
    name: "Alien Kitty",
    scale: 0.5,
    carryScale: 0.5,
    item: "vol_arcade:plushie_alien_kitty",
    // 6-8 sat ~1 unit high on the hook at hang 4 (the default guess for a non-upright pose); dialled to 3.
    poses: [...UPRIGHT_POSES, { pose: 6, dy: -1, hang: 3 }, { pose: 7, dy: -1, hang: 3 }, { pose: 8, dy: -1, hang: 3 }]
  },
  { name: "Allay", scale: 0.5, carryScale: 0.5, item: "vol_arcade:plushie_allay", poses: DEFAULT_POSES },
  {
    name: "Axolotl",
    scale: 0.5,
    carryScale: 0.5,
    item: "vol_arcade:plushie_axolotl",
    // Its own set: 0-2 need the deep dip despite being upright poses, so it can't share UPRIGHT_POSES.
    // 9 is the upside-down flop, authored at the same offset height as 7/8, so it starts on their hang.
    poses: [
      { pose: 0, dy: -2, hang: 4 },
      { pose: 1, dy: -2, hang: 4 },
      { pose: 2, dy: -2, hang: 4 },
      { pose: 7, dy: 0, hang: 2 },
      { pose: 8, dy: 0, hang: 2 },
      { pose: 9, dy: -2, hang: 4 }
    ]
  },
  {
    name: "Capybara",
    scale: 0.75,
    carryScale: 0.75,
    item: "vol_arcade:plushie_capybara",
    poses: [
      { pose: 0, dy: -2, hang: 7 },
      { pose: 1, dy: -2, hang: 7 },
      { pose: 2, dy: -2, hang: 7 },
      { pose: 9, dy: -2, hang: 7 },
      { pose: 10, dy: -2, hang: 7 }
    ]
  },
  {
    name: "Dolphin",
    scale: 0.75,
    carryScale: 0.75,
    item: "vol_arcade:plushie_dolphin",
    poses: [
      { pose: 0, dy: -2, hang: 7 },
      { pose: 1, dy: -2, hang: 7 },
      { pose: 2, dy: -2, hang: 7 },
      { pose: 9, dy: -2, hang: 7 },
      { pose: 10, dy: -2, hang: 7 }
    ]
  },
  {
    name: "Mushroom",
    scale: 0.5,
    carryScale: 0.5,
    item: "vol_arcade:plushie_mushroom",
    poses: [
      { pose: 0, dy: 2, hang: 0 },
      { pose: 1, dy: 2, hang: 0 },
      { pose: 2, dy: 2, hang: 0 },
      { pose: 3, dy: -3, hang: 5 },
      { pose: 4, dy: -3, hang: 5 },
      { pose: 5, dy: -3, hang: 5 }
    ]
  },
  { name: "Pink Kitty", scale: 0.5, carryScale: 0.5, item: "vol_arcade:plushie_pink_kitty", poses: DEFAULT_POSES },
  { name: "Sulfur Block", scale: 0.5, carryScale: 0.5, item: "vol_arcade:plushie_sulfur_block", poses: DEFAULT_POSES },
  // The Neon Block Kit is not a plushie: it's a bag that pays out a BUNDLE of decor blocks (see dispensePrize).
  // A bag has no back to lie on, so it only ever rests upright.
  {
    name: "Neon Block Kit",
    scale: 0.65,
    carryScale: 0.65,
    item: KIT_ITEM,
    poses: [
      { pose: 0, dy: 1, hang: 3 },
      { pose: 1, dy: 1, hang: 3 },
      { pose: 2, dy: 1, hang: 3 }
    ],
    blockKit: true
  }
];
function poseOf(kind, pose) {
  const rows = PLUSHIE_KINDS[kind]?.poses ?? DEFAULT_POSES;
  return rows.find((r) => r.pose === pose) ?? rows[0];
}
var PLUSHIE_TARGET = 15;
var PLUSHIE_GAP = 6;
var RESTOCK_TICKS = 12e3;
var FIELD_TICK = 100;
var CLAW_COST = 32;
var TICKET_DRAIN_PER_TICK = 4;
var sessions7 = new ActiveMap(TICK7, gameTick4);
var fields = /* @__PURE__ */ new Map();
var busyNotice4 = /* @__PURE__ */ new Map();
var lastMaintainTick = 0;
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function smooth(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}
function poseOffsetUnderClaw(s) {
  const field = fields.get(s.cabinetId);
  if (!field) return 0;
  let best;
  let bestD = Infinity;
  for (const p of field) {
    if (!isLive3(p.entity)) continue;
    const d = Math.hypot(p.px - s.clawX, p.pz - s.clawZ);
    if (d <= NEAR_RADIUS && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best ? poseOf(best.kind, best.pose).dy : 0;
}
function snapToStop(v, origin, lo, hi) {
  return clamp(origin + Math.round((v - origin) / CLAW_SPEED) * CLAW_SPEED, lo, hi);
}
function isLive3(e) {
  return !!e && (safe(() => e.isValid) ?? false);
}
function dist25(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z;
  return dx * dx + dz * dz;
}
function getCab3(s) {
  if (isLive3(s.cabEnt)) return s.cabEnt;
  s.cabEnt = safe(() => world16.getEntity(s.cabinetId));
  return s.cabEnt;
}
function getPlayer2(s) {
  if (safe(() => s.player?.isValid) === true) return s.player;
  const p = safe(() => world16.getEntity(s.playerId));
  s.player = p instanceof Player16 ? p : void 0;
  return s.player;
}
function localToWorld2(cab, lx, ly, lz) {
  const loc = safe(() => cab.location);
  if (!loc) return void 0;
  const yaw = ((safe(() => cab.getRotation().y) ?? 0) + CLAW_YAW_OFFSET) * (Math.PI / 180);
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const rx = LTW_X_SIGN * lx;
  return { x: loc.x + (c * rx - s * lz) / 16, y: loc.y + ly / 16, z: loc.z + (s * rx + c * lz) / 16 };
}
function pushClaw(cab, s) {
  setProp(cab, "vol_arcade:state", s.state);
  setProp(cab, "vol_arcade:claw_x", s.clawX);
  setProp(cab, "vol_arcade:claw_z", s.clawZ);
  setProp(cab, "vol_arcade:extend", s.extend);
  setProp(cab, "vol_arcade:grip", s.grip);
  setProp(cab, "vol_arcade:holding", s.holding);
  setProp(cab, "vol_arcade:hook_dy", s.hookDy);
}
function setJoystick(cab, jx, jz) {
  setProp(cab, "vol_arcade:joy_x", jx);
  setProp(cab, "vol_arcade:joy_z", jz);
}
function lockInput(player, locked) {
  arcadeSeat(player, "claw", locked);
}
function snapToFront(cab, player) {
  const pos = localToWorld2(cab, 0, 0, STAND_Z);
  const loc = safe(() => cab.location);
  if (!pos || !loc) return;
  const yaw = Math.atan2(-(loc.x - pos.x), loc.z - pos.z) * (180 / Math.PI);
  safe(() => player.teleport(pos, { rotation: { x: 0, y: yaw } }));
}
function showControls(player) {
  safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.claw.controls"))));
}
function setClawFov(player, on) {
  safe(
    () => player.camera.setFov(
      on ? { fov: CLAW_FOV, easeOptions: { easeTime: FOV_EASE_IN, easeType: EasingType4.InOutSine } } : { easeOptions: { easeTime: FOV_EASE_OUT, easeType: EasingType4.InOutSine } }
    )
  );
}
function enterControl(cab, s, player) {
  s.state = S_CONTROL;
  lockInput(player, true);
  snapToFront(cab, player);
  setClawFov(player, true);
  showControls(player);
}
function startSession4(cab, player, paid) {
  const s = {
    cabinetId: cab.id,
    cabEnt: cab,
    playerId: player.id,
    player,
    state: S_ARMING,
    clawX: IDLE_X,
    clawZ: IDLE_Z,
    extend: false,
    grip: false,
    phaseTick: currentTick(),
    fromX: IDLE_X,
    fromZ: IDLE_Z,
    holding: false,
    wonKit: false,
    acted: false,
    resulted: false,
    finalized: false,
    grabOutcome: GRAB_NONE,
    reacted: [],
    autonomous: false,
    paid,
    motorOn: false,
    motorNextTick: 0,
    hookTarget: 0,
    hookDy: 0,
    hookSustain: false,
    test: false
  };
  sessions7.set(cab.id, s);
  pushClaw(cab, s);
  setJoystick(cab, 0, 0);
  showFirstPlayTip(player);
  safe(() => cab.dimension.playSound("vol_arcade.claw.insert", cab.location));
}
var MOTOR_LOOP_TICKS = 12;
function clawSound(cab, id) {
  safe(() => cab.dimension.playSound(id, cab.location));
}
function tickMotor(cab, s, moving, now) {
  if (moving) {
    if (!s.motorOn) {
      s.motorOn = true;
      s.motorNextTick = now + MOTOR_LOOP_TICKS;
      clawSound(cab, "vol_arcade.claw.motor_start");
    } else if (now >= s.motorNextTick) {
      s.motorNextTick = now + MOTOR_LOOP_TICKS;
      clawSound(cab, "vol_arcade.claw.motor_loop");
    }
  } else if (s.motorOn) {
    s.motorOn = false;
    clawSound(cab, "vol_arcade.claw.motor_end");
  }
}
function endSession(s) {
  resetGrabTarget(s);
  const player = getPlayer2(s);
  if (player) {
    lockInput(player, false);
    setClawFov(player, false);
  }
  const cab = getCab3(s);
  if (cab) {
    if (s.motorOn) {
      s.motorOn = false;
      clawSound(cab, "vol_arcade.claw.motor_end");
    }
    s.state = S_IDLE;
    s.extend = false;
    s.grip = false;
    s.holding = false;
    s.hookDy = 0;
    s.clawX = IDLE_X;
    s.clawZ = IDLE_Z;
    pushClaw(cab, s);
    setJoystick(cab, 0, 0);
  }
  sessions7.delete(s.cabinetId);
  if (s.test) onTestCaseDone(s);
}
function startGrab(s) {
  s.grabTarget = void 0;
  s.grabOutcome = GRAB_NONE;
  s.reacted = [];
  const field = fields.get(s.cabinetId);
  if (!field) return;
  const inRange = [];
  for (const p of field) {
    if (!isLive3(p.entity)) continue;
    const d = Math.hypot(p.px - s.clawX, p.pz - s.clawZ);
    if (d <= NUDGE_RADIUS) inRange.push({ p, d });
  }
  if (inRange.length === 0) return;
  inRange.sort((a, b) => a.d - b.d);
  const nearest = inRange[0];
  if (nearest.d <= NEAR_RADIUS) {
    s.grabTarget = nearest.p;
    if (nearest.d <= GRAB_RADIUS) {
      const player = s.test ? void 0 : getPlayer2(s);
      const gripped = s.test || (player ? drawGrip(player) : false);
      s.grabOutcome = gripped ? GRAB_SUCCESS : GRAB_FAIL;
    } else {
      s.grabOutcome = GRAB_FAIL;
    }
    setProp(nearest.p.entity, "vol_arcade:grab", GRAB_INITIAL);
    s.reacted.push(nearest.p);
  }
  for (const { p } of inRange) {
    if (p === s.grabTarget) continue;
    const nudge = Math.random() < 0.5 ? GRAB_NUDGE : GRAB_NUDGE2;
    setProp(p.entity, "vol_arcade:grab", nudge);
    scheduleReset(p.entity, nudge, NUDGE_TICKS);
    s.reacted.push(p);
  }
}
function scheduleReset(entity, expected, ticks) {
  system19.runTimeout(() => {
    if (isLive3(entity) && safe(() => entity.getProperty("vol_arcade:grab")) === expected) {
      setProp(entity, "vol_arcade:grab", GRAB_NONE);
    }
  }, ticks);
}
function playResult(s) {
  if (s.grabTarget && s.grabOutcome !== GRAB_NONE && isLive3(s.grabTarget.entity)) {
    setProp(s.grabTarget.entity, "vol_arcade:grab", s.grabOutcome);
    if (s.grabOutcome === GRAB_FAIL) scheduleReset(s.grabTarget.entity, GRAB_FAIL, FAIL_TICKS);
  }
  if (s.grabOutcome === GRAB_FAIL) {
    const cab = getCab3(s);
    if (cab) clawSound(cab, "vol_arcade.claw.miss");
  }
}
function finalizeGrab(s) {
  if (s.grabOutcome !== GRAB_SUCCESS || !s.grabTarget) return;
  const cab = getCab3(s);
  if (cab) {
    setProp(cab, "vol_arcade:carry_kind", s.grabTarget.kind);
    setProp(cab, "vol_arcade:carry_pose", s.grabTarget.pose);
    setProp(cab, "vol_arcade:carry_scale", PLUSHIE_KINDS[s.grabTarget.kind].carryScale);
    setProp(cab, "vol_arcade:carry_hang", poseOf(s.grabTarget.kind, s.grabTarget.pose).hang);
  }
  const field = fields.get(s.cabinetId);
  safe(() => s.grabTarget.entity.remove());
  if (field) {
    const i = field.indexOf(s.grabTarget);
    if (i >= 0) field.splice(i, 1);
  }
  s.holding = true;
  s.won = PLUSHIE_KINDS[s.grabTarget.kind].item;
  s.wonKit = PLUSHIE_KINDS[s.grabTarget.kind].blockKit === true;
}
function resetGrabTarget(s) {
  for (const p of s.reacted) {
    if (isLive3(p.entity)) setProp(p.entity, "vol_arcade:grab", GRAB_NONE);
  }
  s.reacted = [];
  s.grabTarget = void 0;
  s.grabOutcome = GRAB_NONE;
}
function drawFromBag(player, prop, refill, valid) {
  const raw2 = safe(() => player.getDynamicProperty(prop));
  let bag = typeof raw2 === "string" && raw2.length > 0 ? raw2.split(",").filter(valid) : [];
  if (bag.length === 0) bag = refill();
  const i = Math.floor(Math.random() * bag.length);
  const pick = bag[i];
  bag.splice(i, 1);
  safe(() => player.setDynamicProperty(prop, bag.join(",")));
  return pick;
}
function drawGrip(player) {
  const isOutcome = (x) => x === GRIP_WIN || x === GRIP_RIG;
  return drawFromBag(player, D_GRIP_BAG, () => [...GRIP_BAG], isOutcome) === GRIP_WIN;
}
function takeFromBag(player, n) {
  const drawn = [];
  const want = Math.min(n, KIT_POOL.length);
  const inPool = (id) => KIT_POOL.includes(id);
  while (drawn.length < want) {
    drawn.push(drawFromBag(player, D_KIT_BAG, () => KIT_POOL.filter((id) => !drawn.includes(id)), inPool));
  }
  return drawn;
}
function splitEvenly(total, parts) {
  const base = Math.floor(total / parts);
  const extra = total % parts;
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0));
}
function planBlockKit(player, capacity) {
  const blocks = player ? takeFromBag(player, KIT_BLOCKS) : KIT_POOL.slice(0, KIT_BLOCKS);
  const amounts = splitEvenly(capacity, blocks.length);
  return blocks.map((id, i) => ({ id, amount: amounts[i] }));
}
function buildBlockKit(player) {
  const bundle = safe(() => new ItemStack6(KIT_ITEM, 1));
  if (!bundle) return void 0;
  const container = safe(() => bundle.getComponent("minecraft:inventory")?.container);
  if (!container) return void 0;
  const capacity = safe(() => container.containerRules?.weightLimit) ?? KIT_CAPACITY;
  let packed = 0;
  for (const { id, amount } of planBlockKit(player, capacity)) {
    if (amount <= 0) continue;
    const added = safe(() => {
      container.addItem(new ItemStack6(id, amount));
      return true;
    });
    if (!added) break;
    packed++;
  }
  return packed > 0 ? bundle : void 0;
}
function dispensePrize(s, cab) {
  if (!s.holding || !s.won) return;
  const wonId = s.won;
  const wonKit = s.wonKit;
  s.holding = false;
  s.won = void 0;
  s.wonKit = false;
  const w = localToWorld2(cab, IDLE_X, DROP_Y, IDLE_Z);
  const player = s.test ? void 0 : getPlayer2(s);
  if (w && (!s.test || TEST_DROP_PRIZE || wonKit)) {
    const prize = wonKit ? buildBlockKit(player) : safe(() => new ItemStack6(wonId, 1));
    if (prize) safe(() => cab.dimension.spawnItem(prize, w));
    else if (wonKit) {
      for (const { id, amount } of planBlockKit(player, KIT_CAPACITY)) {
        safe(() => cab.dimension.spawnItem(new ItemStack6(id, amount), w));
      }
    }
  }
  setProp(cab, "vol_arcade:dispense", true);
  system19.runTimeout(() => setProp(cab, "vol_arcade:dispense", false), 4);
  clawSound(cab, "vol_arcade.claw.chute");
  if (player) {
    const won = getHighscore(GAME_ID6, player) + 1;
    commitHighscore(GAME_ID6, player, won);
  }
}
function gameTick4() {
  if (sessions7.size === 0) return;
  const now = currentTick();
  for (const [, s] of [...sessions7]) {
    const cab = getCab3(s);
    if (!cab) {
      sessions7.delete(s.cabinetId);
      continue;
    }
    const player = getPlayer2(s);
    const inRange = !!player && dist25(player.location, cab.location) <= PROXIMITY5 * PROXIMITY5;
    if (!inRange && !s.autonomous) {
      const prizeCommitted = s.holding || s.grabOutcome === GRAB_SUCCESS;
      if (!prizeCommitted) {
        endSession(s);
        continue;
      }
      s.autonomous = true;
      if (player) {
        lockInput(player, false);
        setClawFov(player, false);
      }
    }
    let moving = false;
    switch (s.state) {
      // ARMING / CONTROL are DRIVING states: only reachable in-range (a prize is only committed in the
      // headless LOWERING/RETURNING states), so `player` is guaranteed present here — the block above ended
      // the session otherwise.
      case S_ARMING: {
        if (!player && !s.test) break;
        const toX = s.test ? TEST_X : ARM_X;
        const toZ = s.test ? TEST_Z : BACK_Z;
        const t = clamp((now - s.phaseTick) / ARM_TICKS, 0, 1);
        s.clawX = s.fromX + (toX - s.fromX) * t;
        s.clawZ = s.fromZ + (toZ - s.fromZ) * t;
        moving = t < 1;
        if (t >= 1) {
          if (s.test) beginLower(cab, s);
          else if (player) enterControl(cab, s, player);
        }
        break;
      }
      case S_CONTROL: {
        if (!player) break;
        const mv = safe(() => player.inputInfo.getMovementVector()) ?? { x: 0, y: 0 };
        s.clawX = clamp(s.clawX + mv.x * CLAW_SPEED * SIGN_X, X_MIN, X_MAX);
        s.clawZ = clamp(s.clawZ + mv.y * CLAW_SPEED * SIGN_Z, Z_MIN, Z_MAX);
        setJoystick(cab, mv.x, -mv.y);
        showControls(player);
        moving = Math.hypot(mv.x, mv.y) > 0.05;
        break;
      }
      case S_RELEASED:
        break;
      // claw frozen; player walks around
      case S_LOWERING: {
        const t = now - s.phaseTick;
        s.extend = t < DOWN_TICKS + CLASP_HOLD;
        s.grip = t >= DOWN_TICKS;
        if (t <= DOWN_TICKS) s.hookDy = s.hookTarget * smooth(t / DOWN_TICKS);
        else if (t <= DOWN_TICKS + CLASP_HOLD) s.hookDy = s.hookTarget;
        else if (s.grabOutcome === GRAB_SUCCESS) s.hookDy = s.hookTarget;
        else s.hookDy = s.hookTarget * smooth(1 - (t - DOWN_TICKS - CLASP_HOLD) / UP_TICKS);
        if (t >= DOWN_TICKS && !s.acted) {
          startGrab(s);
          clawSound(cab, "vol_arcade.claw.clasp");
          s.acted = true;
        }
        if (t >= DOWN_TICKS + CLASP_HOLD && !s.resulted) {
          playResult(s);
          clawSound(cab, "vol_arcade.claw.ascend");
          s.resulted = true;
        }
        if (t >= SUCCESS_SWITCH && !s.finalized) {
          finalizeGrab(s);
          s.finalized = true;
        }
        if (t >= DOWN_TICKS + CLASP_HOLD + UP_TICKS) {
          s.hookSustain = s.holding;
          s.grabTarget = void 0;
          s.grabOutcome = GRAB_NONE;
          s.reacted = [];
          s.state = S_RETURNING;
          s.phaseTick = now;
          s.fromX = s.clawX;
          s.fromZ = s.clawZ;
          s.acted = false;
          s.resulted = false;
          s.finalized = false;
        }
        break;
      }
      case S_RETURNING: {
        const t = now - s.phaseTick;
        if (t < RETURN_TICKS) {
          const k = t / RETURN_TICKS;
          s.clawX = s.fromX + (IDLE_X - s.fromX) * k;
          s.clawZ = s.fromZ + (IDLE_Z - s.fromZ) * k;
          s.grip = true;
          moving = true;
          if (s.hookSustain) s.hookDy = s.hookTarget;
          break;
        }
        const dt = t - RETURN_TICKS;
        s.extend = dt < DOWN_TICKS + DROP_HOLD;
        s.grip = dt < DOWN_TICKS;
        if (s.hookSustain) s.hookDy = dt < DOWN_TICKS ? s.hookTarget * smooth(1 - dt / DOWN_TICKS) : 0;
        if (dt >= DOWN_TICKS && !s.acted) {
          if(s.paid || !cab.getDynamicProperty("vol_arcade:hope101"))dispensePrize(s, cab);
          clawSound(cab, "vol_arcade.claw.unclasp");
          s.acted = true;
        }
        if (dt >= DOWN_TICKS + DROP_HOLD && !s.resulted) {
          clawSound(cab, "vol_arcade.claw.ascend");
          s.resulted = true;
        }
        if (dt >= DOWN_TICKS + DROP_HOLD + UP_TICKS) {
          if(inRange){
            const completed=endHopePlay(player,cab);
            // A free round can win a real prize once its lesson has committed.
            if(completed&&!s.paid&&!isTrial(player))dispensePrize(s,cab);
          }
          endSession(s);
          continue;
        }
        break;
      }
    }
    tickMotor(cab, s, moving, now);
    if (s.state !== S_CONTROL) setJoystick(cab, 0, 0);
    pushClaw(cab, s);
  }
}
function overDropHole(px, pz) {
  return px < HOLE_X_MAX + HOLE_MARGIN && pz < HOLE_Z_MAX + HOLE_MARGIN;
}
function tooClose(px, pz, field) {
  for (const p of field) {
    if (!isLive3(p.entity)) continue;
    if (Math.hypot(p.px - px, p.pz - pz) < PLUSHIE_GAP) return true;
  }
  return false;
}
function pickKind(field) {
  const counts = PLUSHIE_KINDS.map(() => 0);
  for (const p of field) {
    if (!isLive3(p.entity)) continue;
    if (p.kind >= 0 && p.kind < counts.length) counts[p.kind]++;
  }
  let min = counts[0];
  for (const c of counts) if (c < min) min = c;
  const pool = [];
  for (let i = 0; i < counts.length; i++) if (counts[i] === min) pool.push(i);
  return pool[Math.floor(Math.random() * pool.length)];
}
function placePlushie(cab, field, px, pz, forcePose, forceKind) {
  const w = localToWorld2(cab, px, FLOOR_Y, pz);
  if (!w) return;
  const yaw = (safe(() => cab.getRotation().y) ?? 0) + PLUSHIE_YAW_OFFSET;
  const e = safe(() => cab.dimension.spawnEntity(PLUSHIE, w, { initialRotation: yaw }));
  if (!e) return;
  safe(() => e.setDynamicProperty(OWNER4, cab.id));
  safe(() => e.setDynamicProperty(D_PX, px));
  safe(() => e.setDynamicProperty(D_PZ, pz));
  const kind = forceKind ?? pickKind(field);
  const rows = PLUSHIE_KINDS[kind].poses;
  const pose = forcePose ?? rows[Math.floor(Math.random() * rows.length)].pose;
  setProp(e, "vol_arcade:pose", pose);
  setProp(e, "vol_arcade:kind", kind);
  setProp(e, "vol_arcade:scale", PLUSHIE_KINDS[kind].scale);
  field.push({ entity: e, px, pz, pose, kind });
}
function spawnPlushie(cab, field) {
  let px = 0, pz = 0, clear = false;
  for (let i = 0; i < 40 && !clear; i++) {
    px = snapToStop(X_MIN + Math.random() * (X_MAX - X_MIN), ARM_X, X_MIN, X_MAX);
    pz = snapToStop(Z_MIN + Math.random() * (Z_MAX - Z_MIN), BACK_Z, Z_MIN, Z_MAX);
    clear = !overDropHole(px, pz) && !tooClose(px, pz, field);
  }
  if (!clear) return;
  placePlushie(cab, field, px, pz);
}
function fillToTarget(cab, field) {
  let guard = 0;
  while (field.length < PLUSHIE_TARGET && guard++ < PLUSHIE_TARGET * 6) spawnPlushie(cab, field);
}
function readFieldPlushie(e) {
  const px = safe(() => e.getDynamicProperty(D_PX));
  const pz = safe(() => e.getDynamicProperty(D_PZ));
  const pose = safe(() => e.getProperty("vol_arcade:pose"));
  const kind = safe(() => e.getProperty("vol_arcade:kind"));
  return {
    entity: e,
    px: typeof px === "number" ? px : 0,
    pz: typeof pz === "number" ? pz : 0,
    pose: typeof pose === "number" ? pose : 0,
    kind: typeof kind === "number" ? kind : 0
  };
}
var fieldsDirty = true;
var cabCache = [];
const clawCabinets = new ActiveMap(FIELD_TICK, maintainFields);
function maintainFields() {
  const now = currentTick();
  const delta = Math.max(0, Math.min(now - lastMaintainTick, FIELD_TICK * 2));
  lastMaintainTick = now;
  if (fieldsDirty || cabCache.some((c) => !isLive3(c))) {
    fieldsDirty = false;
    for (const [id,cab] of clawCabinets) if (!isLive3(cab)) forgetMachine(id);
    cabCache = Array.from(clawCabinets.values());
    if (cabCache.length === 0) return;
    const owned2 = /* @__PURE__ */ new Map();
    for (const e of findEntities({ type: PLUSHIE })) {
      if (!isLive3(e)) continue;
      const owner = safe(() => e.getDynamicProperty(OWNER4));
      if (typeof owner !== "string") continue;
      (owned2.get(owner) ?? owned2.set(owner, []).get(owner)).push(e);
    }
    for (const cab of cabCache) {
      const entities = owned2.get(cab.id) ?? [];
      const liveIds = new Set(entities.map((e) => e.id));
      const field = (fields.get(cab.id) ?? []).filter((p) => isLive3(p.entity) && liveIds.has(safe(() => p.entity.id)));
      const known = new Set(field.map((p) => safe(() => p.entity.id)));
      for (const e of entities) if (!known.has(e.id)) field.push(readFieldPlushie(e));
      fields.set(cab.id, field);
    }
  }
  for (const cab of cabCache) {
    if (testRun?.cabinetId === cab.id) continue;
    const field = fields.get(cab.id) ?? [];
    for (let i = field.length - 1; i >= 0; i--) if (!isLive3(field[i].entity)) field.splice(i, 1);
    fields.set(cab.id, field);
    if (safe(() => cab.getDynamicProperty(D_STOCKED)) !== true) {
      fillToTarget(cab, field);
      safe(() => cab.setDynamicProperty(D_STOCKED, true));
      safe(() => cab.setDynamicProperty(D_RESTOCK, 0));
      continue;
    }
    if (field.length < PLUSHIE_TARGET) {
      const raw2 = safe(() => cab.getDynamicProperty(D_RESTOCK));
      let age = (typeof raw2 === "number" ? raw2 : 0) + delta;
      if (age >= RESTOCK_TICKS) {
        spawnPlushie(cab, field);
        age = 0;
      }
      safe(() => cab.setDynamicProperty(D_RESTOCK, age));
    } else if (safe(() => cab.getDynamicProperty(D_RESTOCK)) !== 0) {
      safe(() => cab.setDynamicProperty(D_RESTOCK, 0));
    }
  }
}
function stockClawField(ctx) {
  const cab = ctx.cabinet;
  fieldsDirty = true;
  const standing = safe(() => cab.dimension.getEntities({ type: PLUSHIE, location: cab.location, maxDistance: 8 })) ?? [];
  const stockedHere = standing.some((e) => safe(() => e.getDynamicProperty(OWNER4)) === cab.id);
  if (stockedHere && safe(() => cab.getDynamicProperty(D_STOCKED)) === true) return;
  const field = [];
  fillToTarget(cab, field);
  fields.set(cab.id, field);
  safe(() => cab.setDynamicProperty(D_STOCKED, true));
  safe(() => cab.setDynamicProperty(D_RESTOCK, 0));
}
function destroyClawField(ctx) {
  const id = safe(() => ctx.cabinet.id);
  if (!id) return;
  for (const p of fields.get(id) ?? []) safe(() => p.entity.remove());
  for (const e of findEntities({ type: PLUSHIE })) {
    if (safe(() => e.getDynamicProperty(OWNER4)) === id) safe(() => e.remove());
  }
  fields.delete(id);
  fieldsDirty = true;
  const s = sessions7.get(id);
  if (s) endSession(s);
}
function beginLower(cab, s) {
  s.state = S_LOWERING;
  s.phaseTick = currentTick();
  s.acted = false;
  s.hookTarget = poseOffsetUnderClaw(s);
  clawSound(cab, "vol_arcade.claw.descend");
  setJoystick(cab, 0, 0);
}
function onInteract2(cab, player) {
  if (player.isSneaking && handleSneakModify(cab, player)) return;
  let s = sessions7.get(cab.id);
  if (!s) {
    const guest=freeHopePlay(player,cab);
    if (!guest && !trySpendTickets(player, CLAW_COST, "抓娃娃机")) return;
    startSession4(cab, player, guest?0:CLAW_COST);
    return;
  }
  if (s.playerId !== player.id) {
    const last = busyNotice4.get(player.id) ?? -1e3;
    if (currentTick() - last >= 20) {
      busyNotice4.set(player.id, currentTick());
      const owner = getPlayer2(s);
      safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "其他玩家"))));
      safe(() => player.playSound("vol_arcade.busy"));
    }
    return;
  }
  if (s.state === S_CONTROL) {
    lockInput(player, false);
    setClawFov(player, false);
    beginLower(cab, s);
  } else if (s.state === S_RELEASED) {
    enterControl(cab, s, player);
  }
}
function beginTicketDrain(cabId, player) {
  let remaining = CLAW_COST;
  const step = () => {
    const s = sessions7.get(cabId);
    if (!s || s.playerId !== player.id) return;
    const removed = spendHeld(player, Math.min(TICKET_DRAIN_PER_TICK, remaining));
    if (removed > 0) {
      s.paid += removed;
      remaining -= removed;
      safe(() => player.playSound("random.pop", { pitch: 1.2 }));
    }
    if (remaining > 0 && removed > 0) system19.runTimeout(step, 1);
  };
  step();
}
function onSneak(player) {
  for (const [, s] of sessions7) {
    if (s.playerId !== player.id) continue;
    if (s.state === S_CONTROL) {
      s.state = S_RELEASED;
      lockInput(player, false);
      setClawFov(player, false);
      safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.claw.released"))));
      const cab = getCab3(s);
      if (cab) setJoystick(cab, 0, 0);
    }
    return;
  }
}
var TEST_X = 0;
var TEST_Z = -4;
var TEST_GAP = 20;
var TEST_DROP_PRIZE = false;
var testRun;
function testSay(msg) {
  const p = testRun?.playerId ? safe(() => world16.getEntity(testRun.playerId)) : void 0;
  if (p instanceof Player16) safe(() => p.sendMessage(__i18n.M(msg)));
  else safe(() => world16.sendMessage(__i18n.M(msg)));
}
function clearField(cab) {
  for (const p of fields.get(cab.id) ?? []) safe(() => p.entity.remove());
  for (const e of findEntities({ type: PLUSHIE })) {
    if (safe(() => e.getDynamicProperty(OWNER4)) === cab.id) safe(() => e.remove());
  }
  const field = [];
  fields.set(cab.id, field);
  return field;
}
function findCabinet(player) {
  const cabs = findEntities({ type: CABINET4 });
  if (cabs.length === 0 || !player) return cabs[0];
  let best = cabs[0];
  let bestD = Infinity;
  for (const c of cabs) {
    const d = safe(() => dist25(player.location, c.location)) ?? Infinity;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}
function runTestCase() {
  const run = testRun;
  if (!run) return;
  const cab = safe(() => world16.getEntity(run.cabinetId));
  if (!isLive3(cab)) {
    testSay("\xA7c[claw test] cabinet is gone \u2014 aborting.");
    testRun = void 0;
    return;
  }
  if (run.index >= run.queue.length) {
    finishTest(cab);
    return;
  }
  const { kind, pose } = run.queue[run.index];
  const k = PLUSHIE_KINDS[kind];
  const row = poseOf(kind, pose);
  testSay(
    `\xA7d[claw test] \xA7f${k.name} \xA78(kind ${kind}) \xA77pose \xA7f${pose} \xA77scale \xA7f${k.scale} \xA77carry \xA7f${k.carryScale} \xA77dy \xA7f${row.dy} \xA77hang \xA7f${row.hang} \xA78[${run.index + 1}/${run.queue.length}]`
  );
  const field = clearField(cab);
  placePlushie(cab, field, TEST_X, TEST_Z, pose, kind);
  const s = {
    cabinetId: cab.id,
    cabEnt: cab,
    playerId: "",
    // no driver — the harness never touches the caller's input, FOV, or leaderboard
    state: S_ARMING,
    clawX: IDLE_X,
    clawZ: IDLE_Z,
    extend: false,
    grip: false,
    phaseTick: currentTick(),
    fromX: IDLE_X,
    fromZ: IDLE_Z,
    holding: false,
    wonKit: false,
    acted: false,
    resulted: false,
    finalized: false,
    grabOutcome: GRAB_NONE,
    reacted: [],
    autonomous: true,
    // runs to completion without a nearby player
    paid: 0,
    motorOn: false,
    motorNextTick: 0,
    hookTarget: 0,
    hookDy: 0,
    hookSustain: false,
    test: true
  };
  sessions7.set(cab.id, s);
  pushClaw(cab, s);
  setJoystick(cab, 0, 0);
}
function onTestCaseDone(s) {
  if (!testRun || testRun.cabinetId !== s.cabinetId) return;
  testRun.index++;
  system19.runTimeout(runTestCase, TEST_GAP);
}
function finishTest(cab) {
  const done = testRun?.index ?? 0;
  const total = testRun?.queue.length ?? 0;
  const field = clearField(cab);
  fillToTarget(cab, field);
  safe(() => cab.setDynamicProperty(D_STOCKED, true));
  safe(() => cab.setDynamicProperty(D_RESTOCK, 0));
  testSay(`\xA7a[claw test] finished \u2014 ${done}/${total} case(s) run, field restocked to ${field.length}.`);
  testRun = void 0;
}
function resolveKind(arg) {
  const n = Number(arg);
  if (Number.isInteger(n) && n >= 0 && n < PLUSHIE_KINDS.length) return n;
  const needle = arg.replace(/[\s_]/g, "").toLowerCase();
  return PLUSHIE_KINDS.findIndex((k) => k.name.replace(/\s/g, "").toLowerCase().includes(needle));
}
function onKitTestCommand(player, message) {
  const say = (m) => {
    if (player) safe(() => player.sendMessage(__i18n.M(m)));
    else safe(() => world16.sendMessage(__i18n.M(m)));
  };
  if (!player) return say("\xA7c[kit test] run this as a player.");
  const arg = message.trim().split(/\s+/)[0] ?? "";
  if (arg.toLowerCase() === "reset") {
    safe(() => player.setDynamicProperty(D_KIT_BAG, void 0));
    return say("\xA7e[kit test] your bag was emptied, the next kit starts a fresh shuffle.");
  }
  const n = arg.length > 0 ? Number(arg) : 5;
  if (!Number.isInteger(n) || n < 1 || n > 32) return say("\xA7c[kit test] count must be 1-32.");
  const short = (id) => id.replace("vol_arcade:", "").replace(/_/g, " ");
  for (let i = 0; i < n; i++) {
    const kit = buildBlockKit(player);
    const contents = kit ? readKitContents(kit) : [];
    if (kit) safe(() => player.dimension.spawnItem(kit, player.location));
    const line = contents.map((c) => `${short(c.id)} \xA78x${c.amount}\xA77`).join(", ");
    say(`\xA7d[kit test] \xA7f${i + 1}/${n} \xA77${line || "\xA7cempty (the bundle refused every stack)"}`);
  }
  const raw2 = safe(() => player.getDynamicProperty(D_KIT_BAG));
  const left = typeof raw2 === "string" && raw2.length > 0 ? raw2.split(",").length : 0;
  say(`\xA78[kit test] ${left} of ${KIT_POOL.length} blocks left in your bag before it reshuffles.`);
}
function readKitContents(kit) {
  const c = safe(() => kit.getComponent("minecraft:inventory")?.container);
  if (!c) return [];
  const out = [];
  for (let i = 0; i < c.size; i++) {
    const it = safe(() => c.getItem(i));
    if (it) out.push({ id: it.typeId, amount: it.amount });
  }
  return out;
}
function onTestCommand(player, message) {
  const say = (m) => {
    if (player) safe(() => player.sendMessage(__i18n.M(m)));
    else safe(() => world16.sendMessage(__i18n.M(m)));
  };
  const args = message.split(/\s+/).filter((a) => a.length > 0);
  if (args[0]?.toLowerCase() === "stop") {
    const run = testRun;
    if (!run) return say("\xA77[claw test] nothing running.");
    const cab2 = safe(() => world16.getEntity(run.cabinetId));
    const s = sessions7.get(run.cabinetId);
    if (s) {
      s.test = false;
      endSession(s);
    }
    if (isLive3(cab2)) finishTest(cab2);
    else testRun = void 0;
    return;
  }
  if (testRun) return say("\xA7c[claw test] already running \u2014 `/scriptevent vol_arcade:clawtest stop` first.");
  const cab = findCabinet(player);
  if (!cab) return say("\xA7c[claw test] no claw machine loaded.");
  if (sessions7.has(cab.id)) return say("\xA7c[claw test] that machine is mid-game \u2014 try again when it's idle.");
  const roster = args[0]?.toLowerCase() === "all";
  const kinds = roster || args.length === 0 ? PLUSHIE_KINDS.map((_, i) => i) : [];
  if (!roster && args.length >= 1) {
    const k = resolveKind(args[0]);
    if (k < 0) return say(`\xA7c[claw test] unknown plushie "${args[0]}".`);
    kinds.push(k);
  }
  const queue = [];
  for (const k of kinds) {
    const rows = PLUSHIE_KINDS[k].poses;
    if (roster) {
      const slot = args.length >= 2 ? Number(args[1]) : 0;
      if (!Number.isInteger(slot) || slot < 0) return say("\xA7c[claw test] pose slot must be 0 or higher.");
      queue.push({ kind: k, pose: rows[Math.min(slot, rows.length - 1)].pose });
    } else if (args.length >= 2) {
      const p = Number(args[1]);
      if (!rows.some((r) => r.pose === p)) {
        return say(`\xA7c[claw test] ${PLUSHIE_KINDS[k].name} uses poses ${rows.map((r) => r.pose).join(", ")}.`);
      }
      queue.push({ kind: k, pose: p });
    } else {
      for (const r of rows) queue.push({ kind: k, pose: r.pose });
    }
  }
  const perCase = ARM_TICKS + DOWN_TICKS + CLASP_HOLD + UP_TICKS + RETURN_TICKS + DOWN_TICKS + DROP_HOLD + UP_TICKS + TEST_GAP;
  const mins = Math.round(queue.length * perCase / 20 / 6) / 10;
  testRun = { cabinetId: cab.id, playerId: player?.id, queue, index: 0 };
  testSay(`\xA7d[claw test] \xA7f${queue.length} case(s) \xA77(~${mins} min) \u2014 stock cleared, forced wins.`);
  runTestCase();
}
function cleanup2() {
  for (const [, s] of [...sessions7]) {
    const player = getPlayer2(s);
    if (player) lockInput(player, false);
  }
  sessions7.clear();
  fields.clear();
}
function initClaw() {
  cleanup2();
  lastMaintainTick = currentTick();
  system19.runTimeout(maintainFields, 40);
  world16.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    if (e.target?.typeId !== CABINET4) return;
    const cab = e.target;
    const player = e.player;
    system19.run(() => onInteract2(cab, player));
  });
  world16.afterEvents.playerButtonInput.subscribe((e) => {
    if (e.button === InputButton3.Sneak && e.newButtonState === ButtonState3.Pressed) onSneak(e.player);
  });
  world16.afterEvents.entityLoad.subscribe((e) => {
    const t = safe(() => e.entity.typeId);
    if (t === CABINET4 || t === PLUSHIE) fieldsDirty = true;
  });
}
// scripts/machines/memory/index.ts
import {
  world as world17,
  system as system20,
  Player as Player17,
  InputButton as InputButton4,
  ButtonState as ButtonState4
} from "@minecraft/server";
var CABINET5 = "vol_arcade:memory_main";
var BUTTON = "vol_arcade:memory_button";
var BUTTON_FRONT = "vol_arcade:memory_button_front";
var STARTER = "vol_arcade:memory_starter";
var GAME_ID7 = "memory";
function isButton(id) {
  return id === BUTTON || id === BUTTON_FRONT;
}
var P_STATE2 = "vol_arcade:state";
var P_FLASH2 = "vol_arcade:flash";
var P_PRESS = "vol_arcade:press";
var P_STRIKES2 = "vol_arcade:strikes";
var P_RAISED = "vol_arcade:raised";
var P_SLOT = ["vol_arcade:slot_red", "vol_arcade:slot_blue", "vol_arcade:slot_green", "vol_arcade:slot_yellow"];
var OWNER5 = "vol_arcade:owner";
var COLOR = "vol_arcade:color";
var SLOT = "vol_arcade:slot";
var BTN_LOCAL = [
  { x: 3.25, y: 16.5, z: 3.475 },
  // slot 0 (red home)
  { x: 4.5, y: 16.5, z: -3.525 },
  // slot 1 (blue home)
  { x: -4.5, y: 16.5, z: -3.525 },
  // slot 2 (green home)
  { x: -3.25, y: 16.5, z: 3.475 }
  // slot 3 (yellow home)
];
var BTN_YAW_OFFSET = 180;
var LTW_X_SIGN2 = -1;
var FRONT_Z_SIGN = -1;
var MIN_LEN = 2;
var STRIKES_MAX = 3;
var COLORS = 4;
var SHOW_LEAD = 16;
var LEVEL_PAUSE = 30;
var GAME_OVER_TICKS3 = 70;
var TICKET_LOC7 = { x: 0, y: 11, z: -8, item: { x: 0, y: 10, z: -10 } };
var PRESS_PULSE = 4;
var MAINT_TICK = 20;
var PROXIMITY6 = 6;
var SEAT_LOCAL2 = { x: 0, y: 0, z: -16 };
var SEAT_PITCH2 = 30;
function flashOnTicks(level) {
  return Math.max(4, 8 - level);
}
function flashGapTicks(level) {
  return Math.max(3, 6 - level);
}
var sessions8 = new ActiveMap(MAINT_TICK, maintain);
var busyNotice5 = /* @__PURE__ */ new Map();
function isLive4(e) {
  return !!e && (safe(() => e.isValid) ?? false);
}
function dist26(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z;
  return dx * dx + dz * dz;
}
function setTopBarrier(cab, present2) {
  const l = safe(() => cab.location);
  if (!l) return;
  const pos = { x: Math.floor(l.x), y: Math.floor(l.y) + 1, z: Math.floor(l.z) };
  const b = safe(() => cab.dimension.getBlock(pos));
  const tid = safe(() => b?.typeId);
  if (present2 && tid === "minecraft:air") safe(() => b?.setType("minecraft:barrier"));
  else if (!present2 && tid === "minecraft:barrier") safe(() => b?.setType("minecraft:air"));
}
function removeStarter(cab) {
  for (const e of findEntities({ type: STARTER })) {
    if (safe(() => e.getDynamicProperty(OWNER5)) === cab.id) safe(() => e.remove());
  }
}
function spawnStarter(cab, alreadyCleared = false) {
  if (!alreadyCleared) removeStarter(cab);
  const yaw = safe(() => cab.getRotation().y) ?? 0;
  const e = safe(() => cab.dimension.spawnEntity(STARTER, cab.location, { initialRotation: yaw }));
  if (e) safe(() => e.setDynamicProperty(OWNER5, cab.id));
}
function onMemoryBuilt(ctx) {
  spawnStarter(ctx.cabinet);
}
function onMemoryDestroy(ctx) {
  removeStarter(ctx.cabinet);
  const s = sessions8.get(ctx.cabinet.id);
  if (s) {
    removeButtons(s);
    const p = getPlayer3(s);
    if (p) unseatPlayer2(p);
    sessions8.delete(s.cabinetId);
  }
}
function getCab4(s) {
  if (isLive4(s.cabEnt)) return s.cabEnt;
  s.cabEnt = safe(() => world17.getEntity(s.cabinetId));
  return s.cabEnt;
}
function getPlayer3(s) {
  if (safe(() => s.player?.isValid) === true) return s.player;
  const p = safe(() => world17.getEntity(s.playerId));
  s.player = p instanceof Player17 ? p : void 0;
  return s.player;
}
function localToWorld3(cab, o) {
  const loc = safe(() => cab.location);
  if (!loc) return void 0;
  const yaw = ((safe(() => cab.getRotation().y) ?? 0) + BTN_YAW_OFFSET) * (Math.PI / 180);
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const rx = LTW_X_SIGN2 * o.x;
  return { x: loc.x + (c * rx - s * o.z) / 16, y: loc.y + o.y / 16, z: loc.z + (s * rx + c * o.z) / 16 };
}
function seatPlayer2(cab, player) {
  const seat = localToWorld3(cab, SEAT_LOCAL2);
  const loc = safe(() => cab.location);
  if (!seat || !loc) return;
  const yaw = Math.atan2(-(loc.x - seat.x), loc.z - seat.z) * (180 / Math.PI);
  safe(() => player.teleport(seat, { rotation: { x: SEAT_PITCH2, y: yaw } }));
  arcadeSeat(player, "memory", true);
}
function unseatPlayer2(player) {
  arcadeSeat(player, "memory", false);
}
function pulse(cab, prop, value, ticks) {
  setProp(cab, prop, value);
  system20.runTimeout(() => {
    if (isLive4(cab)) setProp(cab, prop, 0);
  }, ticks);
}
function startSession5(cab, player) {
  const s = {
    cabinetId: cab.id,
    cabEnt: cab,
    playerId: player.id,
    player,
    level: 0,
    seq: [],
    inputIndex: 0,
    strikes: 0,
    cleared: 0,
    accepting: false,
    showEpoch: 0,
    buttons: [],
    over: false
  };
  sessions8.set(cab.id, s);
  showFirstPlayTip(player);
  removeStarter(cab);
  setTopBarrier(cab, false);
  setProp(cab, P_STATE2, 1);
  setProp(cab, P_STRIKES2, 0);
  setProp(cab, P_FLASH2, 0);
  setProp(cab, P_PRESS, 0);
  setProp(cab, P_RAISED, 0);
  spawnButtons(s, cab);
  seatPlayer2(cab, player);
  startLevel(s);
}
function spawnButtons(s, cab) {
  const yaw = (safe(() => cab.getRotation().y) ?? 0) + BTN_YAW_OFFSET;
  for (let slot = 0; slot < COLORS; slot++) {
    const w = localToWorld3(cab, BTN_LOCAL[slot]);
    if (!w) continue;
    const type = Math.sign(BTN_LOCAL[slot].z) === FRONT_Z_SIGN ? BUTTON_FRONT : BUTTON;
    const e = safe(() => cab.dimension.spawnEntity(type, w, { initialRotation: yaw }));
    if (!e) continue;
    safe(() => e.setDynamicProperty(OWNER5, cab.id));
    safe(() => e.setDynamicProperty(SLOT, slot));
    safe(() => e.setDynamicProperty(COLOR, slot));
    s.buttons.push(e);
  }
}
function applyShuffle(s, cab) {
  const perm = [0, 1, 2, 3];
  for (let i = perm.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const colorAtSlot = [];
  for (let color = 0; color < COLORS; color++) {
    setProp(cab, P_SLOT[color], perm[color]);
    colorAtSlot[perm[color]] = color;
  }
  for (const b of s.buttons) {
    const slot = safe(() => b.getDynamicProperty(SLOT));
    if (typeof slot === "number") safe(() => b.setDynamicProperty(COLOR, colorAtSlot[slot]));
  }
}
function raiseButtons(s, cab) {
  applyShuffle(s, cab);
  setProp(cab, P_RAISED, 1);
}
function lowerButtons(cab) {
  setProp(cab, P_RAISED, 0);
}
function removeButtons(s) {
  let removed = 0;
  for (const b of s.buttons) {
    if (safe(() => b.isValid) === true) removed++;
    safe(() => b.remove());
  }
  s.buttons = [];
  if (removed >= COLORS) return;
  for (const type of [BUTTON, BUTTON_FRONT]) {
    for (const e of findEntities({ type })) {
      if (safe(() => e.getDynamicProperty(OWNER5)) === s.cabinetId) safe(() => e.remove());
    }
  }
}
function endSession2(s, toIdle) {
  removeButtons(s);
  const player = getPlayer3(s);
  if (player) unseatPlayer2(player);
  const cab = getCab4(s);
  if (cab) {
    setProp(cab, P_RAISED, 0);
    if (toIdle) setProp(cab, P_STATE2, 0);
    setTopBarrier(cab, true);
    spawnStarter(cab);
  }
  sessions8.delete(s.cabinetId);
}
function startLevel(s) {
  const target = MIN_LEN + s.level;
  while (s.seq.length < target) s.seq.push(Math.floor(Math.random() * COLORS));
  s.inputIndex = 0;
  showSequence(s);
}
function showSequence(s) {
  s.accepting = false;
  const cab0 = getCab4(s);
  if (cab0) lowerButtons(cab0);
  const epoch = ++s.showEpoch;
  const on = flashOnTicks(s.level), gap = flashGapTicks(s.level);
  let t = SHOW_LEAD;
  for (const color of s.seq) {
    const at = t;
    system20.runTimeout(() => {
      const cab = live(s, epoch);
      if (cab) setProp(cab, P_FLASH2, color + 1);
    }, at);
    system20.runTimeout(() => {
      const cab = live(s, epoch);
      if (cab) setProp(cab, P_FLASH2, 0);
    }, at + on);
    t = at + on + gap;
  }
  system20.runTimeout(() => {
    const cab = live(s, epoch);
    if (cab) {
      s.inputIndex = 0;
      raiseButtons(s, cab);
      s.accepting = true;
    }
  }, t);
}
function live(s, epoch) {
  if (sessions8.get(s.cabinetId) !== s || s.showEpoch !== epoch || s.over) return void 0;
  return getCab4(s);
}
function onButtonInput(button, player) {
  const cabId = safe(() => button.getDynamicProperty(OWNER5));
  if (typeof cabId !== "string") return;
  const s = sessions8.get(cabId);
  if (!s || s.playerId !== player.id || !s.accepting || s.over) return;
  const color = safe(() => button.getDynamicProperty(COLOR));
  if (typeof color !== "number") return;
  const cab = getCab4(s);
  if (!cab) return;
  pulse(cab, P_PRESS, color + 1, PRESS_PULSE);
  pulse(cab, P_FLASH2, color + 1, PRESS_PULSE);
  if (color === s.seq[s.inputIndex]) {
    safe(() => cab.dimension.playSound("vol_arcade.memory.correct", cab.location));
    s.inputIndex++;
    if (s.inputIndex >= s.seq.length) levelComplete(s, cab, player);
  } else {
    s.strikes = Math.min(STRIKES_MAX, s.strikes + 1);
    setProp(cab, P_STRIKES2, s.strikes);
    safe(() => cab.dimension.playSound("vol_arcade.memory.wrong", cab.location));
    if (s.strikes >= STRIKES_MAX) gameOver(s, cab, player);
  }
}
function levelComplete(s, cab, player) {
  s.accepting = false;
  s.cleared = s.seq.length;
  s.strikes = 0;
  setProp(cab, P_STRIKES2, 0);
  safe(() => cab.dimension.playSound("vol_arcade.memory.level", cab.location));
  s.level++;
  system20.runTimeout(() => {
    if (sessions8.get(s.cabinetId) === s && !s.over && getCab4(s)) startLevel(s);
  }, LEVEL_PAUSE);
}
function gameOver(s, cab, player) {
  endHopePlay(player,cab);
  s.over = true;
  s.accepting = false;
  removeButtons(s);
  setProp(cab, P_RAISED, 0);
  unseatPlayer2(player);
  const reached = s.cleared;
  setProp(cab, P_STATE2, 0);
  setProp(cab, P_FLASH2, 0);
  safe(() => cab.dimension.playSound("vol_arcade.memory.break", cab.location));
  commitHighscore(GAME_ID7, player, reached);
  const reward = guestPayout(player,cab)?0:scaleTickets(reached, 5);
  if (reward > 0) dispenseTickets(cab, TICKET_LOC7, reward, GAME_OVER_TICKS3 - 20);
  safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.memory.over", reached, reward))));
  system20.runTimeout(() => {
    if (sessions8.get(s.cabinetId) === s) endSession2(s, true);
  }, GAME_OVER_TICKS3);
}
function onCabinetInteract2(cab, player) {
  const s = sessions8.get(cab.id);
  if (s) {
    if (s.playerId === player.id) return;
    const last = busyNotice5.get(player.id) ?? -1e3;
    if (currentTick() - last >= 20) {
      busyNotice5.set(player.id, currentTick());
      const owner = getPlayer3(s);
      safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "其他玩家"))));
      safe(() => player.playSound("vol_arcade.busy"));
    }
    return;
  }
  if (player.isSneaking && handleSneakModify(cab, player)) return;
  if (!freeHopePlay(player, cab) && !trySpendMoney(player, PLAY_COST, "记忆")) return;
  startSession5(cab, player);
}
function maintain() {
  if (sessions8.size === 0) return;
  for (const [, s] of [...sessions8]) {
    if (s.over) continue;
    const cab = getCab4(s);
    const player = getPlayer3(s);
    if (!cab || !player || dist26(player.location, cab.location) > PROXIMITY6 * PROXIMITY6) {
      endSession2(s, !!cab);
    }
  }
}
function cleanup3() {
  // A player can already be playing when the delayed boot pass runs. Preserve
  // live machines and their buttons. Scan each entity type just once per pass.
  for (const type of [BUTTON, BUTTON_FRONT, STARTER]) for (const e of findEntities({ type })) {
    if (!sessions8.has(safe(() => e.getDynamicProperty(OWNER5)))) safe(() => e.remove());
  }
  for (const cab of findEntities({ type: CABINET5 })) {
    if (sessions8.has(cab.id)) continue;
    setProp(cab, P_STATE2, 0);
    setProp(cab, P_RAISED, 0);
    for (let color = 0; color < COLORS; color++) setProp(cab, P_SLOT[color], color);
    spawnStarter(cab, true);
  }
}
function initMemory() {
  registerTicketAnchor(CABINET5, TICKET_LOC7);
  cleanup3();
  system20.runTimeout(cleanup3, 40);
  world17.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    const t = e.target;
    if (!t) return;
    if (t.typeId === CABINET5) {
      const player = e.player;
      system20.run(() => onCabinetInteract2(t, player));
    } else if (t.typeId === STARTER) {
      const player = e.player;
      system20.run(() => {
        const cabId = safe(() => t.getDynamicProperty(OWNER5));
        const cab = typeof cabId === "string" ? safe(() => world17.getEntity(cabId)) : void 0;
        if (cab) onCabinetInteract2(cab, player);
      });
    } else if (isButton(t.typeId)) {
      const player = e.player;
      system20.run(() => onButtonInput(t, player));
    }
  });
  world17.afterEvents.entityHitEntity.subscribe((e) => {
    if (isButton(e.hitEntity?.typeId) && e.damagingEntity instanceof Player17) {
      onButtonInput(e.hitEntity, e.damagingEntity);
    }
  });
  world17.afterEvents.playerButtonInput.subscribe((e) => {
    if (e.button !== InputButton4.Sneak || e.newButtonState !== ButtonState4.Pressed) return;
    for (const [, s] of sessions8) {
      if (s.playerId === e.player.id && !s.over) {
        endSession2(s, true);
        return;
      }
    }
  });
}


export function initArcadeSystem() {
  forPlayersOnLoad(recoverArcadeControls);
  world2.afterEvents.playerSpawn.subscribe(({player}) => recoverArcadeControls(player));
  system6.run(() => {
    initAnchorWatch();
    initTicketDispenser();
    initDino();
    initDance();
    initBonk();
    initBallDrop();
    initClaw();
    initMemory();
  const SCREEN2 = "vol_arcade:cabinet_screen";
  registerRecipe({
    cartridge: "vol_arcade:cartridge_dino",
    cabinet: "vol_arcade:dino_main",
    name: "慢跑比利",
    leaderboard: "dino",
    cartVariant: 1,
    // cabinet_core cartridge state → cartridge_dino model
    desc: "vol_arcade.dino.desc",
    cabinetOffset: { x: 0, y: 0, z: 0 },
    bakedFrontYaw: 180,
    // dino cabinet bakes its display toward -Z → +180 turns it to face the player
    cells: [{ x: 0, y: 1, z: 0, block: SCREEN2, ghostBaked: 180 }],
    fill: [
      { x: 0, y: 0, z: 0, block: "minecraft:barrier" },
      { x: 0, y: 1, z: 0, block: "minecraft:barrier" }
    ]
  });
  registerRecipe({
    cartridge: "vol_arcade:cartridge_bonk",
    cabinet: "vol_arcade:bonk_main",
    name: "敲地鼠",
    leaderboard: "bonk",
    cartVariant: 2,
    // cabinet_core cartridge state → cartridge_bonk model
    desc: "vol_arcade.bonk.desc",
    cabinetOffset: { x: 0, y: 0, z: 0 },
    bakedFrontYaw: 180,
    // bonk cabinet bakes its display toward -Z (matches bonk MODEL_YAW_OFFSET) → face the player
    cells: [{ x: 0, y: 1, z: 0, block: SCREEN2, ghostBaked: 180 }],
    fill: [{ x: 0, y: 0, z: 0, block: "minecraft:barrier" }]
  });
  const PAD2 = "vol_arcade:dance_pad_blank";
  registerRecipe({
    cartridge: "vol_arcade:cartridge_dance",
    cabinet: "vol_arcade:dance_main",
    name: "节拍冲刺",
    leaderboard: "dance",
    toggles: [{ prop: "vol_arcade:dance_birdseye", label: "vol_arcade.dance.pref_birdseye", default: true }],
    cartVariant: 3,
    // cabinet_core cartridge state → cartridge_dance model
    desc: "vol_arcade.dance.desc",
    cabinetOffset: { x: 0, y: 0, z: 0 },
    bakedFrontYaw: 180,
    // dialed in-game (flip 0↔180 if the display ever faces away from the pads)
    // Two independent per-cell knobs (dial each 0/90/180/270 in-game):
    //   ghostBaked   = the blue/red GHOST preview entity's rotation.
    //   facingOffset = the PLACED requirement block's cardinal_direction (a generic pad uses the pad_up geo,
    //                  so rotate it to fake each direction). Separate from ghostBaked because the ghost is an
    //                  entity yaw and the block is a cardinal state — they don't share a rotation convention.
    cells: [
      { x: 0, y: 1, z: 2, block: SCREEN2, ghostBaked: 180 },
      //                      screen: 1 up + 2 toward the player
      { x: 0, y: 0, z: 2, block: "vol_arcade:cabinet_tube", ghostBaked: 180 },
      // stand DIRECTLY below the screen (absorbed, not kept)
      { x: 0, y: 0, z: -1, block: PAD2, ghostBaked: 180, facingOffset: 0 },
      //   down pad slot (matches fill pad_down)
      { x: 0, y: 0, z: 1, block: PAD2, ghostBaked: 0, facingOffset: 180 },
      //      up pad slot (player forward, toward the screen)
      { x: -1, y: 0, z: 0, block: PAD2, ghostBaked: 90, facingOffset: 270 },
      //  right pad slot (matches fill pad_right)
      { x: 1, y: 0, z: 0, block: PAD2, ghostBaked: 270, facingOffset: 90 }
      //    left pad slot (matches fill pad_left)
    ],
    // facingOffset (deg, 0/90/180/270) rotates each placed pad's cardinal_direction relative to the build
    // facing — dial these in-game so each pad's arrow points the right way (independent of the ghost preview).
    fill: [
      { x: 0, y: 0, z: 0, block: "vol_arcade:dance_base", facingOffset: 0 },
      //         core → pad-sized base
      { x: 0, y: 0, z: 1, block: "vol_arcade:dance_pad_up", facingOffset: 180 },
      //      player forward = up
      { x: 0, y: 0, z: -1, block: "vol_arcade:dance_pad_down", facingOffset: 180 },
      //    player back = down
      { x: 1, y: 0, z: 0, block: "vol_arcade:dance_pad_left", facingOffset: 180 },
      //    player left
      { x: -1, y: 0, z: 0, block: "vol_arcade:dance_pad_right", facingOffset: 180 }
      //   player right
    ]
  });
  registerRecipe({
    cartridge: "vol_arcade:cartridge_balldrop",
    cabinet: "vol_arcade:ball_drop_main",
    name: "落球",
    leaderboard: "balldrop",
    cartVariant: 6,
    // cabinet_core cartridge state → cartridge_balldrop model
    desc: "vol_arcade.balldrop.desc",
    cabinetOffset: { x: 0, y: 0, z: 0 },
    bakedFrontYaw: 180,
    // TUNE 0/90/180/270 in-game if the cabinet faces the wrong way
    cells: [
      { x: 0, y: 1, z: 0, block: SCREEN2, ghostBaked: 180 },
      //     screen above the core
      { x: 0, y: 2, z: 0, block: "vol_arcade:cabinet_tube", ghostBaked: 180 }
      // pedestal above the screen
    ],
    // 3-tall barrier column (the cabinet is ~3 blocks tall): collision base + break-to-destroy anchors.
    fill: [
      { x: 0, y: 0, z: 0, block: "minecraft:barrier" },
      { x: 0, y: 1, z: 0, block: "minecraft:barrier" },
      { x: 0, y: 2, z: 0, block: "minecraft:barrier" }
    ]
  });
  const CLAW_GLASS = "minecraft:glass";
  const CLAW_COPPER = "minecraft:copper_block";
  registerRecipe({
    cartridge: "vol_arcade:cartridge_claw",
    cabinet: "vol_arcade:claw_main",
    name: "抓娃娃机",
    leaderboard: "claw",
    cartVariant: 7,
    // cabinet_core cartridge state → cartridge_claw model
    desc: "vol_arcade.claw.desc",
    cabinetOffset: { x: 0, y: 0, z: 1 },
    bakedFrontYaw: 180,
    // TUNE 0/90/180/270 in-game (pair with CLAW_YAW_OFFSET in the claw module)
    // The front (z=0) flanks are pushed one deeper (to z=-2) so the machine body sits BEHIND the core/console
    // rather than boxing it in at the front — only the core's own centre column stays at z=0. The tube topper
    // moved one block left (front-left, -x) with glass filling its old centre spot.
    cells: [
      // Copper
      { x: -1, y: 0, z: 0, block: CLAW_COPPER },
      { x: 1, y: 0, z: 0, block: CLAW_COPPER },
      { x: -1, y: 0, z: 1, block: CLAW_COPPER },
      { x: 0, y: 0, z: 1, block: CLAW_COPPER },
      { x: 1, y: 0, z: 1, block: CLAW_COPPER },
      // Glass middle
      { x: -1, y: 1, z: 1, block: CLAW_GLASS },
      { x: 0, y: 1, z: 1, block: CLAW_GLASS },
      { x: 1, y: 1, z: 1, block: CLAW_GLASS },
      { x: 0, y: 1, z: 0, block: CLAW_GLASS },
      { x: -1, y: 1, z: 0, block: CLAW_GLASS },
      { x: 1, y: 1, z: 0, block: CLAW_GLASS },
      // Glass top
      { x: -1, y: 2, z: 0, block: CLAW_GLASS },
      { x: 0, y: 2, z: 0, block: CLAW_GLASS },
      { x: -1, y: 2, z: 1, block: CLAW_GLASS },
      { x: 0, y: 2, z: 1, block: CLAW_GLASS },
      { x: 1, y: 2, z: 1, block: CLAW_GLASS },
      // Tube topper
      { x: 1, y: 2, z: 0, block: "vol_arcade:cabinet_tube", ghostBaked: 180 }
    ],
    // Full 3x2x3 barrier volume (collision + break-to-destroy anchors) — one per absorbed cage cell + the core.
    fill: [
      { x: 0, y: 0, z: 0, block: "minecraft:barrier" },
      { x: -1, y: 0, z: 0, block: "minecraft:barrier" },
      { x: 1, y: 0, z: 0, block: "minecraft:barrier" },
      { x: -1, y: 0, z: 1, block: "minecraft:barrier" },
      { x: 0, y: 0, z: 1, block: "minecraft:barrier" },
      { x: 1, y: 0, z: 1, block: "minecraft:barrier" },
      { x: -1, y: 1, z: 1, block: "minecraft:barrier" },
      { x: 0, y: 1, z: 1, block: "minecraft:barrier" },
      { x: 1, y: 1, z: 1, block: "minecraft:barrier" },
      { x: 0, y: 1, z: 0, block: "minecraft:barrier" },
      { x: -1, y: 1, z: 0, block: "minecraft:barrier" },
      { x: 1, y: 1, z: 0, block: "minecraft:barrier" },
      { x: -1, y: 2, z: 0, block: "minecraft:barrier" },
      { x: 0, y: 2, z: 0, block: "minecraft:barrier" },
      { x: 1, y: 2, z: 0, block: "minecraft:barrier" },
      { x: -1, y: 2, z: 1, block: "minecraft:barrier" },
      { x: 0, y: 2, z: 1, block: "minecraft:barrier" },
      { x: 1, y: 2, z: 1, block: "minecraft:barrier" }
    ],
    onBuilt: stockClawField,
    // stock the field immediately on build (no wait for the next maintenance sweep)
    onDestroy: destroyClawField
    // remove this cabinet's plushies so none are orphaned when it's demolished
  });
  registerRecipe({
    cartridge: "vol_arcade:cartridge_memory",
    cabinet: "vol_arcade:memory_main",
    name: "记忆",
    leaderboard: "memory",
    cartVariant: 8,
    // cabinet_core cartridge state → cartridge_memory model (placeholder art — remodel pending)
    desc: "vol_arcade.memory.desc",
    cabinetOffset: { x: 0, y: 0, z: 0 },
    bakedFrontYaw: 180,
    // TUNE 0/90/180/270 in-game (pair with BTN_YAW_OFFSET/SEAT_LOCAL in the memory module)
    cells: [{ x: 0, y: 1, z: 0, block: SCREEN2, ghostBaked: 180 }],
    // Barriers at the core cell + one ABOVE it (collision base + break-to-destroy anchors). The top barrier is
    // script-removed while a game runs (so the button hit-detectors are reachable) and restored on game over.
    fill: [
      { x: 0, y: 0, z: 0, block: "minecraft:barrier" },
      { x: 0, y: 1, z: 0, block: "minecraft:barrier" }
    ],
    onBuilt: onMemoryBuilt,
    // spawn the idle start target (a big-hitbox invisible entity, easy to click)
    onDestroy: onMemoryDestroy
    // remove the start target + any live session on demolition
  });
    initBuildSystem();
    initTicketDeposit();
    console.warn("[ApocalypseLife] Arcade 6-machine system initialized (888 coins/play, ticket deposit active).");
  });
}

// Public cabinets use the same fill anchors, facing and protection as a
// machine built with an admin cartridge. Do not touch unrelated blocks.
const townMachines=new Map();
// Each direction points from the player towards the rear of the cabinet.
// The 3x2 claw cage extends towards +Z. Its console projects back to the aisle.
const townLayout=[
 ["dino",2533,2005,"east"],["bonk",2533,2008,"east"],
 ["balldrop",2533,2011,"east"],["memory",2533,2014,"east"],
 ["dance",2526,2013,"south"],["claw",2530,2016,"south"]
];
function alignTown(cab,yaw){
  const current=cab.getRotation().y;
  if(Math.abs(normYaw(current-yaw+180)-180)>.5)cab.setRotation({x:0,y:yaw});
}
export function ensureHopeArcade(dim){
 for(const [game,x,z,facing] of townLayout){
  const cart="vol_arcade:cartridge_"+game+"_admin",recipe=recipes.get(cart);
  if(!recipe)continue;
  const yaw=normYaw(cabinetYaw(facing,recipe.bakedFrontYaw??0)+180)-180;
  const tracked=townMachines.get(game);
  if(tracked?.isValid){alignTown(tracked,yaw);continue;}
  const coreLoc={x,y:17,z},base=worldCell(coreLoc,facing,recipe.cabinetOffset);
  const location={x:base.x+.5,y:base.y,z:base.z+.5};
  if(!dim.getBlock(coreLoc))continue;
  const known=dim.getEntities({type:recipe.cabinet,location,maxDistance:.8})[0];
  if(known){
   if(known.getDynamicProperty("vol_arcade:hope101")){
    known.setDynamicProperty("vol_arcade:m_facing",facing);
    alignTown(known,yaw);
    for(const c of machineCells(known))anchorToCabinet.set(posKey(c.x,c.y,c.z),known.id);
    townMachines.set(game,known);
    if(game==="memory" && !sessions8.has(known.id))reprovisionCabinet(known);
   }
   continue;
  }
  const cells=recipe.fill.map(f=>({...worldCell(coreLoc,facing,f),block:f.block}));
  const blocks=cells.map(c=>dim.getBlock(c));
  if(blocks.some((b,i)=>!b || (!b.isAir && b.typeId!==cells[i].block)))continue;
  if(dim.getPlayers({location,maxDistance:game==="claw"?2.5:1.1}).length)continue;
  const cabinet=dim.spawnEntity(recipe.cabinet,location,{initialRotation:yaw});
  const changed=[];
  try{
   cabinet.setDynamicProperty("vol_arcade:hope101",true);
   cabinet.setDynamicProperty("vol_arcade:m_facing",facing);
   cabinet.setRotation({x:0,y:yaw});
   for(const [i,block] of blocks.entries())if(block.isAir){
    const c=cells[i];
    if(c.block==="minecraft:barrier")block.setType(c.block);
    else if(!placeCellInDim(dim,c,c.block,offsetFacing(facing,recipe.fill[i].facingOffset)))
     throw Error("Cannot install pad "+c.block);
    changed.push(block);
   }
   registerBuiltMachine(cabinet,cart,cells,false);
   recipe.onBuilt?.({cabinet,coreLoc,facing});
   townMachines.set(game,cabinet);
   system6.run(()=>{if(cabinet.isValid)alignTown(cabinet,yaw);});
  }catch(e){
   for(const block of changed)safe(()=>block.setType("minecraft:air"));
   safe(()=>cabinet.remove());
   throw e;
  }
 }
}
