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
// scripts/main.ts
import { system as system22 } from "@minecraft/server";

// scripts/core/dimensions.ts
import {
  system,
  world,
  BlockPermutation,
  CommandPermissionLevel,
  CustomCommandStatus,
  Player
} from "@minecraft/server";
var VOID_TEST_DIM = "vol_arcade:void_test";
var PLATFORM_CENTER = { x: 0, y: 64, z: 0 };
var PLATFORM_RADIUS = 6;
system.beforeEvents.startup.subscribe((event) => {
  event.dimensionRegistry.registerCustomDimension(VOID_TEST_DIM);
  event.customCommandRegistry.registerCommand(
    {
      name: "vol_arcade:voidtest",
      description: "Teleport to the test void dimension (confirms the Custom Dimension API is stable).",
      // Operator-gated: this is a one-way feasibility test (nothing teleports you back) — an open
      // permission level would let any survival player strand themselves on the void platform.
      permissionLevel: CommandPermissionLevel.GameDirectors,
      cheatsRequired: true
    },
    (origin) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player)) {
        return { status: CustomCommandStatus.Failure, message: "Run this as a player." };
      }
      system.run(() => void sendToVoidTest(player));
      return { status: CustomCommandStatus.Success };
    }
  );
});
var platformBuilt = false;
var inFlight = 0;
async function sendToVoidTest(player) {
  const dim = world.getDimension(VOID_TEST_DIM);
  const areaId = "arcade_voidtest";
  inFlight++;
  try {
    await world.tickingAreaManager.createTickingArea(areaId, {
      dimension: dim,
      from: {
        x: PLATFORM_CENTER.x - PLATFORM_RADIUS - 2,
        y: PLATFORM_CENTER.y - 1,
        z: PLATFORM_CENTER.z - PLATFORM_RADIUS - 2
      },
      to: {
        x: PLATFORM_CENTER.x + PLATFORM_RADIUS + 2,
        y: PLATFORM_CENTER.y + 4,
        z: PLATFORM_CENTER.z + PLATFORM_RADIUS + 2
      }
    }).catch(() => void 0);
    if (!platformBuilt) {
      const floor = BlockPermutation.resolve("minecraft:smooth_quartz");
      for (let x = -PLATFORM_RADIUS; x <= PLATFORM_RADIUS; x++) {
        for (let z = -PLATFORM_RADIUS; z <= PLATFORM_RADIUS; z++) {
          dim.getBlock({ x: PLATFORM_CENTER.x + x, y: PLATFORM_CENTER.y, z: PLATFORM_CENTER.z + z })?.setPermutation(floor);
        }
      }
      platformBuilt = true;
    }
    player.teleport(
      { x: PLATFORM_CENTER.x + 0.5, y: PLATFORM_CENTER.y + 1, z: PLATFORM_CENTER.z + 0.5 },
      { dimension: dim }
    );
    player.sendMessage(
      {"rawtext":[{"text":"§a"},{"translate":"script.main.sendmessage"}]}
    );
  } catch (e) {
    try {
      player.sendMessage({"rawtext":[{"text":"§c"},{"translate":"script.main.sendmessage_1","with":{"rawtext":[__i18n.T(e)]}}]});
    } catch {
    }
  } finally {
    inFlight--;
    if (inFlight === 0) {
      try {
        world.tickingAreaManager.removeTickingArea(areaId);
      } catch {
      }
    }
  }
}

// scripts/core/steel_trapdoor.ts
import { system as system3 } from "@minecraft/server";

// scripts/core/utils.ts
import { system as system2, world as world2 } from "@minecraft/server";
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
function setProp(entity, name, value) {
  safe(() => entity.setProperty(name, value));
}
function removeEntitiesOfTypes(types) {
  const wanted = new Set(types);
  for (const e of overworld().getEntities()) {
    if (e.typeId === "minecraft:player") continue;
    if (!wanted.has(e.typeId)) continue;
    try {
      e.remove();
    } catch {
    }
  }
}
function posKey(x, y, z) {
  return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
}

// scripts/core/steel_trapdoor.ts
var P_OPEN = "vol_arcade:open";
function onTrapdoorInteract(e) {
  const block = e.block;
  const open = safe(() => block.permutation.getState(P_OPEN)) === true;
  safe(() => block.setPermutation(block.permutation.withState(P_OPEN, !open)));
  safe(() => block.dimension.playSound(open ? "close.iron_trapdoor" : "open.iron_trapdoor", block.location));
}
system3.beforeEvents.startup.subscribe((event) => {
  event.blockComponentRegistry.registerCustomComponent("vol_arcade:steel_trapdoor", {
    onPlayerInteract: onTrapdoorInteract
  });
});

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

// scripts/core/arcade_dim.ts
import {
  system as system9,
  world as world7,
  Player as Player6,
  GameMode as GameMode2,
  CommandPermissionLevel as CommandPermissionLevel2,
  CustomCommandStatus as CustomCommandStatus2
} from "@minecraft/server";

// scripts/core/anchor.ts
import { system as system7, world as world5, Player as Player4 } from "@minecraft/server";

// scripts/core/build.ts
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
import {
  CustomForm,
  ObservableUIRawMessage,
  ObservableBoolean,
  ObservableNumber
} from "@minecraft/server-ui";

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
var cached = system5.currentTick;
function currentTick() {
  return cached;
}
function initClock() {
  cached = system5.currentTick;
  system5.runInterval(() => {
    cached = system5.currentTick;
  }, 1);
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

// scripts/core/leaderboard.ts
import { world as world3 } from "@minecraft/server";
var PROP_PREFIX = "vol_arcade:hs_";
var OBJ_PREFIX = "vol_arcade_hs_";
var NAME_PREFIX = "vol_arcade:lbname_";
function objectiveId(gameId) {
  return OBJ_PREFIX + gameId;
}
function ensureLeaderboard(gameId, display) {
  const id = objectiveId(gameId);
  if (!world3.scoreboard.getObjective(id)) {
    try {
      world3.scoreboard.addObjective(id, display);
    } catch {
    }
  }
}
function getHighscore(gameId, player) {
  const v = player.getDynamicProperty(PROP_PREFIX + gameId);
  return typeof v === "number" ? v : 0;
}
function syncHighscore(gameId, player) {
  safe(() => {
    const obj = world3.scoreboard.getObjective(objectiveId(gameId));
    if (!obj) return;
    obj.setScore(player, getHighscore(gameId, player));
    const id = player.scoreboardIdentity?.id;
    if (id !== void 0) world3.setDynamicProperty(NAME_PREFIX + id, player.name);
  });
}
function addToLeaderboard(gameId, player, by = 1) {
  const total = getHighscore(gameId, player) + by;
  safe(() => player.setDynamicProperty(PROP_PREFIX + gameId, total));
  syncHighscore(gameId, player);
  return total;
}
function commitHighscore(gameId, player, score2) {
  if (score2 <= getHighscore(gameId, player)) return false;
  safe(() => player.setDynamicProperty(PROP_PREFIX + gameId, score2));
  syncHighscore(gameId, player);
  safe(() => player.playSound("random.levelup"));
  return true;
}
function getLeaderboard(gameId, limit = 10) {
  const obj = world3.scoreboard.getObjective(objectiveId(gameId));
  if (!obj) return [];
  const rows = safe(
    () => obj.getScores().map((s) => {
      const id = safe(() => s.participant.id);
      const stored = id !== void 0 ? world3.getDynamicProperty(NAME_PREFIX + id) : void 0;
      const name = typeof stored === "string" ? stored : safe(() => s.participant.displayName) ?? "?";
      return { name, score: s.score };
    })
  ) ?? [];
  return rows.filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, Math.max(0, limit));
}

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
function nearestPlayer(loc, maxDist) {
  let best;
  let bestSq = maxDist * maxDist;
  for (const p of world4.getAllPlayers()) {
    const dx = p.location.x - loc.x;
    const dy = p.location.y - loc.y;
    const dz = p.location.z - loc.z;
    const sq = dx * dx + dy * dy + dz * dz;
    if (sq <= bestSq) {
      bestSq = sq;
      best = p;
    }
  }
  return best;
}
function puff(cell) {
  const c = { x: Math.floor(cell.x) + 0.5, y: Math.floor(cell.y) + 0.5, z: Math.floor(cell.z) + 0.5 };
  for (let i = 0; i < 4; i++) safe(() => overworld().spawnParticle(SMOKE, c));
}
function buildSound(cell, id) {
  safe(() => overworld().playSound(id, { x: cell.x + 0.5, y: cell.y + 0.5, z: cell.z + 0.5 }));
}
function finalizePlacer(placer, info) {
  const loc = safe(() => ({ x: placer.location.x, y: placer.location.y, z: placer.location.z }));
  if (!loc) return;
  const player = nearestPlayer(loc, 8);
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
var ghostTouch = /* @__PURE__ */ new Map();
function keyOf(loc) {
  return `${PROP_PREFIX2}${posKey(loc.x, loc.y, loc.z)}`;
}
function getState(loc) {
  const raw2 = world4.getDynamicProperty(keyOf(loc));
  if (typeof raw2 !== "string") return void 0;
  return safe(() => JSON.parse(raw2));
}
function setState(loc, s) {
  world4.setDynamicProperty(keyOf(loc), s ? JSON.stringify(s) : void 0);
}
function coreCartridge(core) {
  const v = safe(() => core.permutation.getState("vol_arcade:cartridge"));
  return typeof v === "number" ? v : 0;
}
function setCorePermutation(core, cardinal, cartridge) {
  const perm = safe(
    () => BlockPermutation2.resolve(CORE, {
      "minecraft:cardinal_direction": cardinal,
      "vol_arcade:cartridge": cartridge
    })
  );
  if (perm) safe(() => core.setPermutation(perm));
}
function placeCell(world19, blockId, facing) {
  const block = safe(() => overworld().getBlock(world19));
  if (!block) return false;
  const perm = safe(() => BlockPermutation2.resolve(blockId, { "minecraft:cardinal_direction": facing }));
  if (perm) return safe(() => (block.setPermutation(perm), true)) ?? false;
  return safe(() => (block.setType(blockId), true)) ?? false;
}
function offsetFacing(facing, offsetDeg) {
  return stepCardinal(facing, Math.round((offsetDeg ?? 0) / 90));
}
function mainhand(player) {
  const eq = player.getComponent("minecraft:equippable");
  return {
    item: eq?.getEquipment(EquipmentSlot.Mainhand),
    set: (i) => safe(() => eq?.setEquipment(EquipmentSlot.Mainhand, i))
  };
}
function consumeOne(hand) {
  const it = hand.item;
  if (!it) return;
  if (it.amount > 1) {
    it.amount -= 1;
    hand.set(it);
  } else {
    hand.set(void 0);
  }
}
function consumeN(hand, n) {
  const it = hand.item;
  if (!it) return;
  if (it.amount > n) {
    it.amount -= n;
    hand.set(it);
  } else {
    hand.set(void 0);
  }
}
function onCoreComponentInteract(e) {
  const player = e.player;
  if (!player) return;
  const core = e.block;
  const loc = core.location;
  system6.run(() => {
    if (safe(() => player.isValid) !== true) return;
    if (!isMachineDim(safe(() => core.dimension.id))) {
      safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.build.wrong_dim"))));
      return;
    }
    const held = mainhand(player).item;
    if (!getState(loc) && held && held.typeId.startsWith("vol_arcade:cartridge_")) {
      insertCartridge(core, player, held.typeId);
      return;
    }
    let session = sessions.get(keyOf(loc));
    const st = getState(loc);
    if (!session && st && !st.built) {
      const recipe = recipes.get(st.cart);
      if (recipe) {
        buildSession(loc, recipe, st.facing ?? blockFacing(core));
        session = sessions.get(keyOf(loc));
      }
    }
    if (session && st && !st.built && (placeHeldIntoCell(session, player) || placeHeldIntoArea(session, player)))
      return;
    const pid = player.id;
    const tick4 = currentTick();
    system6.runTimeout(() => {
      if ((ghostTouch.get(pid) ?? -1) >= tick4) return;
      openCoreForm(player, loc);
    }, 1);
  });
}
function placeHeldIntoCell(session, player) {
  const hand = mainhand(player);
  const held = hand.item;
  if (!held) return false;
  for (const cell of [...session.cells, ...session.dynCells]) {
    if (cell.block !== held.typeId) continue;
    const tid = safe(() => overworld().getBlock(cell.world)?.typeId);
    if (tid === cell.block) continue;
    if (!placeCell(cell.world, cell.block, offsetFacing(session.facing, cell.facingOffset))) return false;
    if (player.getGameMode() !== GameMode.Creative) consumeOne(hand);
    if (cell.entity) {
      safe(() => cell.entity?.remove());
      cell.entity = void 0;
    }
    buildSound(cell.world, "vol_arcade.build.place");
    pollSession(session);
    return true;
  }
  return false;
}
function insertCartridge(core, player, cart) {
  if (!recipes.has(cart)) {
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.build.no_machine"))));
    return;
  }
  if (getState(core.location)) return;
  const hand = mainhand(player);
  if (hand.item?.typeId === cart && player.getGameMode() !== GameMode.Creative) consumeOne(hand);
  buildSound(core.location, "vol_arcade.build.insert");
  startSession(core, cart);
  const stillBuilding = getState(core.location) !== void 0;
  if (stillBuilding && safe(() => core.typeId) === CORE)
    setCorePermutation(core, blockFacing(core), recipes.get(cart)?.cartVariant ?? 0);
  safe(
    () => player.onScreenDisplay.setActionBar(
      stillBuilding ? __i18n.M(tr("vol_arcade.build.place_blocks")) : __i18n.M(tr("vol_arcade.build.built"))
    )
  );
}
function ejectCartridge(loc, player, cart) {
  clearSession(loc);
  setState(loc, void 0);
  const core = safe(() => overworld().getBlock(loc));
  if (core && core.typeId === CORE) setCorePermutation(core, blockFacing(core), 0);
  buildSound(loc, "vol_arcade.build.eject");
  if (player.getGameMode() !== GameMode.Creative)
    safe(() => player.dimension.spawnItem(new ItemStack(cart, 1), { x: loc.x + 0.5, y: loc.y + 1, z: loc.z + 0.5 }));
  safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.build.ejected"))));
}
function machineTitle(recipe) {
  return recipe ? tr(`entity.${recipe.cabinet}.name`) : tr("vol_arcade.build.machine");
}
function missingBlocksText(session) {
  if (!session) return void 0;
  const counts = new NameCounts();
  for (const cell of [...session.cells, ...session.dynCells]) {
    const tid = safe(() => overworld().getBlock(cell.world)?.typeId);
    if (tid !== cell.block) counts.add(cell.block, nameText(cell.block), 1);
  }
  for (const area of session.areas) {
    if (area.done || area.spec.optional) continue;
    let missing = 0;
    for (const c of area.cells) {
      if (!areaAccepts(
        area.spec,
        safe(() => overworld().getBlock(c)?.typeId)
      ))
        missing++;
    }
    counts.add(area.spec.acceptKey ?? area.spec.block, areaWants(area.spec), missing);
  }
  const lines = counts.entries();
  if (lines.length === 0) return void 0;
  return lines.flatMap(({ name, n }) => [`
\xA7f${n}x `, name]);
}
function openCoreForm(player, loc) {
  const state = getState(loc);
  if (!state) {
    const form2 = new CustomForm(player, tr("tile.vol_arcade:cabinet_core.name"));
    form2.label(__i18n.M(tr("vol_arcade.build.core_empty")));
    form2.closeButton();
    safe(() => form2.show().catch(() => {
    }));
    return;
  }
  const recipe = recipes.get(state.cart);
  const title = machineTitle(recipe);
  if (state.built) {
    const form2 = new CustomForm(player, title);
    form2.label(__i18n.M(tr("vol_arcade.build.built_core")));
    form2.closeButton();
    safe(() => form2.show().catch(() => {
    }));
    return;
  }
  const hidden = sessions.get(keyOf(loc))?.guidesHidden ?? false;
  const form = new CustomForm(player, title);
  const missing = missingBlocksText(sessions.get(keyOf(loc)));
  if (missing) form.label(__i18n.M(raw(tr("vol_arcade.build.needed"), ...missing)));
  else if (recipe?.desc) form.label(__i18n.M(tr(recipe.desc)));
  form.label(__i18n.M(tr("vol_arcade.build.place_hint")));
  form.divider();
  form.button(__i18n.M(tr("vol_arcade.build.rotate_cw")), () => system6.run(() => rotateBuild(loc, "cw", player)));
  form.button(__i18n.M(tr("vol_arcade.build.rotate_ccw")), () => system6.run(() => rotateBuild(loc, "ccw", player)));
  const guideKey = (h) => h ? "vol_arcade.build.guides_show" : "vol_arcade.build.guides_hide";
  const guideLabel = new ObservableUIRawMessage(tr(guideKey(hidden)));
  form.button(
    __i18n.M(guideLabel),
    () => system6.run(() => {
      toggleGuides(loc);
      guideLabel.setData(tr(guideKey(sessions.get(keyOf(loc))?.guidesHidden ?? false)));
    })
  );
  form.button(
    __i18n.M(tr("vol_arcade.build.eject")),
    () => system6.run(() => {
      const s = getState(loc);
      if (s && !s.built) ejectCartridge(loc, player, s.cart);
      safe(() => form.close());
    })
  );
  form.closeButton();
  safe(() => form.show().catch(() => {
  }));
}
function startSession(core, cart) {
  const recipe = recipes.get(cart);
  if (!recipe) return;
  const loc = core.location;
  const facing = blockFacing(core);
  setState(loc, { cart, built: false, facing });
  buildSession(loc, recipe, facing);
}
function buildSession(loc, recipe, facing, guidesHidden = false) {
  removeGhostsOwnedBy(loc);
  const cells = recipe.cells.map((c) => cellState(loc, facing, c));
  const areas = (recipe.areas ?? []).map((a) => areaStateOf(loc, facing, a));
  const session = {
    coreLoc: loc,
    facing,
    recipe,
    cells,
    areas,
    dynCells: [],
    dynKey: "",
    guidesHidden
  };
  sessions.set(keyOf(loc), session);
  pollSession(session);
}
function cellState(loc, facing, c) {
  return {
    world: worldCell(loc, facing, c),
    block: c.block,
    ghostBaked: c.ghostBaked,
    facingOffset: c.facingOffset,
    keep: c.keep
  };
}
function areaStateOf(loc, facing, a, dyn = false) {
  const cells = areaCells(loc, facing, a, { w: a.w, h: a.h, d: a.d });
  return { spec: a, cells, center: cellsCenter(cells), done: false, dyn };
}
function rotateBuild(loc, dir, player) {
  const state = getState(loc);
  if (!state || state.built) return;
  const recipe = recipes.get(state.cart);
  if (!recipe) return;
  const session = sessions.get(keyOf(loc));
  if (session) {
    const areaTouched = session.areas.some(
      (a) => a.done || a.cells.some(
        (c) => areaAccepts(
          a.spec,
          safe(() => overworld().getBlock(c)?.typeId)
        )
      )
    );
    const dynPlaced = session.dynCells.some((c) => safe(() => overworld().getBlock(c.world)?.typeId) === c.block);
    if (areaTouched || dynPlaced) {
      if (player) safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.build.no_rotate"))));
      return;
    }
  }
  const oldFacing = state.facing;
  const newFacing = stepCardinal(oldFacing, dir === "cw" ? 1 : -1);
  rotatePlacedBlocks(loc, recipe, oldFacing, newFacing);
  const core = safe(() => overworld().getBlock(loc));
  if (core && core.typeId === CORE) setCorePermutation(core, newFacing, coreCartridge(core));
  state.facing = newFacing;
  setState(loc, state);
  buildSound(loc, "vol_arcade.build.rotate");
  const hidden = sessions.get(keyOf(loc))?.guidesHidden ?? false;
  clearSession(loc);
  buildSession(loc, recipe, newFacing, hidden);
}
function dropBlock(cell, blockId) {
  safe(() => overworld().spawnItem(new ItemStack(blockId, 1), { x: cell.x + 0.5, y: cell.y + 0.5, z: cell.z + 0.5 }));
}
function rotatePlacedBlocks(loc, recipe, oldFacing, newFacing) {
  const placed = [];
  const oldKeys = /* @__PURE__ */ new Set();
  for (const c of recipe.cells) {
    const from = worldCell(loc, oldFacing, c);
    if (safe(() => overworld().getBlock(from)?.typeId) !== c.block) continue;
    placed.push({ from, to: worldCell(loc, newFacing, c), block: c.block, facingOffset: c.facingOffset });
    oldKeys.add(posKey(from.x, from.y, from.z));
  }
  if (placed.length === 0) return;
  const movers = [];
  const drops = [];
  for (const m of placed) {
    const inFootprint = oldKeys.has(posKey(m.to.x, m.to.y, m.to.z));
    const destAir = safe(() => overworld().getBlock(m.to)?.typeId) === AIR;
    (inFootprint || destAir ? movers : drops).push(m);
  }
  for (const m of placed) safe(() => overworld().setBlockType(m.from, AIR));
  for (const m of movers)
    if (!placeCell(m.to, m.block, offsetFacing(newFacing, m.facingOffset))) dropBlock(m.from, m.block);
  for (const m of drops) dropBlock(m.from, m.block);
}
function toggleGuides(loc) {
  const session = sessions.get(keyOf(loc));
  if (!session) return;
  session.guidesHidden = !session.guidesHidden;
  pollSession(session);
}
function removeGhostsOwnedBy(loc) {
  const owner = keyOf(loc);
  for (const type of [GHOST, AREA_GHOST]) {
    for (const e of safe(() => overworld().getEntities({ type })) ?? []) {
      if (safe(() => e.getDynamicProperty(D_GHOST_OWNER)) === owner) safe(() => e.remove());
    }
  }
}
function clearSession(loc) {
  const session = sessions.get(keyOf(loc));
  if (session) {
    for (const cell of session.cells) if (cell.entity) safe(() => cell.entity?.remove());
    for (const cell of session.dynCells) if (cell.entity) safe(() => cell.entity?.remove());
    for (const area of session.areas) if (area.entity) safe(() => area.entity?.remove());
    sessions.delete(keyOf(loc));
  }
  removeGhostsOwnedBy(loc);
}
function pollSession(session) {
  refreshDynamic(session);
  let allSatisfied = true;
  for (const cell of session.cells) if (!pollCell(session, cell)) allSatisfied = false;
  for (const cell of session.dynCells) if (!pollCell(session, cell)) allSatisfied = false;
  for (const area of session.areas) if (!pollArea(session, area)) allSatisfied = false;
  if (allSatisfied) buildMachine(session);
}
function pollCell(session, cell) {
  const tid = safe(() => overworld().getBlock(cell.world)?.typeId);
  if (tid === cell.block) {
    if (cell.entity) {
      safe(() => cell.entity?.remove());
      cell.entity = void 0;
    }
    return true;
  }
  if (tid === void 0) return false;
  if (session.guidesHidden) {
    if (cell.entity) {
      safe(() => cell.entity?.remove());
      cell.entity = void 0;
    }
    return false;
  }
  if (!cell.entity || !cell.entity.isValid) {
    const isScreen = cell.block === SCREEN;
    const baked = cell.ghostBaked ?? (isScreen ? session.recipe.ghostBaked ?? SCREEN_GHOST_BAKED : 0);
    const rot2 = cabinetYaw(session.facing, baked);
    const pos = { x: cell.world.x + 0.5, y: cell.world.y, z: cell.world.z + 0.5 };
    cell.entity = safe(() => overworld().spawnEntity(GHOST, pos, { initialRotation: rot2 }));
    if (cell.entity) {
      setProp(cell.entity, P_GHOST_GEO, ghostGeoIndex(cell.block));
      safe(() => cell.entity?.setDynamicProperty(D_GHOST_OWNER, keyOf(session.coreLoc)));
    }
  }
  if (cell.entity) setProp(cell.entity, P_GHOST_STATE, tid === AIR ? 0 : 1);
  return false;
}
function refreshDynamic(session) {
  const recipe = session.recipe;
  if (!recipe.dynamic) return;
  const dyn = safe(() => recipe.dynamic({ coreLoc: session.coreLoc, facing: session.facing })) ?? {};
  const key = JSON.stringify(dyn);
  if (key === session.dynKey) return;
  session.dynKey = key;
  for (const c of session.dynCells) if (c.entity) safe(() => c.entity?.remove());
  for (const a of session.areas) if (a.dyn && a.entity) safe(() => a.entity?.remove());
  session.areas = session.areas.filter((a) => !a.dyn);
  session.dynCells = (dyn.cells ?? []).map((c) => cellState(session.coreLoc, session.facing, c));
  for (const a of dyn.areas ?? []) session.areas.push(areaStateOf(session.coreLoc, session.facing, a, true));
}
function areaAccepts(spec, tid) {
  return tid !== void 0 && (tid === spec.block || (spec.accepts?.(tid) ?? false));
}
function areaWants(spec) {
  return spec.acceptKey ? tr(spec.acceptKey) : nameText(spec.block);
}
function pollArea(session, area) {
  let placed = 0;
  let foreign = false;
  for (const c of area.cells) {
    const tid = safe(() => overworld().getBlock(c)?.typeId);
    if (tid === void 0) return area.done || area.spec.optional === true;
    if (areaAccepts(area.spec, tid)) placed++;
    else if (tid !== AIR) foreign = true;
  }
  if (placed >= area.cells.length) {
    area.done = true;
    if (area.entity) {
      safe(() => area.entity?.remove());
      area.entity = void 0;
    }
    return true;
  }
  area.done = false;
  if (session.guidesHidden) {
    if (area.entity) {
      safe(() => area.entity?.remove());
      area.entity = void 0;
    }
  } else {
    spawnAreaGhost(session, area);
    if (area.entity) setProp(area.entity, P_GHOST_STATE, !area.spec.optional && foreign ? 1 : 0);
  }
  return area.spec.optional === true;
}
function fillArea(session, area, blockId = area.spec.block) {
  for (const c of area.cells) placeCell(c, blockId, offsetFacing(session.facing, area.spec.facingOffset));
  puff(area.center);
}
function spawnAreaGhost(session, area) {
  if (area.entity && area.entity.isValid) return;
  const rot2 = cabinetYaw(session.facing, area.spec.ghostBaked ?? 0);
  area.entity = safe(() => overworld().spawnEntity(AREA_GHOST, area.center, { initialRotation: rot2 }));
  if (!area.entity) return;
  safe(() => area.entity?.setDynamicProperty(D_GHOST_OWNER, keyOf(session.coreLoc)));
  setProp(area.entity, P_AREA_W, area.spec.w);
  setProp(area.entity, P_AREA_H, area.spec.h);
  setProp(area.entity, P_AREA_D, area.spec.d);
  setProp(area.entity, P_GHOST_MODE, area.spec.optional ? 2 : 1);
}
function findArea(ghostId) {
  for (const session of sessions.values()) {
    const area = session.areas.find((a) => a.entity?.id === ghostId);
    if (area) return { session, area };
  }
  return void 0;
}
function fillAreaForPlayer(session, area, player) {
  if (area.done) return false;
  const hand = mainhand(player);
  const held = hand.item;
  const need = area.cells.length;
  if (!held || !areaAccepts(area.spec, held.typeId)) {
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(trWith("vol_arcade.build.fill_need", need, areaWants(area.spec)))));
    return false;
  }
  const creative = player.getGameMode() === GameMode.Creative;
  if (!creative && held.amount < need) {
    safe(
      () => player.onScreenDisplay.setActionBar(
        __i18n.M(trWith("vol_arcade.build.fill_short", need, areaWants(area.spec), held.amount))
      )
    );
    return false;
  }
  fillArea(session, area, held.typeId);
  if (!creative) consumeN(hand, need);
  area.done = true;
  if (area.entity) {
    safe(() => area.entity?.remove());
    area.entity = void 0;
  }
  pollSession(session);
  return true;
}
function onAreaInteract(areaGhost, player) {
  if (safe(() => player.isValid) !== true) return;
  ghostTouch.set(player.id, currentTick());
  const found = findArea(areaGhost.id);
  if (found) fillAreaForPlayer(found.session, found.area, player);
}
function placeHeldIntoArea(session, player) {
  const held = mainhand(player).item;
  if (!held) return false;
  for (const area of session.areas) {
    if (!area.done && areaAccepts(area.spec, held.typeId)) {
      fillAreaForPlayer(session, area, player);
      return true;
    }
  }
  return false;
}
function buildMachine(session) {
  const { coreLoc, facing, recipe } = session;
  const st = getState(coreLoc);
  if (!st || st.built) {
    sessions.delete(keyOf(coreLoc));
    removeGhostsOwnedBy(coreLoc);
    return;
  }
  const base = worldCell(coreLoc, facing, recipe.cabinetOffset);
  const cabPos = { x: base.x + 0.5, y: base.y, z: base.z + 0.5 };
  const cabYaw = cabinetYaw(facing, recipe.bakedFrontYaw ?? 0);
  const cabinet = safe(() => overworld().spawnEntity(recipe.cabinet, cabPos, { initialRotation: cabYaw }));
  if (!cabinet) return;
  const anchors2 = [];
  for (const cell of [...session.cells, ...session.dynCells]) {
    if (cell.entity) safe(() => cell.entity?.remove());
    puff(cell.world);
    if (cell.keep) anchors2.push({ x: cell.world.x, y: cell.world.y, z: cell.world.z, block: cell.block });
    else safe(() => overworld().setBlockType(cell.world, AIR));
  }
  const region = [];
  for (const area of session.areas) {
    if (area.entity) safe(() => area.entity?.remove());
    for (const c of area.cells) {
      if (area.spec.keep) {
        const tid = safe(() => overworld().getBlock(c)?.typeId);
        if (areaAccepts(area.spec, tid)) region.push({ x: c.x, y: c.y, z: c.z, block: tid });
      } else {
        safe(() => overworld().setBlockType(c, AIR));
      }
    }
  }
  const coreCell = { x: Math.floor(coreLoc.x), y: Math.floor(coreLoc.y), z: Math.floor(coreLoc.z) };
  puff(coreCell);
  safe(() => overworld().setBlockType(coreCell, AIR));
  for (const f of recipe.fill ?? []) {
    const w = worldCell(coreLoc, facing, f);
    placeCell(w, f.block, offsetFacing(facing, f.facingOffset));
    if (!(w.x === coreCell.x && w.y === coreCell.y && w.z === coreCell.z)) puff(w);
    anchors2.push({ x: w.x, y: w.y, z: w.z, block: f.block });
  }
  registerBuiltMachine(cabinet, recipe.cartridge, anchors2, false);
  if (region.length > 0) safe(() => cabinet.setDynamicProperty(M_REGION, JSON.stringify(region)));
  setState(coreLoc, void 0);
  buildSound(coreCell, "vol_arcade.build.complete");
  if (recipe.onBuilt) safe(() => recipe.onBuilt({ cabinet, coreLoc, facing }));
  sessions.delete(keyOf(coreLoc));
  removeGhostsOwnedBy(coreLoc);
}
var anchorToCabinet = /* @__PURE__ */ new Map();
function registerBuiltMachine(cabinet, cart, cells, egg) {
  safe(() => {
    cabinet.setDynamicProperty(M_CART, cart);
    cabinet.setDynamicProperty(M_EGG, egg);
    cabinet.setDynamicProperty(M_CELLS, JSON.stringify(cells));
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
  const cart = safe(() => cabinet.getDynamicProperty(M_CART));
  const recipe = typeof cart === "string" ? recipes.get(cart) : void 0;
  const egg = safe(() => cabinet.getDynamicProperty(M_EGG)) === true;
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
      puff(here);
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
  puff(at);
  if (!egg && !creative) {
    const drop = breaker?.dimension ?? dim;
    const dropAt = { x: at.x, y: at.y + 0.5, z: at.z };
    if (typeof cart === "string") safe(() => drop.spawnItem(new ItemStack(cart, 1), dropAt));
    safe(() => drop.spawnItem(new ItemStack(CORE, 1), dropAt));
  }
  if (recipe?.onDestroy) safe(() => recipe.onDestroy({ cabinet }));
  safe(() => cabinet.remove());
}
function openModifyForm(cabinet, player, cart) {
  const recipe = recipes.get(cart);
  const form = new CustomForm(player, machineTitle(recipe));
  if (recipe?.desc) form.label(__i18n.M(tr(recipe.desc)));
  const toggles = (recipe?.toggles ?? []).map((t) => ({
    t,
    obs: new ObservableBoolean(getBoolPref(player, t.prop, t.default), { clientWritable: true })
  }));
  const sliders = (recipe?.sliders ?? []).map((sl) => ({
    sl,
    obs: new ObservableNumber(getNumPref(player, sl.prop, sl.default), { clientWritable: true })
  }));
  if (toggles.length > 0 || sliders.length > 0) {
    form.divider();
    for (const { t, obs } of toggles) form.toggle(__i18n.M(tr(t.label)), obs);
    for (const { sl, obs } of sliders) form.slider(__i18n.M(tr(sl.label)), obs, sl.min, sl.max, { step: sl.step });
  }
  form.divider();
  const game = recipe?.leaderboard;
  if (game) {
    const title = machineTitle(recipe);
    form.button(
      __i18n.M(tr("vol_arcade.build.leaderboard")),
      () => system6.run(() => {
        safe(() => form.close());
        system6.runTimeout(() => openLeaderboardForm(player, game, title), 1);
      })
    );
  }
  if (player.getGameMode() !== GameMode.Adventure) {
    form.button(
      __i18n.M(tr("vol_arcade.build.destroy")),
      () => system6.run(() => {
        destroyMachine(cabinet, player);
        safe(() => form.close());
      })
    );
  }
  form.closeButton();
  const persist = () => {
    for (const { t, obs } of toggles) safe(() => player.setDynamicProperty(t.prop, obs.getData()));
    for (const { sl, obs } of sliders) safe(() => player.setDynamicProperty(sl.prop, obs.getData()));
  };
  safe(
    () => form.show().then(persist).catch(() => {
    })
  );
}
function getBoolPref(player, prop, def) {
  const v = safe(() => player.getDynamicProperty(prop));
  return typeof v === "boolean" ? v : def;
}
function getNumPref(player, prop, def) {
  const v = safe(() => player.getDynamicProperty(prop));
  return typeof v === "number" ? v : def;
}
var WIN_COUNT_GAMES = /* @__PURE__ */ new Set(["hockey", "claw"]);
function openLeaderboardForm(player, gameId, title) {
  const entries = getLeaderboard(gameId, 10);
  const form = new CustomForm(player, title);
  form.header(__i18n.M(tr("vol_arcade.build.lb_header")));
  form.divider();
  if (entries.length === 0) {
    form.label(__i18n.M(tr("vol_arcade.build.lb_empty")));
    form.divider();
  } else {
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      form.label({"rawtext":[{"text":"§e"},__i18n.T(i + 1),{"text":". §r "},__i18n.T(e.name),{"text":" §7-§r §a"},__i18n.T(e.score)]});
      form.divider();
    }
  }
  const label = WIN_COUNT_GAMES.has(gameId) ? "vol_arcade.build.lb_wins" : "vol_arcade.build.lb_best";
  form.label(__i18n.M(tr(label, getHighscore(gameId, player))));
  form.closeButton();
  safe(() => form.show().catch(() => {
  }));
}
function showTipPopup(player, body) {
  system6.runTimeout(() => {
    if (safe(() => player.isValid) !== true) return;
    const form = new CustomForm(player, tr("vol_arcade.tip.title"));
    form.label(__i18n.M(body));
    form.button(__i18n.M(tr("vol_arcade.tip.ok")), () => system6.run(() => safe(() => form.close())));
    safe(() => form.show().catch(() => {
    }));
  }, 6);
}
var TIP_MODIFY = "vol_arcade:tip_modify_shown";
function showFirstPlayTip(player) {
  if (safe(() => player.getDynamicProperty(TIP_MODIFY)) === true) return;
  safe(() => player.setDynamicProperty(TIP_MODIFY, true));
  showTipPopup(player, tr("vol_arcade.tip.modify"));
}
function handleSneakModify(cabinet, player) {
  const cart = safe(() => cabinet.getDynamicProperty(M_CART));
  if (typeof cart !== "string") return false;
  openModifyForm(cabinet, player, cart);
  return true;
}
function findGhostCell(ghostId) {
  for (const session of sessions.values()) {
    const cell = [...session.cells, ...session.dynCells].find((c) => c.entity?.id === ghostId);
    if (cell) return { session, cell };
  }
  return void 0;
}
function onGhostInteract(ghost, player) {
  if (safe(() => player.isValid) !== true) return;
  ghostTouch.set(player.id, currentTick());
  const found = findGhostCell(ghost.id);
  if (!found) return;
  const { session, cell } = found;
  const hand = mainhand(player);
  if (!hand.item || hand.item.typeId !== cell.block) {
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(trWith("vol_arcade.build.hold_place", nameText(cell.block)))));
    return;
  }
  if (!placeCell(cell.world, cell.block, offsetFacing(session.facing, cell.facingOffset))) return;
  if (player.getGameMode() !== GameMode.Creative) consumeOne(hand);
  safe(() => ghost.remove());
  cell.entity = void 0;
  pollSession(session);
}
function teardown(loc, refundTo) {
  const state = getState(loc);
  clearSession(loc);
  if (state?.cart) {
    const at = { x: loc.x + 0.5, y: loc.y + 0.5, z: loc.z + 0.5 };
    safe(() => (refundTo?.dimension ?? overworld()).spawnItem(new ItemStack(state.cart, 1), at));
  }
  setState(loc, void 0);
}
function recoverMachines() {
  anchorToCabinet.clear();
  const cabTypes = new Set([...recipes.values()].map((r) => r.cabinet));
  for (const e of safe(() => [...overworld().getEntities()]) ?? []) {
    if (!cabTypes.has(e.typeId)) continue;
    for (const c of machineCells(e)) anchorToCabinet.set(posKey(c.x, c.y, c.z), e.id);
  }
}
function recover() {
  removeEntitiesOfTypes([GHOST, AREA_GHOST]);
  recoverMachines();
  for (const id of world4.getDynamicPropertyIds()) {
    if (!id.startsWith(PROP_PREFIX2)) continue;
    const raw2 = world4.getDynamicProperty(id);
    if (typeof raw2 !== "string") continue;
    const state = safe(() => JSON.parse(raw2));
    if (!state) continue;
    const coords = id.slice(PROP_PREFIX2.length).split(",").map(Number);
    if (coords.length !== 3 || coords.some((n) => Number.isNaN(n))) continue;
    const loc = { x: coords[0], y: coords[1], z: coords[2] };
    const core = safe(() => overworld().getBlock(loc));
    if (core === void 0) continue;
    if (core.typeId !== CORE) {
      setState(loc, void 0);
      continue;
    }
    if (!state.built) {
      const recipe = recipes.get(state.cart);
      if (recipe) {
        let facing = state.facing;
        if (facing === void 0) {
          facing = blockFacing(core);
          state.facing = facing;
          setState(loc, state);
        }
        buildSession(loc, recipe, facing);
      }
    }
  }
}
function initBuildSystem() {
  recover();
  system6.runTimeout(recover, 60);
  world4.afterEvents.playerLeave.subscribe((e) => ghostTouch.delete(e.playerId));
  system6.runInterval(() => {
    if (sessions.size === 0) return;
    for (const session of [...sessions.values()]) {
      const core = safe(() => overworld().getBlock(session.coreLoc));
      if (core && core.typeId !== CORE) {
        clearSession(session.coreLoc);
        setState(session.coreLoc, void 0);
        continue;
      }
      pollSession(session);
    }
  }, POLL_TICK);
  world4.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    const t = e.target?.typeId;
    if (t !== GHOST && t !== AREA_GHOST) return;
    const target = e.target;
    const player = e.player;
    system6.run(() => t === AREA_GHOST ? onAreaInteract(target, player) : onGhostInteract(target, player));
  });
  world4.afterEvents.entityHitEntity.subscribe((e) => {
    const t = e.hitEntity?.typeId;
    if (t !== GHOST && t !== AREA_GHOST || !(e.damagingEntity instanceof Player3)) return;
    if (t === AREA_GHOST) onAreaInteract(e.hitEntity, e.damagingEntity);
    else onGhostInteract(e.hitEntity, e.damagingEntity);
  });
  world4.afterEvents.entitySpawn.subscribe((e) => {
    const info = PLACERS[e.entity.typeId];
    if (!info) return;
    const placer = e.entity;
    system6.run(() => finalizePlacer(placer, info));
  });
  world4.afterEvents.playerBreakBlock.subscribe((e) => {
    const loc = e.block.location;
    if (e.brokenBlockPermutation.type.id === CORE) {
      teardown(loc, e.player);
      return;
    }
    const key = posKey(loc.x, loc.y, loc.z);
    const cabId = anchorToCabinet.get(key);
    if (!cabId) return;
    const cab = world4.getEntity(cabId);
    if (cab) destroyMachine(cab, e.player);
    else anchorToCabinet.delete(key);
  });
}
system6.beforeEvents.startup.subscribe((event) => {
  event.blockComponentRegistry.registerCustomComponent("vol_arcade:cabinet_core", {
    onPlayerInteract: onCoreComponentInteract
  });
});

// scripts/core/anchor.ts
var ANCHOR = "vol_arcade:anchor";
var NO_WATCH = "vol_arcade:no_anchor";
var OWNER = "vol_arcade:owner";
var CHECK_TICKS = 60;
var EPS2 = 0.05 * 0.05;
var PRUNE_SWEEPS = 30;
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
var sweep = 0;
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
  system7.runInterval(() => {
    const cabinets = machineCabinetTypes();
    const entities = findEntities({ families: ["inv"] });
    const seen = ++sweep % PRUNE_SWEEPS === 0 ? /* @__PURE__ */ new Set() : void 0;
    for (const e of entities) {
      const id = safe(() => e.id);
      if (!id) continue;
      seen?.add(id);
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
    if (seen) {
      for (const id of cache.keys()) if (!seen.has(id)) cache.delete(id);
    }
  }, CHECK_TICKS);
}
function removeWithPuff(e) {
  const loc = safe(() => e.location);
  if (loc) safe(() => e.dimension.spawnParticle(SMOKE2, { x: loc.x, y: loc.y + 0.3, z: loc.z }));
  safe(() => e.remove());
}

// scripts/core/portal_fx.ts
import { system as system8, world as world6, Player as Player5, EasingType } from "@minecraft/server";
var CHARGE_TICKS = 40;
var SOUND = "vol_arcade.portal.enter";
var DIGITS = "vol_arcade:portal_digits";
var FADE_COLOR = { red: 0, green: 0.722, blue: 0.929 };
var FADE_LEAD = 10;
var FADE_IN = 0.5;
var FADE_HOLD = 0.2;
var FADE_OUT = 0.5;
var FOV_LEAD = 15;
var FOV_TARGET = 110;
var FOV_EASE = 0.75;
var FOV_RESET_EASE = 0.25;
var TICK = 5;
var charging = /* @__PURE__ */ new Map();
function isCharging(playerId) {
  return charging.has(playerId);
}
function beginWindup(player, w) {
  if (charging.has(player.id)) return;
  charging.set(player.id, { ...w, at: currentTick() + CHARGE_TICKS, fov: false, fade: false });
  safe(() => player.addEffect("nausea", CHARGE_TICKS + 20, { amplifier: 0, showParticles: false }));
  safe(() => player.playSound(SOUND));
  emitDigits(player);
}
function cancelWindup(player, id) {
  charging.delete(id);
  if (!player) return;
  safe(() => player.removeEffect("nausea"));
  safe(() => player.camera.clear());
  safe(() => player.camera.setFov({ easeOptions: { easeTime: FOV_RESET_EASE, easeType: EasingType.InOutSine } }));
}
function cancelAllWindups() {
  for (const id of [...charging.keys()]) cancelWindup(playerById(id), id);
}
function emitDigits(player) {
  const at = safe(() => player.location);
  if (at) safe(() => player.dimension.spawnParticle(DIGITS, at));
}
function poll() {
  if (charging.size === 0) return;
  const now = currentTick();
  for (const [id, state] of [...charging]) {
    const player = playerById(id);
    if (!player || !safe(() => state.hold(player))) {
      cancelWindup(player, id);
      continue;
    }
    if (now < state.at) {
      if (!state.fov && now >= state.at - FOV_LEAD) {
        state.fov = true;
        safe(
          () => player.camera.setFov({ fov: FOV_TARGET, easeOptions: { easeTime: FOV_EASE, easeType: EasingType.InOutSine } })
        );
      }
      if (!state.fade && now >= state.at - FADE_LEAD) {
        state.fade = true;
        safe(
          () => player.camera.fade({
            fadeColor: FADE_COLOR,
            fadeTime: { fadeInTime: FADE_IN, holdTime: FADE_HOLD, fadeOutTime: FADE_OUT }
          })
        );
      }
      emitDigits(player);
      continue;
    }
    charging.delete(id);
    safe(() => player.removeEffect("nausea"));
    safe(() => player.camera.setFov());
    safe(() => state.arrive(player));
  }
}
function playerById(id) {
  const e = safe(() => world6.getEntity(id));
  return e instanceof Player5 ? e : void 0;
}
function initPortalFx() {
  system8.runInterval(poll, TICK);
  world6.afterEvents.playerSpawn.subscribe((e) => cancelWindup(e.player, e.player.id));
}

// scripts/core/arcade_dim.ts
var ARCADE_DIM = "vol_arcade:arcade";
var EXIT = "vol_arcade:arcade_exit";
var ORIGIN_PROP = "vol_arcade:arcade_origin";
var GREETED_PROP = "vol_arcade:arcade_greeted";
var VENUE_Y = 64;
var STRUCTURES = [
  { id: "vol_arcade:pocket_arcade_entrance", at: { x: 0, y: VENUE_Y, z: 0 } },
  { id: "vol_arcade:pocket_arcade_arcade", at: { x: 19, y: VENUE_Y, z: -28 } },
  { id: "vol_arcade:pocket_arcade_bowling", at: { x: 65, y: VENUE_Y, z: -23 } }
];
var SPAWN = { x: 3, y: VENUE_Y + 9, z: 3 };
var SPAWN_ROT = { x: 0, y: -90 };
var VENUE_FROM = { x: -8, y: VENUE_Y - 8, z: -36 };
var VENUE_TO = { x: 96, y: VENUE_Y + 32, z: 32 };
var TICK_AREA = "arcade_venue";
var RELEASE_TICKS = 100;
var BUILT_FLAG = "vol_arcade:venue_built";
var VENUE_VERSION = 1;
var INTERNALS = [
  "vol_arcade:hockey_puck",
  "vol_arcade:hockey_disc",
  "vol_arcade:claw_plushie",
  "vol_arcade:ball_drop_ball",
  "vol_arcade:ball_drop_bucket",
  "vol_arcade:memory_button",
  "vol_arcade:memory_button_front",
  "vol_arcade:memory_starter",
  "vol_arcade:bowling_pin",
  "vol_arcade:bowling_roller",
  "vol_arcade:bowling_return",
  "vol_arcade:bowling_sorter",
  "vol_arcade:dino_object",
  "vol_arcade:dance_arrow",
  "vol_arcade:core_ghost",
  "vol_arcade:core_area_ghost",
  "vol_arcade:ticket_dispenser"
];
function purgeInternals(dim) {
  let n = 0;
  for (const type of INTERNALS) {
    for (const e of safe(() => dim.getEntities({ type })) ?? []) {
      safe(() => e.remove());
      n++;
    }
  }
  return n;
}
system9.beforeEvents.startup.subscribe((event) => {
  event.dimensionRegistry.registerCustomDimension(ARCADE_DIM);
  event.blockComponentRegistry.registerCustomComponent(EXIT, {
    onStepOn: (e) => {
      const p = e.entity;
      if (!(p instanceof Player6)) return;
      system9.run(() => beginWindup(p, { hold: onExitBlock, arrive: exitArcade }));
    }
  });
  event.customCommandRegistry.registerCommand(
    {
      name: "vol_arcade:fix_pocket_arcade",
      description: "Clear the Pocket Arcade venue and place it again from its structures.",
      permissionLevel: CommandPermissionLevel2.GameDirectors,
      cheatsRequired: true
    },
    (origin) => {
      const player = origin.sourceEntity instanceof Player6 ? origin.sourceEntity : void 0;
      system9.run(() => void rebuildVenue(player));
      return { status: CustomCommandStatus2.Success };
    }
  );
});
async function rebuildVenue(player) {
  safe(() => world7.setDynamicProperty(BUILT_FLAG, 0));
  await ensureVenue();
  const msg = `\xA7a[arcade] venue rebuilt at v${VENUE_VERSION} from ${STRUCTURES.length} structures.`;
  if (player) safe(() => player.sendMessage(__i18n.M(msg)));
  else safe(() => world7.sendMessage(__i18n.M(msg)));
}
async function enterArcade(player, returnTo) {
  if (safe(() => player.getDynamicProperty(ORIGIN_PROP)) !== void 0) return;
  const loc = returnTo?.loc ?? safe(() => player.location);
  const rot2 = returnTo?.rot ?? safe(() => player.getRotation());
  const dimId = safe(() => player.dimension.id);
  const gm = safe(() => player.getGameMode()) ?? GameMode2.Survival;
  if (!loc || !rot2 || !dimId) return;
  safe(() => player.setDynamicProperty(ORIGIN_PROP, `${dimId}|${loc.x},${loc.y},${loc.z}|${rot2.x},${rot2.y}|${gm}`));
  await ensureVenue();
  safe(() => player.teleport(SPAWN, { dimension: world7.getDimension(ARCADE_DIM), rotation: SPAWN_ROT }));
  safe(() => player.setGameMode(GameMode2.Adventure));
  if (safe(() => player.getDynamicProperty(GREETED_PROP)) !== true) {
    safe(() => player.setDynamicProperty(GREETED_PROP, true));
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.arcade.enter"))));
  }
}
function onExitBlock(player) {
  const at = safe(() => player.location);
  if (!at) return false;
  const below = safe(() => player.dimension.getBlock({ x: at.x, y: at.y - 0.1, z: at.z }));
  return safe(() => below?.typeId) === EXIT;
}
function exitArcade(player) {
  const raw2 = safe(() => player.getDynamicProperty(ORIGIN_PROP));
  if (typeof raw2 !== "string") return;
  const [dimId, pos, rot2, gm] = raw2.split("|");
  const [x, y, z] = pos.split(",").map(Number);
  const [rx, ry] = rot2.split(",").map(Number);
  const dim = safe(() => world7.getDimension(dimId));
  if (dim && [x, y, z, rx, ry].every((n) => !Number.isNaN(n))) {
    safe(() => player.teleport({ x, y, z }, { dimension: dim, rotation: { x: rx, y: ry } }));
  }
  safe(() => player.setGameMode(parseGameMode(gm)));
  safe(() => player.setDynamicProperty(ORIGIN_PROP, void 0));
}
function parseGameMode(s) {
  return Object.values(GameMode2).includes(s) ? s : GameMode2.Survival;
}
async function ensureVenue() {
  const dim = world7.getDimension(ARCADE_DIM);
  const placed = placedVersion();
  if (placed >= VENUE_VERSION) return;
  await holdVenueChunks();
  cancelAllWindups();
  clearVenue(dim);
  for (const s of STRUCTURES) {
    safe(() => world7.structureManager.place(s.id, dim, s.at, { includeEntities: true, includeBlocks: true }));
  }
  purgeInternals(dim);
  reanchorDimension(dim);
  for (const cab of safe(() => dim.getEntities({ families: ["inv"] })) ?? []) {
    reprovisionCabinet(cab);
  }
  safe(() => world7.setDynamicProperty(BUILT_FLAG, VENUE_VERSION));
  for (const p of world7.getAllPlayers()) {
    if (safe(() => p.dimension.id) !== ARCADE_DIM) continue;
    safe(() => p.teleport(SPAWN, { dimension: dim, rotation: SPAWN_ROT }));
    safe(() => p.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.arcade.rebuilt"))));
  }
  system9.runTimeout(releaseVenueChunks, RELEASE_TICKS);
}
async function holdVenueChunks() {
  if (safe(() => world7.tickingAreaManager.hasTickingArea(TICK_AREA)) === true) return;
  try {
    await world7.tickingAreaManager.createTickingArea(TICK_AREA, {
      dimension: world7.getDimension(ARCADE_DIM),
      from: VENUE_FROM,
      to: VENUE_TO
    });
  } catch {
  }
}
function releaseVenueChunks() {
  if (safe(() => world7.tickingAreaManager.hasTickingArea(TICK_AREA)) !== true) return;
  safe(() => world7.tickingAreaManager.removeTickingArea(TICK_AREA));
}
function placedVersion() {
  const raw2 = safe(() => world7.getDynamicProperty(BUILT_FLAG));
  return typeof raw2 === "number" ? raw2 : 0;
}
function clearVenue(dim) {
  let n = 0;
  for (const e of safe(() => dim.getEntities({ families: ["inv"] })) ?? []) {
    if (safe(() => e.remove()) !== void 0) n++;
  }
  return n;
}
function initArcadeDim() {
  system9.run(releaseVenueChunks);
  world7.afterEvents.playerSpawn.subscribe((e) => {
    const p = e.player;
    if (safe(() => p.getDynamicProperty(ORIGIN_PROP)) === void 0) return;
    if (safe(() => p.dimension.id) === ARCADE_DIM) {
      void ensureVenue().catch(() => void 0);
      safe(() => p.setGameMode(GameMode2.Adventure));
    } else {
      exitArcade(p);
    }
  });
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

// scripts/core/guide_book.ts
import { world as world8, system as system11, Player as Player7, ItemStack as ItemStack2 } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
var GUIDE_ITEM = "vol_arcade:guide_book";
var GIVEN_FLAG = "vol_arcade:guide_given";
var ICON_BOOK = "textures/volcano/arcade/ui/guide/getting_started";
var ICON_CORE = "textures/volcano/arcade/ui/guide/building";
var ICON_TICKET = "textures/volcano/arcade/ui/guide/tickets";
var ICON_NEON = "textures/volcano/arcade/ui/guide/decor";
var ICON_CART = "textures/volcano/arcade/ui/guide/games";
var ICON_POCKET = "textures/volcano/arcade/ui/guide/pocket_arcade";
var ICON_SOCIAL = "textures/volcano/arcade/ui/guide/community";
var ICON_GAME = "textures/volcano/arcade/ui/guide/games/";
var GAMES = [
  {
    name: "entity.vol_arcade:dino_main.name",
    desc: "vol_arcade.dino.desc",
    icon: ICON_GAME + "cartridge_dino",
    cartridge: "vol_arcade:cartridge_dino"
  },
  {
    name: "entity.vol_arcade:dance_main.name",
    desc: "vol_arcade.dance.desc",
    icon: ICON_GAME + "cartridge_dance",
    cartridge: "vol_arcade:cartridge_dance"
  },
  {
    name: "entity.vol_arcade:bonk_main.name",
    desc: "vol_arcade.bonk.desc",
    icon: ICON_GAME + "cartridge_bonk",
    cartridge: "vol_arcade:cartridge_bonk"
  },
  {
    name: "entity.vol_arcade:bowling_main.name",
    desc: "vol_arcade.bowling.desc",
    icon: ICON_GAME + "cartridge_bowling",
    cartridge: "vol_arcade:cartridge_bowling"
  },
  {
    name: "entity.vol_arcade:hockey_main.name",
    desc: "vol_arcade.hockey.desc",
    icon: ICON_GAME + "cartridge_hockey",
    cartridge: "vol_arcade:cartridge_hockey"
  },
  {
    name: "entity.vol_arcade:memory_main.name",
    desc: "vol_arcade.memory.desc",
    icon: ICON_GAME + "cartridge_memory",
    cartridge: "vol_arcade:cartridge_memory"
  },
  {
    name: "entity.vol_arcade:ball_drop_main.name",
    desc: "vol_arcade.balldrop.desc",
    icon: ICON_GAME + "cartridge_ball_drop",
    cartridge: "vol_arcade:cartridge_balldrop"
  },
  {
    name: "entity.vol_arcade:claw_main.name",
    desc: "vol_arcade.claw.desc",
    icon: ICON_GAME + "cartridge_claw",
    cartridge: "vol_arcade:cartridge_claw"
  }
];
var CARTRIDGE_COST = {
  "vol_arcade:cartridge_dino": [
    { count: 4, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    { count: 1, item: "gold_ingot" },
    { count: 1, item: "iron_boots" }
  ],
  "vol_arcade:cartridge_dance": [
    { count: 5, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    { count: 1, item: "noteblock" }
  ],
  "vol_arcade:cartridge_bonk": [
    { count: 4, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    { count: 1, item: "leather_helmet" },
    { count: 1, item: "cocoa_beans" }
  ],
  "vol_arcade:cartridge_bowling": [
    { count: 5, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    {
      count: 1,
      item: "vol_arcade:bowling_pindeck",
      sub: [
        { count: 4, item: "white_dye" },
        { count: 1, item: "redstone_torch" }
      ]
    }
  ],
  "vol_arcade:cartridge_hockey": [
    { count: 3, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    { count: 1, item: "iron_bars" },
    { count: 1, item: "red_dye" },
    { count: 1, item: "blue_dye" }
  ],
  "vol_arcade:cartridge_balldrop": [
    { count: 4, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    {
      count: 1,
      item: "vol_arcade:cabinet_tube",
      sub: [
        { count: 6, item: "cobblestone" },
        { count: 1, item: "cobblestone_wall" }
      ]
    },
    { count: 1, item: "egg" }
  ],
  "vol_arcade:cartridge_claw": [
    { count: 4, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    { count: 1, item: "stick" },
    { count: 1, item: "tripwire_hook" }
  ],
  "vol_arcade:cartridge_memory": [
    { count: 5, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    { count: 1, item: "repeater" }
  ],
  // Not a game, but it is built the same way, so the Pocket Arcade page reuses this table.
  "vol_arcade:cartridge_pocket_arcade": [
    { count: 5, item: "copper_ingot" },
    { count: 3, item: "redstone" },
    { count: 1, item: "ender_pearl" }
  ]
};
var PORTAL_CART = "vol_arcade:cartridge_pocket_arcade";
var CORE_COST = [
  { count: 6, item: "obsidian" },
  { count: 1, item: "hopper" },
  { count: 1, item: "iron_ingot" },
  { count: 1, item: "redstone" }
];
function costLines(items) {
  return items.flatMap((i) => [`
\xA77  ${i.count}x \xA7f`, nameText(i.item), ...i.sub ? subParts(i.sub) : []]);
}
function subParts(sub) {
  const parts = [" \xA78("];
  sub.forEach((s, k) => parts.push(k > 0 ? ` + ${s.count}x ` : `${s.count}x `, nameText(s.item)));
  parts.push(")");
  return parts;
}
function buildLines(build) {
  return build.flatMap((b) => [`
\xA77  ${b.count}x \xA7f`, b.label]);
}
function gameBody(g) {
  const parts = [tr(g.desc)];
  const cost = CARTRIDGE_COST[g.cartridge];
  if (cost) parts.push("\n\n", tr("vol_arcade.guide.craft.cartridge"), ...costLines(cost));
  const build = buildRequirements(g.cartridge);
  if (build.length > 0) {
    parts.push("\n\n", tr("vol_arcade.guide.craft.build"));
    parts.push(...buildLines(build));
  }
  parts.push("\n\n", tr("vol_arcade.guide.craft.note"));
  return raw(...parts);
}
function present(form, player, handlers) {
  safe(
    () => form.show(player).then((r) => {
      if (r.canceled || r.selection === void 0) return;
      const next = handlers[r.selection];
      if (next) system11.run(() => next());
    }).catch(() => {
    })
  );
}
function showBuildPage(player) {
  const body = raw(
    tr("vol_arcade.guide.build.body"),
    "\n\n",
    tr("vol_arcade.guide.craft.core"),
    ...costLines(CORE_COST)
  );
  const form = new ActionFormData().title(__i18n.M(tr("vol_arcade.guide.build.title"))).body(__i18n.M(body)).button(__i18n.M(tr("vol_arcade.guide.back")));
  present(form, player, [() => showMain(player)]);
}
function showPocketPage(player) {
  const parts = [tr("vol_arcade.guide.pocket.body")];
  const cost = CARTRIDGE_COST[PORTAL_CART];
  if (cost) parts.push("\n\n", tr("vol_arcade.guide.craft.cartridge"), ...costLines(cost));
  const build = buildRequirements(PORTAL_CART);
  if (build.length > 0) {
    parts.push("\n\n", tr("vol_arcade.guide.craft.build"));
    parts.push(...buildLines(build));
  }
  const form = new ActionFormData().title(__i18n.M(tr("vol_arcade.guide.pocket.title"))).body(__i18n.M(raw(...parts))).button(__i18n.M(tr("vol_arcade.guide.back")));
  present(form, player, [() => showMain(player)]);
}
function showGamePage(player, g) {
  const form = new ActionFormData().title(__i18n.M(tr(g.name))).body(__i18n.M(gameBody(g))).button(__i18n.M(tr("vol_arcade.guide.back")));
  present(form, player, [() => showGames(player)]);
}
function showPage(player, titleKey, bodyKey, back) {
  const form = new ActionFormData().title(__i18n.M(tr(titleKey))).body(__i18n.M(tr(bodyKey))).button(__i18n.M(tr("vol_arcade.guide.back")));
  present(form, player, [back]);
}
function showGames(player) {
  const form = new ActionFormData().title(__i18n.M(tr("vol_arcade.guide.games.title"))).body(__i18n.M(tr("vol_arcade.guide.games.body")));
  for (const g of GAMES) form.button(__i18n.M(tr(g.name)), g.icon);
  form.button(__i18n.M(tr("vol_arcade.guide.back")));
  const handlers = GAMES.map((g) => () => showGamePage(player, g));
  handlers.push(() => showMain(player));
  present(form, player, handlers);
}
function showMain(player) {
  const form = new ActionFormData().title(__i18n.M(tr("vol_arcade.guide.title"))).body(__i18n.M(tr("vol_arcade.guide.pick"))).button(__i18n.M(tr("vol_arcade.guide.start.title")), ICON_BOOK).button(__i18n.M(tr("vol_arcade.guide.build.title")), ICON_CORE).button(__i18n.M(tr("vol_arcade.guide.pocket.title")), ICON_POCKET).button(__i18n.M(tr("vol_arcade.guide.games.title")), ICON_CART).button(__i18n.M(tr("vol_arcade.guide.tickets.title")), ICON_TICKET).button(__i18n.M(tr("vol_arcade.guide.decor.title")), ICON_NEON).button(__i18n.M(tr("vol_arcade.guide.socials.title")), ICON_SOCIAL);
  present(form, player, [
    () => showPage(player, "vol_arcade.guide.start.title", "vol_arcade.guide.start.body", () => showMain(player)),
    () => showBuildPage(player),
    () => showPocketPage(player),
    () => showGames(player),
    () => showPage(player, "vol_arcade.guide.tickets.title", "vol_arcade.guide.tickets.body", () => showMain(player)),
    () => showPage(player, "vol_arcade.guide.decor.title", "vol_arcade.guide.decor.body", () => showMain(player)),
    () => showPage(player, "vol_arcade.guide.socials.title", "vol_arcade.guide.socials.body", () => showMain(player))
  ]);
}
function giveGuide(player) {
  const leftover = player.getComponent("minecraft:inventory")?.container?.addItem(new ItemStack2(GUIDE_ITEM, 1));
  if (leftover) safe(() => player.dimension.spawnItem(leftover, player.location));
  safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.guide.added"))));
}
function initGuideBook() {
  world8.afterEvents.itemUse.subscribe((e) => {
    if (e.itemStack?.typeId !== GUIDE_ITEM || !(e.source instanceof Player7)) return;
    const player = e.source;
    system11.run(() => showMain(player));
  });
  world8.afterEvents.playerSpawn.subscribe((e) => {
    if (!e.initialSpawn) return;
    if (world8.getDynamicProperty(GIVEN_FLAG) === true) return;
    world8.setDynamicProperty(GIVEN_FLAG, true);
    giveGuide(e.player);
  });
}

// scripts/core/ticket_dispenser.ts
import {
  world as world9,
  system as system12,
  ItemStack as ItemStack4,
  Player as Player9,
  CommandPermissionLevel as CommandPermissionLevel3,
  CustomCommandStatus as CustomCommandStatus3,
  CustomCommandParamType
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
  if (active.length === 0) return;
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
}
function initTicketDispenser() {
  removeEntitiesOfTypes([DISPENSER]);
  world9.afterEvents.entityLoad.subscribe((e) => {
    if (safe(() => e.entity.typeId) !== DISPENSER) return;
    if (active.some((a) => a.entity?.id === e.entity.id)) return;
    safe(() => e.entity.remove());
  });
  system12.runInterval(tick, 1);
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
system12.beforeEvents.startup.subscribe((event) => {
  event.customCommandRegistry.registerCommand(
    {
      name: "vol_arcade:dispense",
      description: "TEST: make the nearest arcade cabinet dispense N tickets (default 10).",
      permissionLevel: CommandPermissionLevel3.GameDirectors,
      cheatsRequired: true,
      optionalParameters: [{ name: "count", type: CustomCommandParamType.Integer }]
    },
    (origin, count) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player9)) {
        return { status: CustomCommandStatus3.Failure, message: "Run this as a player." };
      }
      const n = typeof count === "number" && count > 0 ? count : 10;
      system12.run(() => {
        const cab = nearestCabinet(player, 24);
        if (!cab) {
          safe(() => player.sendMessage({"rawtext":[{"text":"§c"},{"translate":"script.main.sendmessage_2"}]}));
          return;
        }
        dispenseTickets(cab, anchors.get(cab.typeId), n, 0);
      });
      return {
        status: CustomCommandStatus3.Success,
        message: `\xA7eDispensing \xA7l${n}\xA7r\xA7e tickets from the nearest cabinet.`
      };
    }
  );
});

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
var sessions2 = /* @__PURE__ */ new Map();
var gameOverUntil = /* @__PURE__ */ new Map();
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
      safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "Someone"))));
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
      const reward = scaleTickets(session.score, SCORE_PER_16);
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
      endGame(session, player);
    }
  }
}
system13.beforeEvents.startup.subscribe((event) => {
  event.customCommandRegistry.registerCommand(
    {
      name: "vol_arcade:dinodebug",
      description: "Toggle the Dino collision debug HUD (lane / hearts / score / object windows).",
      permissionLevel: CommandPermissionLevel4.GameDirectors,
      cheatsRequired: true
    },
    () => {
      debugEnabled = !debugEnabled;
      return {
        status: CustomCommandStatus4.Success,
        message: `Dino collision debug ${debugEnabled ? "\xA7aON" : "\xA7cOFF"}`
      };
    }
  );
});
function initDino() {
  ensureLeaderboard(GAME_ID, "\xA7eDino High Scores");
  registerTicketAnchor(MAIN, TICKET_LOC);
  cleanupDinoState();
  system13.runTimeout(cleanupDinoState, 60);
  for (const p of world10.getAllPlayers()) syncHighscore(GAME_ID, p);
  system13.runInterval(gameTick, TICK2);
  system13.runInterval(lockReapTick, 10);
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
  world10.afterEvents.playerSpawn.subscribe((event) => {
    syncHighscore(GAME_ID, event.player);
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
import { CustomForm as CustomForm2 } from "@minecraft/server-ui";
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
var sessions3 = /* @__PURE__ */ new Map();
var gameOverUntil2 = /* @__PURE__ */ new Map();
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
    y: loc.y + CAM_HEIGHT,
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
  setLook(player, true);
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
        safe(() => player.camera.clear());
      },
      Math.ceil(CAM_EASE_OUT * 20) + 2
    );
    pendingCamClear.set(player.id, handle);
  } else {
    safe(() => player.camera.clear());
  }
}
function showDanceIntro(player, cab) {
  const form = new CustomForm2(player, tr("vol_arcade.dance.intro_title"));
  form.label(__i18n.M(tr("vol_arcade.dance.intro_music")));
  form.button(__i18n.M(tr("vol_arcade.dance.intro_play")), () => system14.run(() => safe(() => form.close())));
  safe(
    () => form.show().then(() => {
      safe(() => player.setDynamicProperty(SEEN_INTRO, true));
      system14.run(() => {
        if (safe(() => cab.isValid) === true && !sessionOf(player.id)) startSession2(cab, player);
      });
    }).catch(() => {
    })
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
      const p = world11.getAllPlayers().find((pl) => pl.id === playerId);
      if (!p) return;
      safe(() => p.playMusic(MUSIC_SILENCE, { loop: false, fade: MUSIC_FADE_OUT, volume: MUSIC_VOLUME }));
      system14.runTimeout(
        () => {
          if (!sessionOf(playerId)) safe(() => p.stopMusic());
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
      const reward = scaleTickets(session.score, SCORE_PER_162);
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
    if (session.strikes >= MAX_STRIKES || session.score >= MAX_SCORE2) endGame2(session, player);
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
  for (const p of world11.getAllPlayers()) {
    if (sessionOf(p.id)) continue;
    safe(() => p.camera.clear());
    safe(() => p.camera.setFov());
    setLook(p, true);
    safe(() => p.stopMusic());
  }
}
system14.beforeEvents.startup.subscribe((e) => {
  e.blockComponentRegistry.registerCustomComponent("vol_arcade:dance_pad", {
    onStepOn: onPadStepOn,
    onStepOff: onPadStepOff
  });
});
function initDance() {
  ensureLeaderboard(GAME_ID2, "\xA7dBeat Rush High Scores");
  registerTicketAnchor(MAIN2, TICKET_LOC2);
  cleanupDanceState();
  system14.runTimeout(cleanupDanceState, 60);
  for (const p of world11.getAllPlayers()) syncHighscore(GAME_ID2, p);
  system14.runInterval(danceTick, TICK3);
  system14.runInterval(lockReapTick2, LOCK_TICK);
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
  world11.afterEvents.playerSpawn.subscribe((event) => {
    syncHighscore(GAME_ID2, event.player);
    if (!sessionOf(event.player.id)) {
      setLook(event.player, true);
      safe(() => event.player.camera.clear());
      safe(() => event.player.camera.setFov());
    }
  });
}

// scripts/machines/bonk/index.ts
import {
  world as world12,
  system as system15,
  Player as Player12,
  InputPermissionCategory as InputPermissionCategory2,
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
var sessions4 = /* @__PURE__ */ new Map();
var gameOverUntil3 = /* @__PURE__ */ new Map();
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
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory2.LateralMovement, false));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory2.Jump, false));
}
function unseatPlayer(player) {
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory2.LateralMovement, true));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory2.Jump, true));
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
        safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "Someone"))));
        safe(() => player.playSound("vol_arcade.busy"));
      }
    }
    return;
  }
  const lock = gameOverUntil3.get(machine.id);
  if (lock !== void 0 && currentTick() < lock) return;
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
  if (session.score >= MAX_SCORE3) endRound(session, player);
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
      const reward = scaleTickets(session.score, SCORE_PER_163);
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
  const seated = /* @__PURE__ */ new Set();
  for (const s of sessions4.values()) {
    seated.add(s.playerId);
    for (const m of s.moles) liveMoles.add(m.entity.id);
  }
  for (const t of MOLE_TYPES)
    for (const e of findEntities({ type: t })) if (!liveMoles.has(e.id)) safe(() => e.remove());
  for (const m of findEntities({ type: MAIN3 })) if (!sessions4.has(m.id)) safe(() => resetMachineToIdle3(m));
  for (const p of world12.getAllPlayers()) if (!seated.has(p.id)) unseatPlayer(p);
}
function initBonk() {
  ensureLeaderboard(GAME_ID3, "\xA7eBonk-a-Mole High Scores");
  registerTicketAnchor(MAIN3, TICKET_LOC3);
  cleanupBonkState();
  system15.runTimeout(cleanupBonkState, 60);
  for (const p of world12.getAllPlayers()) syncHighscore(GAME_ID3, p);
  system15.runInterval(gameTick2, TICK4);
  system15.runInterval(lockReapTick3, LOCK_TICK2);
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
  world12.afterEvents.playerSpawn.subscribe((event) => {
    syncHighscore(GAME_ID3, event.player);
    if (!event.initialSpawn) return;
    if (![...sessions4.values()].some((s) => s.playerId === event.player.id)) unseatPlayer(event.player);
  });
}

// scripts/machines/bowling/index.ts
import {
  world as world13,
  system as system16,
  Player as Player13,
  Entity as Entity8,
  ItemStack as ItemStack5,
  EquipmentSlot as EquipmentSlot2,
  BlockPermutation as BlockPermutation4,
  InputPermissionCategory as InputPermissionCategory3
} from "@minecraft/server";
var BALL_ITEM = "vol_arcade:bowling_ball";
var IDLE_ITEM = "vol_arcade:bowling_ball_idle";
var RACK_BLOCK = "vol_arcade:cabinet_tube";
var LANE_BLOCK = "vol_arcade:bowling_lane";
var GUTTER_BLOCK = "vol_arcade:bowling_gutter";
var PINDECK_BLOCK = "vol_arcade:bowling_pindeck";
var CABINET = "vol_arcade:bowling_main";
var RETURN_ENTITY = "vol_arcade:bowling_return";
var ROLLER = "vol_arcade:bowling_roller";
var M_FACING = "vol_arcade:m_facing";
var M_LANE = "vol_arcade:m_lane";
var M_REGION2 = "vol_arcade:m_region";
var M_RETURN = "vol_arcade:m_return";
var M_CORE = "vol_arcade:m_core";
var P_HAS_BALL = "vol_arcade:has_ball";
var PIN_ENTITY = "vol_arcade:bowling_pin";
var P_FALL = "vol_arcade:fall";
var P_ROLL = "vol_arcade:roll";
var P_GUTTER = "vol_arcade:gutter";
var P_GUTTER_DIR = "vol_arcade:gutter_dir";
var P_EXTEND = "vol_arcade:extend";
var P_STRIKE = "vol_arcade:strike";
var P_ON = "vol_arcade:on";
var P_FLASH = "vol_arcade:flash";
var STARTER_LANE = 10;
var MAX_LANE = 17;
var LANE_HALF = 2;
var RETURN_LOCAL = { x: -2, y: 0, z: 0 };
var RETURN_BAKED = 90;
var BALL_LEASH = 16;
var PLAY_RANGE = 6;
var APPROACH_FRONT = 1.5;
var APPROACH_BACK = -14;
var APPROACH_HALF = 2;
var CHARGE_DURATION = 40;
var CHARGE_JITTER = 4;
var MAX_HOLD_TICKS = 90;
var MAX_AIM_DEG = 25;
var AIM_RANGE = 2.6;
var AIM_SIGN = -1;
var FOUL_HALF = 1.5;
var BALL_START_Z = 0.5;
var BALL_Y_OFF = 0;
var GUTTER_Y = -0.4;
var ROLL_TPB_SLOW = 4.5;
var ROLL_TPB_FAST = 1.4;
var ROLL_SPIN_PER_BLOCK = 130;
var MIN_REACH_POWER = 0.18;
var SHORT_MIN_FRAC = 0.35;
var SETTLE_TICKS = 20;
var EXTEND_DELAY = 20;
var STRIKE_ANIM_TICKS = 60;
var FLASH_TICKS = 40;
var PIN_FALL_TICKS = 9;
var WIND_MAX = 0.22;
var OVERPOWER = 0.82;
var OVERPOWER_SWING = 0.7;
var ARC_BASE = 0.12;
var ARC_OVERPOWER = 0.8;
var GUTTER_EDGE = 1.5;
var GUTTER_CHANNEL = 1.85;
var STRONG_POWER = 0.55;
var DIRECT_R = 0.26;
var DIRECT_POWER = 0.18;
var CASCADE_R = 0.45;
var CASCADE_BASE = 1.15;
var CASCADE_FALLOFF = 0.9;
var NUDGE = 7;
var NUDGE_MARGIN = 0.18;
var SORTER = "vol_arcade:bowling_sorter";
var P_SWEEP = "vol_arcade:sweep";
var BOWLING_GAME = "bowling";
var SCORE_PER_164 = 500;
var MAX_BOWL_SCORE = 999;
var TICKET_LOC4 = { x: 0, y: 1, z: 0, yaw: 90 };
var TRIES = 6;
var SWEEP_TICKS = 30;
var SWEEP_CLEAR_TICK = 13;
var PIN_DX = 0.55;
var PIN_DZ = 0.33;
var PIN_YAW_OFFSET = 90;
var PINS = [
  { x: 0, z: -1.5 * PIN_DZ },
  { x: -0.5 * PIN_DX, z: -0.5 * PIN_DZ },
  { x: 0.5 * PIN_DX, z: -0.5 * PIN_DZ },
  { x: -1 * PIN_DX, z: 0.5 * PIN_DZ },
  { x: 0, z: 0.5 * PIN_DZ },
  { x: 1 * PIN_DX, z: 0.5 * PIN_DZ },
  { x: -1.5 * PIN_DX, z: 1.5 * PIN_DZ },
  { x: -0.5 * PIN_DX, z: 1.5 * PIN_DZ },
  { x: 0.5 * PIN_DX, z: 1.5 * PIN_DZ },
  { x: 1.5 * PIN_DX, z: 1.5 * PIN_DZ }
];
var SLOT_TO_SCREEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
function anyPlanks(typeId) {
  return typeId.startsWith("minecraft:") && typeId.endsWith("_planks");
}
function isLaneish(typeId) {
  return typeId === LANE_BLOCK || typeId !== void 0 && anyPlanks(typeId);
}
function isRowBlock(typeId) {
  return isLaneish(typeId) || typeId === GUTTER_BLOCK;
}
function scanLaneLen(dim, coreLoc, facing) {
  let len = 0;
  for (let z = 1; z <= MAX_LANE; z++) {
    let full = true;
    for (let x = -LANE_HALF; x <= LANE_HALF; x++) {
      const c = worldCell(coreLoc, facing, { x, y: -1, z });
      if (!isRowBlock(safe(() => dim.getBlock(c)?.typeId))) {
        full = false;
        break;
      }
    }
    if (!full) break;
    len = z;
  }
  return len;
}
function bowlingDynamic(ctx) {
  const len = scanLaneLen(overworld(), ctx.coreLoc, ctx.facing);
  const end = Math.max(STARTER_LANE, len);
  const cells = [{ x: 0, y: 0, z: end, block: PINDECK_BLOCK, ghostBaked: 180 }];
  const areas = [];
  if (len >= STARTER_LANE && end < MAX_LANE) {
    areas.push({
      block: LANE_BLOCK,
      accepts: anyPlanks,
      acceptKey: "vol_arcade.build.any_planks",
      x: -LANE_HALF,
      y: -1,
      z: end + 1,
      w: 5,
      h: 1,
      d: 1,
      optional: true,
      keep: true
    });
  }
  return { cells, areas };
}
function dirToCardinal(v) {
  if (Math.abs(v.x) >= Math.abs(v.z)) return v.x >= 0 ? "east" : "west";
  return v.z >= 0 ? "south" : "north";
}
function placeGutter(dim, cell, wall) {
  const b = safe(() => dim.getBlock(cell));
  if (!b) return;
  safe(() => b.setPermutation(BlockPermutation4.resolve(GUTTER_BLOCK, { "minecraft:cardinal_direction": wall })));
}
function onBowlingBuilt(ctx) {
  invalidateLaneCache();
  const { coreLoc, facing } = ctx;
  const dim = ctx.cabinet.dimension;
  const len = Math.max(STARTER_LANE, scanLaneLen(dim, coreLoc, facing));
  safe(() => ctx.cabinet.setDynamicProperty(M_FACING, facing));
  safe(() => ctx.cabinet.setDynamicProperty(M_LANE, len));
  safe(() => ctx.cabinet.setDynamicProperty(M_CORE, JSON.stringify({ x: coreLoc.x, y: coreLoc.y, z: coreLoc.z })));
  const r = rightVec(facing);
  const leftWall = dirToCardinal({ x: -r.x, y: 0, z: -r.z });
  const rightWall = dirToCardinal(r);
  const region = [];
  for (let z = 1; z <= len; z++) {
    for (let x = -LANE_HALF; x <= LANE_HALF; x++) {
      const c = worldCell(coreLoc, facing, { x, y: -1, z });
      if (x === -LANE_HALF) {
        placeGutter(dim, c, leftWall);
        region.push({ x: c.x, y: c.y, z: c.z, block: GUTTER_BLOCK });
      } else if (x === LANE_HALF) {
        placeGutter(dim, c, rightWall);
        region.push({ x: c.x, y: c.y, z: c.z, block: GUTTER_BLOCK });
      } else {
        safe(
          () => dim.getBlock(c)?.setPermutation(BlockPermutation4.resolve(LANE_BLOCK, { "minecraft:cardinal_direction": facing }))
        );
        region.push({ x: c.x, y: c.y, z: c.z, block: LANE_BLOCK });
      }
    }
  }
  safe(() => ctx.cabinet.setDynamicProperty(M_REGION2, JSON.stringify(region)));
  const base = worldCell(coreLoc, facing, RETURN_LOCAL);
  const pos = { x: base.x + 0.5, y: base.y, z: base.z + 0.5 };
  const ret = safe(() => dim.spawnEntity(RETURN_ENTITY, pos, { initialRotation: cabinetYaw(facing, RETURN_BAKED) }));
  if (ret) {
    safe(() => ctx.cabinet.setDynamicProperty(M_RETURN, ret.id));
    safe(() => ret.setProperty(P_HAS_BALL, true));
  }
  const lane = laneOf(ctx.cabinet);
  if (lane) {
    spawnRack(lane);
    spawnSorter(lane);
  }
  const p = nearestPlayer2(coreLoc, 8);
  if (p) safe(() => p.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bowling.ready", len))));
}
function onBowlingDestroy(ctx) {
  invalidateLaneCache();
  for (const [pid, laneId] of [...ballOwner]) {
    if (laneId !== ctx.cabinet.id) continue;
    const p = safe(() => world13.getEntity(pid));
    if (p instanceof Player13) removeBallsFrom(p);
    ballOwner.delete(pid);
  }
  const game = games.get(ctx.cabinet.id);
  for (let i = rolls.length - 1; i >= 0; i--)
    if (rolls[i].lane.cabinetId === ctx.cabinet.id) endRoll(rolls[i], i, false);
  for (let i = sweeps.length - 1; i >= 0; i--)
    if (sweeps[i].lane.cabinetId === ctx.cabinet.id) {
      if (sweeps[i].award && game) safe(() => endGame3(sweeps[i].lane, game));
      busyLanes.delete(ctx.cabinet.id);
      sweeps.splice(i, 1);
    }
  games.delete(ctx.cabinet.id);
  const retId = safe(() => ctx.cabinet.getDynamicProperty(M_RETURN));
  if (typeof retId === "string") {
    const ret = safe(() => world13.getEntity(retId));
    if (ret) safe(() => ret.remove());
  }
  const lane = laneOf(ctx.cabinet);
  if (lane) {
    for (const p of lanePins(lane)) safe(() => p.remove());
    const sorter = laneSorter(lane);
    if (sorter) safe(() => sorter.remove());
  }
}
function ownerCabinet(returnEntity) {
  for (const cab of findEntities({ type: CABINET }))
    if (safe(() => cab.getDynamicProperty(M_RETURN)) === returnEntity.id) return cab;
  return void 0;
}
function modifyFromReturn(returnEntity, player) {
  const cab = ownerCabinet(returnEntity);
  if (cab) handleSneakModify(cab, player);
}
function grabBall(returnEntity, player) {
  if (safe(() => returnEntity.getProperty(P_HAS_BALL)) !== true) return;
  if (hasBall(player)) return;
  const main = safe(() => player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot2.Mainhand));
  if (main) {
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bowling.empty_hand"))));
    return;
  }
  safe(() => returnEntity.setProperty(P_HAS_BALL, false));
  const owner = ownerCabinet(returnEntity);
  if (owner) {
    ballOwner.set(player.id, owner.id);
    endSeq.set(owner.id, (endSeq.get(owner.id) ?? 0) + 1);
    safe(() => owner.setProperty(P_FLASH, false));
    safe(() => owner.setProperty(P_ON, true));
    safe(() => owner.setProperty(P_EXTEND, true));
  }
  ballsOut = true;
  giveBallItem(player);
}
function giveBallItem(player) {
  const eq = player.getComponent("minecraft:equippable");
  const main = eq?.getEquipment(EquipmentSlot2.Mainhand);
  if (main && isBall(main.typeId)) return;
  if (!main) safe(() => eq?.setEquipment(EquipmentSlot2.Mainhand, new ItemStack5(IDLE_ITEM, 1)));
  else safe(() => player.getComponent("minecraft:inventory")?.container?.addItem(new ItemStack5(IDLE_ITEM, 1)));
  safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bowling.grabbed"))));
}
function holdIdle(player) {
  const eq = player.getComponent("minecraft:equippable");
  if (eq?.getEquipment(EquipmentSlot2.Mainhand)?.typeId === BALL_ITEM)
    safe(() => eq?.setEquipment(EquipmentSlot2.Mainhand, new ItemStack5(IDLE_ITEM, 1)));
}
var ballOwner = /* @__PURE__ */ new Map();
function near2(pos, cx, cz, range) {
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  return dx * dx + dz * dz <= range * range;
}
function near2dist(pos, cx, cz) {
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  return dx * dx + dz * dz;
}
function removeBallsFrom(player) {
  const inv2 = safe(() => player.getComponent("minecraft:inventory")?.container);
  if (!inv2) return;
  for (let i = 0; i < inv2.size; i++)
    if (isBall(safe(() => inv2.getItem(i)?.typeId))) safe(() => inv2.setItem(i, void 0));
}
var ballsOut = true;
var retCache = /* @__PURE__ */ new Map();
function laneReturn(cab, cabinetId) {
  const hit2 = retCache.get(cabinetId);
  if (hit2 && safe(() => hit2.isValid) === true) return hit2;
  retCache.delete(cabinetId);
  const retId = safe(() => cab.getDynamicProperty(M_RETURN));
  const ret = typeof retId === "string" ? safe(() => world13.getEntity(retId)) : void 0;
  if (ret instanceof Entity8) {
    retCache.set(cabinetId, ret);
    return ret;
  }
  return void 0;
}
function tickReturns() {
  const built = builtLanes();
  if (built.length === 0) return;
  const lanes = [];
  for (const { cab, lane } of built) {
    lanes.push({
      id: lane.cabinetId,
      cx: Math.floor(lane.core.x) + 0.5,
      cz: Math.floor(lane.core.z) + 0.5,
      ret: laneReturn(cab, lane.cabinetId)
    });
  }
  const heldLanes = /* @__PURE__ */ new Set();
  let anyHolder = false;
  if (ballsOut) {
    const players = world13.getAllPlayers();
    const holdsBall = /* @__PURE__ */ new Map();
    for (const p of players) holdsBall.set(p.id, hasBall(p));
    for (const [pid] of ballOwner) {
      const p = safe(() => world13.getEntity(pid));
      if (!(p instanceof Player13) || holdsBall.get(pid) !== true) ballOwner.delete(pid);
    }
    for (const p of players) {
      if (!holdsBall.get(p.id)) continue;
      anyHolder = true;
      let id = ballOwner.get(p.id);
      if (!id || !lanes.some((l) => l.id === id)) {
        let bestD = Infinity;
        for (const l of lanes) {
          const d = near2dist(p.location, l.cx, l.cz);
          if (d < bestD) {
            bestD = d;
            id = l.id;
          }
        }
      }
      if (id) heldLanes.add(id);
    }
    for (const p of players)
      if (holdsBall.get(p.id) && !charging2.has(p.id) && !lanes.some((l) => near2(p.location, l.cx, l.cz, BALL_LEASH)))
        removeBallsFrom(p);
    for (const { lane } of built)
      for (const it of safe(
        () => lane.dim.getEntities({ type: "minecraft:item", location: lane.core, maxDistance: BALL_LEASH + 8 })
      ) ?? [])
        if (isBall(safe(() => it.getComponent("minecraft:item")?.itemStack?.typeId))) safe(() => it.remove());
    if (!anyHolder) ballsOut = false;
  }
  for (const l of lanes) {
    if (!l.ret) continue;
    const show = !busyLanes.has(l.id) && !heldLanes.has(l.id);
    if (safe(() => l.ret.getProperty(P_HAS_BALL)) === true !== show)
      safe(() => l.ret.setProperty(P_HAS_BALL, show));
  }
}
function isBall(typeId) {
  return typeId === BALL_ITEM || typeId === IDLE_ITEM;
}
function hasBall(player) {
  const inv2 = safe(() => player.getComponent("minecraft:inventory")?.container);
  if (!inv2) return false;
  for (let i = 0; i < inv2.size; i++) if (isBall(safe(() => inv2.getItem(i)?.typeId))) return true;
  return false;
}
function syncBallItems() {
  if (!ballsOut) return;
  if (builtLanes().length === 0) return;
  for (const p of world13.getAllPlayers()) {
    const inv2 = safe(() => p.getComponent("minecraft:inventory")?.container);
    if (inv2) {
      const sel = p.selectedSlotIndex;
      for (let i = 0; i < inv2.size; i++)
        if (i !== sel && safe(() => inv2.getItem(i)?.typeId) === BALL_ITEM)
          safe(() => inv2.setItem(i, new ItemStack5(IDLE_ITEM, 1)));
    }
    if (charging2.has(p.id)) continue;
    const eq = p.getComponent("minecraft:equippable");
    const main = safe(() => eq?.getEquipment(EquipmentSlot2.Mainhand));
    if (!main || !isBall(main.typeId)) continue;
    const lane = findLane(p);
    const want = lane && !busyLanes.has(lane.cabinetId) ? BALL_ITEM : IDLE_ITEM;
    if (main.typeId !== want) safe(() => eq?.setEquipment(EquipmentSlot2.Mainhand, new ItemStack5(want, 1)));
  }
}
function nearestPlayer2(loc, maxDist) {
  let best;
  let bestSq = maxDist * maxDist;
  for (const p of world13.getAllPlayers()) {
    const dx = p.location.x - loc.x;
    const dy = p.location.y - loc.y;
    const dz = p.location.z - loc.z;
    const sq = dx * dx + dy * dy + dz * dz;
    if (sq <= bestSq) {
      bestSq = sq;
      best = p;
    }
  }
  return best;
}
function laneOf(cabinet) {
  const raw2 = safe(() => cabinet.getDynamicProperty(M_CORE));
  const facing = safe(() => cabinet.getDynamicProperty(M_FACING));
  if (typeof raw2 !== "string" || typeof facing !== "string") return void 0;
  const core = safe(() => JSON.parse(raw2));
  if (!core) return void 0;
  const len = safe(() => cabinet.getDynamicProperty(M_LANE)) ?? STARTER_LANE;
  const dim = cabinet.dimension;
  return { cabinetId: cabinet.id, dim, core, facing, len };
}
var laneCache;
function invalidateLaneCache() {
  laneCache = void 0;
}
function builtLanes() {
  if (laneCache === void 0) {
    laneCache = [];
    for (const cab of findEntities({ type: CABINET })) {
      const lane = laneOf(cab);
      if (lane) laneCache.push({ cab, lane });
    }
  } else if (laneCache.some((l) => safe(() => l.cab.isValid) !== true)) {
    laneCache = laneCache.filter((l) => safe(() => l.cab.isValid) === true);
  }
  return laneCache;
}
function worldToLocal(lane, pos) {
  const dx = pos.x - (Math.floor(lane.core.x) + 0.5);
  const dz = pos.z - (Math.floor(lane.core.z) + 0.5);
  const r = rightVec(lane.facing);
  const f = forwardVec(lane.facing);
  return { x: dx * r.x + dz * r.z, z: dx * f.x + dz * f.z };
}
function onApproach(lane, pos) {
  const lp = worldToLocal(lane, pos);
  return lp.z <= APPROACH_FRONT && lp.z >= APPROACH_BACK && Math.abs(lp.x) <= APPROACH_HALF;
}
function findLane(player) {
  let best;
  let bestScore = Infinity;
  for (const { lane } of builtLanes()) {
    if (!onApproach(lane, player.location)) continue;
    const score2 = Math.abs(worldToLocal(lane, player.location).x);
    if (score2 < bestScore || score2 === bestScore && best !== void 0 && lane.cabinetId < best.cabinetId) {
      bestScore = score2;
      best = lane;
    }
  }
  return best;
}
function laneWorld(lane, x, z, yOff) {
  const r = rightVec(lane.facing);
  const f = forwardVec(lane.facing);
  return {
    x: Math.floor(lane.core.x) + 0.5 + r.x * x + f.x * z,
    y: Math.floor(lane.core.y) + yOff,
    z: Math.floor(lane.core.z) + 0.5 + r.z * x + f.z * z
  };
}
function deckCenter(lane) {
  return laneWorld(lane, 0, lane.len, 0);
}
function lanePins(lane) {
  return safe(() => lane.dim.getEntities({ type: PIN_ENTITY, location: deckCenter(lane), maxDistance: 2 })) ?? [];
}
function laneSorter(lane) {
  return (safe(() => lane.dim.getEntities({ type: SORTER, location: deckCenter(lane), maxDistance: 3 })) ?? [])[0];
}
function spawnSorter(lane) {
  for (const s of safe(() => lane.dim.getEntities({ type: SORTER, location: deckCenter(lane), maxDistance: 3 })) ?? [])
    safe(() => s.remove());
  safe(() => lane.dim.spawnEntity(SORTER, deckCenter(lane), { initialRotation: cardinalToYaw(lane.facing) }));
}
function spawnRack(lane) {
  for (const p of lanePins(lane)) safe(() => p.remove());
  const yaw = cardinalToYaw(lane.facing) + PIN_YAW_OFFSET;
  for (const p of PINS)
    safe(() => lane.dim.spawnEntity(PIN_ENTITY, laneWorld(lane, p.x, lane.len + p.z, 0), { initialRotation: yaw }));
  updatePinsDisplay(lane);
}
function pinSlot(lx, lz) {
  let best = -1;
  let bestD = Infinity;
  for (let k = 0; k < PINS.length; k++) {
    const d = Math.hypot(PINS[k].x - lx, PINS[k].z - lz);
    if (d < bestD) {
      bestD = d;
      best = k;
    }
  }
  return best;
}
function updatePinsDisplay(lane) {
  const center = deckCenter(lane);
  const r = rightVec(lane.facing);
  const f = forwardVec(lane.facing);
  let mask = 0;
  for (const pin of lanePins(lane)) {
    const fall = safe(() => pin.getProperty(P_FALL));
    if (fall !== 0 && fall !== NUDGE) continue;
    const at = safe(() => pin.location);
    if (!at) continue;
    const dxw = at.x - center.x;
    const dzw = at.z - center.z;
    const slot = pinSlot(dxw * r.x + dzw * r.z, dxw * f.x + dzw * f.z);
    if (slot >= 0) mask |= 1 << SLOT_TO_SCREEN[slot];
  }
  const cab = safe(() => world13.getEntity(lane.cabinetId));
  if (cab) safe(() => cab.setProperty("vol_arcade:pins", mask));
}
function knockRack(lane, ballXAt, power) {
  const center = deckCenter(lane);
  const r = rightVec(lane.facing);
  const f = forwardVec(lane.facing);
  const pins = lanePins(lane).map((e) => {
    const at = safe(() => e.location);
    if (!at) return void 0;
    const dxw = at.x - center.x;
    const dzw = at.z - center.z;
    const z = dxw * f.x + dzw * f.z;
    return { e, x: dxw * r.x + dzw * r.z, z, bx: ballXAt(lane.len + z), hit: false, strong: false };
  }).filter((p) => p !== void 0);
  const reach = DIRECT_R + power * DIRECT_POWER;
  const queue = [];
  for (const p of pins)
    if (Math.abs(p.x - p.bx) < reach) {
      p.hit = true;
      p.strong = power >= STRONG_POWER;
      queue.push(p);
    }
  while (queue.length) {
    const c = queue.shift();
    if (!c) break;
    for (const p of pins) {
      if (p.hit) continue;
      const dist = Math.hypot(p.x - c.x, p.z - c.z);
      if (dist < CASCADE_R && Math.random() < CASCADE_BASE * power - dist * CASCADE_FALLOFF) {
        p.hit = true;
        queue.push(p);
      }
    }
  }
  for (const p of pins) {
    if (p.hit) {
      const dx = p.x - p.bx;
      const side = Math.abs(dx) < 0.1 ? 0 : dx > 0 ? 1 : 2;
      safe(() => p.e.setProperty(P_FALL, (p.strong ? 4 : 1) + side));
      continue;
    }
    const nearColumn = Math.abs(p.x - p.bx) < reach + NUDGE_MARGIN;
    const nearToppled = pins.some((q) => q.hit && Math.hypot(p.x - q.x, p.z - q.z) < CASCADE_R + NUDGE_MARGIN);
    if (nearColumn || nearToppled) safe(() => p.e.setProperty(P_FALL, NUDGE));
  }
  return pins.filter((p) => p.hit).length;
}
function clearDowned(lane) {
  for (const p of lanePins(lane)) {
    const f = safe(() => p.getProperty(P_FALL));
    if (typeof f === "number" && f >= 1 && f !== NUDGE) safe(() => p.remove());
    else if (f === NUDGE) safe(() => p.setProperty(P_FALL, 0));
  }
  updatePinsDisplay(lane);
}
var games = /* @__PURE__ */ new Map();
var sweeps = [];
var strikePulses = /* @__PURE__ */ new Map();
var strikeEndsAt = /* @__PURE__ */ new Map();
var endSeq = /* @__PURE__ */ new Map();
function flashStrike(cabinet) {
  strikePulses.set(cabinet.id, {
    onAt: currentTick() + EXTEND_DELAY,
    // Held for the WHOLE flourish, not a brief latch: the screen's power controller reads this property to
    // know when to stop hiding the strike bones, so it has to stay true for as long as the flourish plays.
    offAt: currentTick() + EXTEND_DELAY + STRIKE_ANIM_TICKS,
    on: false
  });
  strikeEndsAt.set(cabinet.id, currentTick() + EXTEND_DELAY + STRIKE_ANIM_TICKS);
}
function tickStrikes() {
  for (const [id, e] of strikePulses) {
    if (!e.on && currentTick() >= e.onAt) {
      const cab = safe(() => world13.getEntity(id));
      if (cab) {
        safe(() => cab.setProperty(P_STRIKE, true));
        safe(() => cab.dimension.playSound("vol_arcade.bowl_strike", cab.location));
      }
      e.on = true;
    }
    if (currentTick() >= e.offAt) {
      const cab = safe(() => world13.getEntity(id));
      if (cab) safe(() => cab.setProperty(P_STRIKE, false));
      strikePulses.delete(id);
    }
  }
}
function newGame() {
  return { frame: 0, throwInFrame: 0, rolls: [], over: false };
}
function arcadeScore(rolls2) {
  let score2 = 0;
  let i = 0;
  let streak = 0;
  for (let frame = 0; frame < TRIES && i < rolls2.length; frame++) {
    const a = rolls2[i] ?? 0;
    if (a === 10) {
      streak++;
      score2 += 125 + 25 * streak;
      i += 1;
    } else {
      const b = rolls2[i + 1] ?? 0;
      score2 += (a + b) * 10;
      if (a + b === 10) score2 += 30;
      streak = 0;
      i += 2;
    }
  }
  return Math.min(MAX_BOWL_SCORE, score2);
}
function setScoreDisplay4(cabinet, score2) {
  const s = Math.max(0, Math.min(MAX_BOWL_SCORE, score2));
  setProp(cabinet, "vol_arcade:digit_ones", s % 10);
  setProp(cabinet, "vol_arcade:digit_tens", Math.floor(s / 10) % 10);
  setProp(cabinet, "vol_arcade:digit_hundreds", Math.floor(s / 100) % 10);
}
function scoreThrow(lane, count) {
  let game = games.get(lane.cabinetId);
  if (!game || game.over) {
    game = newGame();
    games.set(lane.cabinetId, game);
  }
  game.rolls.push(count);
  let full = true;
  let frameOver = false;
  const strike = game.throwInFrame === 0 && count === 10;
  if (strike) {
    frameOver = true;
  } else if (game.throwInFrame === 0) {
    game.throwInFrame = 1;
    full = false;
  } else {
    frameOver = true;
  }
  let gameOver2 = false;
  if (frameOver) {
    game.frame++;
    game.throwInFrame = 0;
    if (game.frame >= TRIES) {
      game.over = true;
      gameOver2 = true;
    }
  }
  const cab = safe(() => world13.getEntity(lane.cabinetId));
  if (cab) {
    setScoreDisplay4(cab, arcadeScore(game.rolls));
    setProp(cab, "vol_arcade:try", Math.min(TRIES, game.frame));
    if (strike) flashStrike(cab);
  }
  return { full, gameOver: gameOver2 };
}
function endGame3(lane, game) {
  game.over = true;
  const cabId = lane.cabinetId;
  const score2 = arcadeScore(game.rolls);
  const playerId = game.playerId;
  const wait = Math.max(0, (strikeEndsAt.get(cabId) ?? 0) - currentTick());
  const seq = (endSeq.get(cabId) ?? 0) + 1;
  endSeq.set(cabId, seq);
  system16.runTimeout(() => {
    if (endSeq.get(cabId) !== seq) return;
    const cab = safe(() => world13.getEntity(cabId));
    if (cab) safe(() => cab.setProperty(P_FLASH, true));
    const player = playerId ? safe(() => world13.getEntity(playerId)) : void 0;
    if (player instanceof Player13) {
      const reward = scaleTickets(score2, SCORE_PER_164);
      if (reward > 0 && cab) dispenseTickets(cab, TICKET_LOC4, reward, 0);
      commitHighscore(BOWLING_GAME, player, score2);
      safe(
        () => player.onScreenDisplay.setActionBar(
          reward > 0 ? __i18n.M(tr("vol_arcade.bowling.over_tickets", score2, reward)) : __i18n.M(tr("vol_arcade.bowling.over", score2))
        )
      );
    }
    system16.runTimeout(() => {
      if (endSeq.get(cabId) !== seq) return;
      const c = safe(() => world13.getEntity(cabId));
      if (!c) return;
      safe(() => c.setProperty(P_FLASH, false));
      safe(() => c.setProperty(P_ON, false));
      safe(() => c.setProperty(P_EXTEND, false));
    }, FLASH_TICKS);
  }, wait);
}
function resetLane(lane) {
  for (let i = rolls.length - 1; i >= 0; i--)
    if (rolls[i].lane.cabinetId === lane.cabinetId) endRoll(rolls[i], i, false);
  for (let i = sweeps.length - 1; i >= 0; i--)
    if (sweeps[i].lane.cabinetId === lane.cabinetId) {
      sweeps.splice(i, 1);
      const sorter = laneSorter(lane);
      if (sorter) safe(() => sorter.setProperty(P_SWEEP, false));
    }
  const g = games.get(lane.cabinetId);
  if (g?.playerId) charging2.delete(g.playerId);
  busyLanes.delete(lane.cabinetId);
  strikePulses.delete(lane.cabinetId);
  strikeEndsAt.delete(lane.cabinetId);
  endSeq.set(lane.cabinetId, (endSeq.get(lane.cabinetId) ?? 0) + 1);
  games.delete(lane.cabinetId);
  spawnRack(lane);
  const cab = safe(() => world13.getEntity(lane.cabinetId));
  if (cab) {
    setScoreDisplay4(cab, 0);
    safe(() => cab.setProperty("vol_arcade:try", 0));
    safe(() => cab.setProperty(P_EXTEND, false));
    safe(() => cab.setProperty(P_STRIKE, false));
    safe(() => cab.setProperty(P_ON, false));
    safe(() => cab.setProperty(P_FLASH, false));
  }
}
function abandonLane(lane, game) {
  const player = game.playerId ? safe(() => world13.getEntity(game.playerId)) : void 0;
  if (player instanceof Player13) {
    const score2 = arcadeScore(game.rolls);
    const reward = scaleTickets(score2, SCORE_PER_164);
    const cab = safe(() => world13.getEntity(lane.cabinetId));
    if (reward > 0 && cab) dispenseTickets(cab, TICKET_LOC4, reward, 0);
    safe(
      () => player.onScreenDisplay.setActionBar(
        reward > 0 ? __i18n.M(tr("vol_arcade.bowling.abandon_tickets", score2, reward)) : __i18n.M(tr("vol_arcade.bowling.abandon", score2))
      )
    );
    removeBallsFrom(player);
    ballOwner.delete(player.id);
  }
  resetLane(lane);
}
function tickAbandon() {
  for (const [cabId, game] of [...games]) {
    if (game.over || !game.playerId) continue;
    const cab = safe(() => world13.getEntity(cabId));
    const lane = cab ? laneOf(cab) : void 0;
    if (!lane) continue;
    const player = safe(() => world13.getEntity(game.playerId));
    const cx = Math.floor(lane.core.x) + 0.5;
    const cz = Math.floor(lane.core.z) + 0.5;
    const inPlay = player instanceof Player13 && (near2(player.location, cx, cz, PLAY_RANGE) || onApproach(lane, player.location));
    if (!inPlay) abandonLane(lane, game);
  }
}
function beginSweep(lane, full, award) {
  const sorter = laneSorter(lane);
  if (sorter) safe(() => sorter.setProperty(P_SWEEP, true));
  sweeps.push({
    lane,
    full,
    clearAt: currentTick() + SWEEP_CLEAR_TICK,
    endAt: currentTick() + SWEEP_TICKS,
    cleared: false,
    award
  });
}
function tickSweeps() {
  for (let i = sweeps.length - 1; i >= 0; i--) {
    const s = sweeps[i];
    if (!s.cleared && currentTick() >= s.clearAt) {
      s.cleared = true;
      if (s.full)
        spawnRack(s.lane);
      else clearDowned(s.lane);
    }
    if (currentTick() >= s.endAt) {
      const sorter = laneSorter(s.lane);
      if (sorter) safe(() => sorter.setProperty(P_SWEEP, false));
      busyLanes.delete(s.lane.cabinetId);
      if (s.award) {
        const game = games.get(s.lane.cabinetId);
        if (game) endGame3(s.lane, game);
      }
      sweeps.splice(i, 1);
    }
  }
}
function chargePower(heldTicks, jitter) {
  const h = Math.max(0, Math.min(1, (heldTicks + jitter) / CHARGE_DURATION));
  return (1 - Math.cos(2 * Math.PI * h)) / 2;
}
var charging2 = /* @__PURE__ */ new Map();
var rolls = [];
var busyLanes = /* @__PURE__ */ new Set();
function unlockMove(player) {
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory3.LateralMovement, true));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory3.Jump, true));
}
function clearBall(player) {
  const eq = player.getComponent("minecraft:equippable");
  if (isBall(eq?.getEquipment(EquipmentSlot2.Mainhand)?.typeId))
    safe(() => eq?.setEquipment(EquipmentSlot2.Mainhand, void 0));
}
function startCharge(player) {
  const lane = findLane(player);
  if (!lane) {
    holdIdle(player);
    return;
  }
  if (busyLanes.has(lane.cabinetId)) {
    holdIdle(player);
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bowling.lane_busy"))));
    return;
  }
  const g = games.get(lane.cabinetId);
  if (g && !g.over && g.playerId && g.playerId !== player.id) {
    holdIdle(player);
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bowling.lane_game"))));
    return;
  }
  for (const [pid, ch] of charging2)
    if (pid !== player.id && ch.laneCabId === lane.cabinetId) {
      holdIdle(player);
      safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bowling.lane_other"))));
      return;
    }
  charging2.set(player.id, {
    laneCabId: lane.cabinetId,
    start: currentTick(),
    jitter: (Math.random() * 2 - 1) * CHARGE_JITTER
  });
}
function releaseThrow(player) {
  const c = charging2.get(player.id);
  if (!c) return;
  charging2.delete(player.id);
  const cab = safe(() => world13.getEntity(c.laneCabId));
  const lane = cab ? laneOf(cab) : void 0;
  if (!lane) {
    clearBall(player);
    return;
  }
  if (busyLanes.has(lane.cabinetId)) {
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bowling.lane_busy"))));
    return;
  }
  let game = games.get(lane.cabinetId);
  if (game && !game.over && game.playerId && game.playerId !== player.id) {
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.bowling.lane_game"))));
    return;
  }
  if (!game || game.over) {
    game = newGame();
    games.set(lane.cabinetId, game);
    game.playerId = player.id;
    showFirstPlayTip(player);
    const cab0 = safe(() => world13.getEntity(lane.cabinetId));
    if (cab0) {
      setScoreDisplay4(cab0, 0);
      setProp(cab0, "vol_arcade:try", 0);
      safe(() => cab0.setProperty(P_EXTEND, true));
    }
  }
  const power = chargePower(currentTick() - c.start, c.jitter);
  const startX = Math.max(-FOUL_HALF, Math.min(FOUL_HALF, worldToLocal(lane, player.location).x));
  const laneYaw = cardinalToYaw(lane.facing);
  let aimDeg = ((player.getRotation().y - laneYaw) % 360 + 540) % 360 - 180;
  aimDeg = Math.max(-MAX_AIM_DEG, Math.min(MAX_AIM_DEG, aimDeg));
  let toX = AIM_SIGN * (aimDeg / MAX_AIM_DEG) * AIM_RANGE;
  const over = power > OVERPOWER;
  toX += (Math.random() * 2 - 1) * WIND_MAX;
  if (over) toX += (Math.random() * 2 - 1) * OVERPOWER_SWING;
  const curve = (Math.random() * 2 - 1) * (ARC_BASE + (over ? ARC_OVERPOWER : 0));
  const start = laneWorld(lane, startX, BALL_START_Z, BALL_Y_OFF);
  const ball = safe(() => lane.dim.spawnEntity(ROLLER, start, { initialRotation: laneYaw }));
  if (!ball) return;
  clearBall(player);
  busyLanes.add(lane.cabinetId);
  const reachFrac = Math.min(1, SHORT_MIN_FRAC + (1 - SHORT_MIN_FRAC) * (power / MIN_REACH_POWER));
  const reachZ = BALL_START_Z + (lane.len - BALL_START_Z) * reachFrac;
  const dist = reachZ - BALL_START_Z;
  const ticksPerBlock = ROLL_TPB_SLOW + (ROLL_TPB_FAST - ROLL_TPB_SLOW) * power;
  const total = Math.max(6, Math.round(dist * ticksPerBlock));
  const throwVariant = power < 0.4 ? "weak" : power < 0.75 ? "medium" : "strong";
  safe(() => lane.dim.playSound(`vol_arcade.bowl_throw_${throwVariant}`, start));
  safe(() => lane.dim.playSound("vol_arcade.bowl_roll", start, { pitch: 0.85 + 0.35 * power }));
  rolls.push({
    lane,
    tick: 0,
    total,
    startX,
    toX,
    curve,
    power,
    reachZ,
    spinPerTick: ROLL_SPIN_PER_BLOCK * dist / total,
    ballId: ball.id,
    guttered: false,
    landed: false,
    settleAt: 0,
    pinsShowAt: 0,
    pinsShown: false,
    sweepFull: true,
    sweepEndsGame: false
  });
}
function endRoll(r, index, resetRack) {
  const b = safe(() => world13.getEntity(r.ballId));
  if (b) safe(() => b.remove());
  if (resetRack) spawnRack(r.lane);
  busyLanes.delete(r.lane.cabinetId);
  rolls.splice(index, 1);
}
function tickRolls() {
  for (let i = rolls.length - 1; i >= 0; i--) {
    const r = rolls[i];
    if (r.landed) {
      if (!r.pinsShown && currentTick() >= r.pinsShowAt) {
        r.pinsShown = true;
        updatePinsDisplay(r.lane);
      }
      if (currentTick() >= r.settleAt) {
        const b = safe(() => world13.getEntity(r.ballId));
        if (b) safe(() => b.remove());
        beginSweep(r.lane, r.sweepFull, r.sweepEndsGame);
        rolls.splice(i, 1);
      }
      continue;
    }
    const ball = world13.getEntity(r.ballId);
    if (!(ball instanceof Entity8)) {
      endRoll(r, i, false);
      continue;
    }
    r.tick++;
    const t = Math.min(1, r.tick / r.total);
    const z = BALL_START_Z + (r.reachZ - BALL_START_Z) * t;
    let x = r.startX + (r.toX - r.startX) * t + r.curve * Math.sin(Math.PI * t);
    if (!r.guttered && Math.abs(x) > GUTTER_EDGE) {
      r.guttered = true;
      safe(() => ball.setProperty(P_GUTTER, true));
      safe(() => ball.setProperty(P_GUTTER_DIR, x > 0 ? 1 : -1));
    }
    if (r.guttered) x = Math.max(-GUTTER_CHANNEL, Math.min(GUTTER_CHANNEL, x));
    safe(() => ball.teleport(laneWorld(r.lane, x, z, r.guttered ? GUTTER_Y : BALL_Y_OFF)));
    const prev = safe(() => ball.getProperty(P_ROLL)) ?? 0;
    safe(() => ball.setProperty(P_ROLL, (prev + r.spinPerTick) % 360));
    if (t >= 1) {
      const reachedPins = !r.guttered && r.reachZ >= r.lane.len - 0.1;
      const ballXAt = (absZ) => {
        const span = r.reachZ - BALL_START_Z;
        const tz = span > 0 ? Math.max(0, Math.min(1, (absZ - BALL_START_Z) / span)) : 1;
        return r.startX + (r.toX - r.startX) * tz + r.curve * Math.sin(Math.PI * tz);
      };
      const count = reachedPins ? knockRack(r.lane, ballXAt, r.power) : 0;
      const scored = scoreThrow(r.lane, count);
      r.sweepFull = scored.full;
      r.sweepEndsGame = scored.gameOver;
      r.landed = true;
      r.settleAt = currentTick() + SETTLE_TICKS;
      r.pinsShown = false;
      r.pinsShowAt = currentTick() + (count > 0 ? PIN_FALL_TICKS : 0);
    }
  }
}
function initBowling() {
  initPedestalGrab();
  registerTicketAnchor(CABINET, TICKET_LOC4);
  world13.afterEvents.itemStartUse.subscribe((e) => {
    if (e.itemStack?.typeId === BALL_ITEM && e.source instanceof Player13) startCharge(e.source);
  });
  world13.afterEvents.itemReleaseUse.subscribe((e) => {
    if (e.source instanceof Player13) releaseThrow(e.source);
  });
  world13.afterEvents.itemCompleteUse.subscribe((e) => {
    if (e.itemStack?.typeId === BALL_ITEM && e.source instanceof Player13) releaseThrow(e.source);
  });
  world13.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    const target = e.target;
    const player = e.player;
    if (target.typeId === CABINET) {
      if (player.isSneaking) system16.run(() => handleSneakModify(target, player));
    } else if (target.typeId === RETURN_ENTITY) {
      if (player.isSneaking) system16.run(() => modifyFromReturn(target, player));
      else system16.run(() => grabBall(target, player));
    }
  });
  world13.afterEvents.entityHitEntity.subscribe((e) => {
    const target = e.hitEntity;
    const src = e.damagingEntity;
    if (!(src instanceof Player13)) return;
    if (target.typeId === CABINET) {
      if (src.isSneaking) handleSneakModify(target, src);
    } else if (target.typeId === RETURN_ENTITY) {
      if (src.isSneaking) modifyFromReturn(target, src);
      else grabBall(target, src);
    }
  });
  system16.runInterval(() => {
    for (const [id, c] of charging2) {
      const p = world13.getEntity(id);
      if (!(p instanceof Player13)) {
        charging2.delete(id);
        continue;
      }
      const holding = safe(() => p.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot2.Mainhand)?.typeId) === BALL_ITEM;
      const lane = builtLanes().find((l) => l.lane.cabinetId === c.laneCabId)?.lane;
      if (!holding || !lane) {
        charging2.delete(id);
        continue;
      }
      if (currentTick() - c.start > MAX_HOLD_TICKS) {
        releaseThrow(p);
        continue;
      }
    }
    if (rolls.length > 0) tickRolls();
    if (sweeps.length > 0) tickSweeps();
    if (strikePulses.size > 0) tickStrikes();
  }, 1);
  ensureLeaderboard(BOWLING_GAME, "\xA7eBowling High Scores");
  system16.runInterval(syncBallItems, 4);
  system16.runInterval(tickReturns, 5);
  system16.runInterval(tickAbandon, 10);
  let booted = false;
  const cleanup4 = () => {
    invalidateLaneCache();
    if (!booted) {
      rolls.length = 0;
      sweeps.length = 0;
      charging2.clear();
      busyLanes.clear();
      strikePulses.clear();
      ballOwner.clear();
      games.clear();
      safe(() => removeEntitiesOfTypes([ROLLER, PIN_ENTITY, SORTER]));
      booted = true;
    }
    for (const p of world13.getAllPlayers()) {
      unlockMove(p);
      syncHighscore(BOWLING_GAME, p);
    }
    const owned2 = /* @__PURE__ */ new Set();
    for (const cab of findEntities({ type: CABINET })) {
      const id = safe(() => cab.getDynamicProperty(M_RETURN));
      if (typeof id === "string") owned2.add(id);
      const lane = laneOf(cab);
      if (!lane) continue;
      if (!games.has(lane.cabinetId) && lanePins(lane).length === 0) {
        spawnRack(lane);
        safe(() => cab.setProperty("vol_arcade:digit_ones", 0));
        safe(() => cab.setProperty("vol_arcade:digit_tens", 0));
        safe(() => cab.setProperty("vol_arcade:digit_hundreds", 0));
        safe(() => cab.setProperty("vol_arcade:try", 0));
        safe(() => cab.setProperty(P_EXTEND, false));
        safe(() => cab.setProperty(P_STRIKE, false));
        safe(() => cab.setProperty(P_ON, false));
        safe(() => cab.setProperty(P_FLASH, false));
      }
      if (!laneSorter(lane)) spawnSorter(lane);
    }
    for (const ret of findEntities({ type: RETURN_ENTITY })) if (!owned2.has(ret.id)) safe(() => ret.remove());
  };
  system16.run(cleanup4);
  system16.runTimeout(cleanup4, 60);
  world13.afterEvents.entityLoad.subscribe((e) => {
    if (safe(() => e.entity.typeId) === CABINET) invalidateLaneCache();
  });
  world13.afterEvents.entitySpawn.subscribe((e) => {
    const typeId = safe(() => e.entity.typeId);
    if (typeId === CABINET) invalidateLaneCache();
    else if (!ballsOut && typeId === "minecraft:item") {
      if (isBall(safe(() => e.entity.getComponent("minecraft:item")?.itemStack?.typeId))) ballsOut = true;
    }
  });
  world13.afterEvents.playerSpawn.subscribe((event) => {
    if (event.player) {
      charging2.delete(event.player.id);
      unlockMove(event.player);
      syncHighscore(BOWLING_GAME, event.player);
    }
  });
}
function initPedestalGrab() {
  world13.beforeEvents.playerInteractWithBlock.subscribe((e) => {
    if (e.block.typeId !== RACK_BLOCK) return;
    if (builtLanes().length === 0) return;
    const block = e.block;
    const player = e.player;
    const at = { x: block.x + 0.5, y: block.y + 0.5, z: block.z + 0.5 };
    const ret = (safe(() => block.dimension.getEntities({ type: RETURN_ENTITY, location: at, maxDistance: 6 })) ?? [])[0];
    if (!ret) return;
    e.cancel = true;
    system16.run(() => grabBall(ret, player));
  });
}

// scripts/machines/hockey/index.ts
import {
  world as world14,
  system as system17,
  Player as Player14,
  InputPermissionCategory as InputPermissionCategory4,
  InputButton as InputButton2,
  ButtonState as ButtonState2,
  EasingType as EasingType3
} from "@minecraft/server";
var CABINET2 = "vol_arcade:hockey_main";
var PUCK = "vol_arcade:hockey_puck";
var DISC = "vol_arcade:hockey_disc";
var M_FACING2 = "vol_arcade:m_facing";
var GAME_ID4 = "hockey";
var MODEL_YAW = 180;
var SURFACE_Y = 16 / 16;
var FRAME_OFFSET = { long: 0, wide: -1 };
var LOC = {
  center: [0, -8],
  // [modelX, modelZ]
  goalBlue: [22, -8],
  goalRed: [-22, -8],
  goalPost: [22, -2],
  // a blue post → goal-mouth half-width (mouth = center ± |post-center|)
  cornerA: [21.5, 6],
  cornerB: [-22.5, -22],
  puckBlue: [16.5, -8],
  puckRed: [-16.5, -8],
  // 3 candidate disc spawn spots per side (one is chosen at random each serve).
  discBlue: [
    [8.5, -8],
    [10.5, -15],
    [10.5, -1]
  ],
  discRed: [
    [-10.5, -1],
    [-10.5, -15],
    [-8.5, -8]
  ]
};
var TICK5 = 1;
var WIN_GOALS = 7;
var GAME_OVER_FLASH_TICKS = 70;
var TICKET_LOC5 = {
  red: { x: 22, y: 12, z: -8 },
  blue: { x: -22, y: 12, z: -8 }
};
var COUNTDOWN_TICKS = 30;
var GOAL_PULSE_TICKS = 13;
var FALL_TICKS2 = 12;
var PUCK_HOME_LERP = 0.2;
var TICKET_WIN = 16;
var TICKET_SHUTOUT = 32;
var PUCK_R = 0.072;
var DISC_R = 0.08;
var WALL_INSET = 0.12;
var LOOK_YAW_RANGE = 45;
var LOOK_PITCH_LO = -10;
var LOOK_PITCH_HI = 55;
var SENS_PREF = "vol_arcade:hockey_sens";
var TIP_SENS = "vol_arcade:tip_hockey_sens";
var LOOK_WIDE_SIGN = 1;
var LOOK_LONG_SIGN = -1;
var PUCK_CHASE = 0.8;
var CAM_HEIGHT2 = 3.5;
var CAM_BACK = 0;
var CAM_PITCH = 90;
var CAM_FOV2 = 70;
var HIT_BASE = 0.06;
var RAIL_RESTITUTION = 0.9;
var DISC_MIN = 0.14;
var DISC_MAX = 0.55;
var PARK_FORCE_TICKS = 60;
var STALL_TICKS = 100;
var CPU_SPEED = 0.06;
var CPU_SPEED_EASY = 0.032;
var PLAY_RANGE2 = 6;
var USE_MOLANG_RENDER = true;
var PUCK_SCALE = 0.4;
var DISC_SCALE = 0.5;
var MOLANG_SWAP = false;
var MOLANG_SIGN_X = 1;
var MOLANG_SIGN_Z = -1;
var OBJ_BAKED_YAW = 0;
var OTHER = { blue: "red", red: "blue" };
var SIDES = ["blue", "red"];
function rot(mx, mz) {
  const bx = mx / 16;
  const bz = mz / 16;
  switch ((MODEL_YAW % 360 + 360) % 360) {
    case 90:
      return { x: -bz, z: bx };
    case 180:
      return { x: -bx, z: -bz };
    case 270:
      return { x: bz, z: -bx };
    default:
      return { x: bx, z: bz };
  }
}
function buildFrame() {
  const gB = rot(LOC.goalBlue[0], LOC.goalBlue[1]);
  const gR = rot(LOC.goalRed[0], LOC.goalRed[1]);
  const cA = rot(LOC.cornerA[0], LOC.cornerA[1]);
  const cB = rot(LOC.cornerB[0], LOC.cornerB[1]);
  const post = rot(LOC.goalPost[0], LOC.goalPost[1]);
  const pB = rot(LOC.puckBlue[0], LOC.puckBlue[1]);
  const pR = rot(LOC.puckRed[0], LOC.puckRed[1]);
  const longAxis = Math.abs(gB.x - gR.x) >= Math.abs(gB.z - gR.z) ? "x" : "z";
  const wideAxis = longAxis === "x" ? "z" : "x";
  const lo = (p) => p[longAxis];
  const wi = (p) => p[wideAxis];
  const toFrame = (m) => {
    const p = rot(m[0], m[1]);
    return { long: lo(p), wide: wi(p) };
  };
  const minLong = Math.min(lo(cA), lo(cB));
  const maxLong = Math.max(lo(cA), lo(cB));
  const minWide = Math.min(wi(cA), wi(cB));
  const maxWide = Math.max(wi(cA), wi(cB));
  const centerLong = (minLong + maxLong) / 2;
  const centerWide = (minWide + maxWide) / 2;
  return {
    longAxis,
    wideAxis,
    centerLong,
    centerWide,
    wideHalf: (maxWide - minWide) / 2,
    goalWideHalf: Math.abs(wi(post) - wi(gB)),
    end: { blue: lo(gB), red: lo(gR) },
    puckLong: { blue: lo(pB), red: lo(pR) },
    fwd: { blue: Math.sign(centerLong - lo(gB)) || -1, red: Math.sign(centerLong - lo(gR)) || 1 },
    discSpawns: { blue: LOC.discBlue.map(toFrame), red: LOC.discRed.map(toFrame) }
  };
}
var FRAME = buildFrame();
var sessions5 = /* @__PURE__ */ new Map();
function toWorld(s, long, wide) {
  const local = { x: 0, y: SURFACE_Y, z: 0 };
  local[FRAME.longAxis] = long;
  local[FRAME.wideAxis] = wide;
  const r = rightVec(s.facing);
  const f = forwardVec(s.facing);
  return {
    x: s.core.x + local.x * r.x + local.z * f.x,
    y: s.core.y + local.y,
    z: s.core.z + local.x * r.z + local.z * f.z
  };
}
function longDirWorld(s) {
  const r = rightVec(s.facing);
  const f = forwardVec(s.facing);
  return FRAME.longAxis === "x" ? { x: r.x, y: 0, z: r.z } : { x: f.x, y: 0, z: f.z };
}
function clampHalf(side, m) {
  const inset = WALL_INSET + PUCK_R;
  const lo = Math.min(FRAME.centerLong, FRAME.end[side]) + inset;
  const hi = Math.max(FRAME.centerLong, FRAME.end[side]) - inset;
  m.long = Math.max(lo, Math.min(hi, m.long));
  const w = FRAME.wideHalf - inset;
  m.wide = Math.max(FRAME.centerWide - w, Math.min(FRAME.centerWide + w, m.wide));
}
var OWNER2 = "vol_arcade:owner";
function nearCabinet(cab, type, dist) {
  return safe(() => cab.dimension.getEntities({ type, location: cab.location, maxDistance: dist })) ?? [];
}
function owned(cab, type) {
  return nearCabinet(cab, type, 8).filter((e) => safe(() => e.getDynamicProperty(OWNER2)) === cab.id);
}
function standPucks(cab) {
  for (const e of owned(cab, PUCK)) safe(() => e.remove());
  const facing = safe(() => cab.getDynamicProperty(M_FACING2)) ?? "south";
  const tmp = pseudoSession(cab, facing);
  const yaw = tableYaw(tmp);
  for (const side of SIDES) {
    const pos = toWorld(tmp, FRAME.puckLong[side], FRAME.centerWide);
    const e = safe(() => cab.dimension.spawnEntity(PUCK, pos, { initialRotation: yaw }));
    if (e) {
      safe(() => e.setProperty("vol_arcade:side", side === "blue"));
      safe(() => e.setDynamicProperty(OWNER2, cab.id));
    }
  }
}
function pseudoSession(cab, facing) {
  const c = cab.location;
  const r = rightVec(facing);
  const f = forwardVec(facing);
  const ox = FRAME_OFFSET.long * r.x + FRAME_OFFSET.wide * f.x;
  const oz = FRAME_OFFSET.long * r.z + FRAME_OFFSET.wide * f.z;
  return {
    cabinetId: cab.id,
    dim: cab.dimension,
    facing,
    core: { x: c.x + ox, y: c.y, z: c.z + oz },
    players: {},
    starter: "blue",
    scores: { blue: 0, red: 0 },
    puck: { blue: zero(), red: zero() },
    disc: zero(),
    over: false,
    lockUntil: 0,
    falling: false,
    discLive: false,
    discIdleTicks: 0,
    cpuEasy: { blue: false, red: false },
    // start on the hard difficulty
    camLocked: {},
    sens: { blue: 1, red: 1 },
    puckEnt: {},
    snapSent: /* @__PURE__ */ new Map(),
    offSent: /* @__PURE__ */ new Map()
  };
}
function zero() {
  return { long: 0, wide: 0, vlong: 0, vwide: 0 };
}
function isLive(e) {
  return !!e && (safe(() => e.isValid) ?? false);
}
function getCab(s) {
  if (isLive(s.cabEnt)) return s.cabEnt;
  s.cabEnt = safe(() => world14.getEntity(s.cabinetId));
  return s.cabEnt;
}
function getDiscEnt(s) {
  if (isLive(s.discEnt)) return s.discEnt;
  const cab = getCab(s);
  s.discEnt = cab ? owned(cab, DISC)[0] : void 0;
  return s.discEnt;
}
function puckEntity(s, side) {
  const cached2 = s.puckEnt[side];
  if (isLive(cached2)) return cached2;
  const cab = getCab(s);
  if (!cab) return void 0;
  for (const e of owned(cab, PUCK)) {
    const loc = safe(() => e.location);
    if (loc && sideOf(s, loc) === side) {
      s.puckEnt[side] = e;
      return e;
    }
  }
  return void 0;
}
function worldToLong(s, w) {
  const r = rightVec(s.facing);
  const f = forwardVec(s.facing);
  const dx = w.x - s.core.x;
  const dz = w.z - s.core.z;
  return FRAME.longAxis === "x" ? dx * r.x + dz * r.z : dx * f.x + dz * f.z;
}
function longSide(long) {
  const blueIsHigh = FRAME.end.blue > FRAME.centerLong;
  return long >= FRAME.centerLong === blueIsHigh ? "blue" : "red";
}
function sideOf(s, w) {
  return longSide(worldToLong(s, w));
}
function startGame(cab, player, side) {
  if (sessions5.has(cab.id)) return;
  const facing = safe(() => cab.getDynamicProperty(M_FACING2)) ?? "south";
  const s = pseudoSession(cab, facing);
  s.players[side] = player.id;
  s.starter = side;
  s.disc = pitServe(side);
  s.puck.blue.long = FRAME.puckLong.blue;
  s.puck.blue.wide = FRAME.centerWide;
  s.puck.red.long = FRAME.puckLong.red;
  s.puck.red.wide = FRAME.centerWide;
  sessions5.set(cab.id, s);
  showFirstPlayTip(player);
  setScoreDisplay5(s);
  setProp(cab, "vol_arcade:game_over", false);
  enterPlayer(s, player, side);
  beginServe(s);
}
function setScoreDisplay5(s) {
  const cab = getCab(s);
  if (!cab) return;
  setProp(cab, "vol_arcade:score_blue", s.scores.blue);
  setProp(cab, "vol_arcade:score_red", s.scores.red);
}
function pulseGoal(s, side) {
  const prop = side === "blue" ? "vol_arcade:goal_blue" : "vol_arcade:goal_red";
  const cab = getCab(s);
  if (!cab) return;
  setProp(cab, prop, true);
  system17.runTimeout(() => {
    const c = getCab(s);
    if (c) setProp(c, prop, false);
  }, GOAL_PULSE_TICKS);
}
function pitServe(side) {
  const spots = FRAME.discSpawns[side];
  const spot = spots[Math.floor(Math.random() * spots.length)] ?? { long: FRAME.centerLong, wide: FRAME.centerWide };
  return { long: spot.long, wide: spot.wide, vlong: 0, vwide: 0 };
}
function beginServe(s) {
  s.lockUntil = currentTick() + COUNTDOWN_TICKS;
  s.discLive = false;
  s.discIdleTicks = 0;
  serveSound(s, "note.hat", 0.8);
  system17.runTimeout(() => serveSound(s, "note.hat", 1), 10);
  system17.runTimeout(() => serveSound(s, "note.hat", 1.2), 20);
  system17.runTimeout(() => serveSound(s, "note.pling", 1.5), 30);
}
function serveSound(s, sound, pitch) {
  if (!sessions5.has(s.cabinetId)) return;
  for (const side of SIDES) {
    const pid = s.players[side];
    const p = pid ? safe(() => world14.getEntity(pid)) : void 0;
    if (p instanceof Player14) safe(() => p.playSound(sound, { pitch }));
  }
}
function joinGame(cab, player, side) {
  const s = sessions5.get(cab.id);
  if (!s || s.over) return;
  if (s.players.blue === player.id || s.players.red === player.id) return;
  if (s.players[side]) {
    safe(() => player.onScreenDisplay.setActionBar(__i18n.M(tr("vol_arcade.hockey.in_progress"))));
    return;
  }
  s.players[side] = player.id;
  showFirstPlayTip(player);
  enterPlayer(s, player, side);
  announce(s, tr("vol_arcade.hockey.challenger"));
}
function cabinetTip(cab, player) {
  const bar = (m) => safe(() => player.onScreenDisplay.setActionBar(__i18n.M(m)));
  const s = sessions5.get(cab.id);
  if (!s) {
    bar(tr("vol_arcade.hockey.press_start"));
    return;
  }
  if (s.players.blue === player.id || s.players.red === player.id) return;
  const free = SIDES.find((side) => !s.players[side]);
  if (free) bar(tr(free === "blue" ? "vol_arcade.hockey.join_blue" : "vol_arcade.hockey.join_red"));
  else bar(tr("vol_arcade.hockey.in_progress"));
}
function enterPlayer(s, player, side) {
  delete s.camLocked[side];
  const rawSens = getNumPref(player, SENS_PREF, 100);
  s.sens[side] = Math.max(0.25, Math.min(4, rawSens > 10 ? rawSens / 100 : rawSens));
  hockeySensTip(player);
  lockPlayer(player);
  faceAndCamera(s, player, side);
}
function hockeySensTip(player) {
  if (safe(() => player.getDynamicProperty(TIP_SENS)) === true) return;
  safe(() => player.setDynamicProperty(TIP_SENS, true));
  showTipPopup(player, tr("vol_arcade.hockey.tip_sens"));
}
function lockPlayer(player) {
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory4.LateralMovement, false));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory4.Jump, false));
}
function unlockPlayer(player) {
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory4.LateralMovement, true));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory4.Jump, true));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory4.Camera, true));
}
function reseatPlayer(s, player, side) {
  const dir = longDirWorld(s);
  const sign = FRAME.fwd[side];
  const toward = { x: dir.x * sign, z: dir.z * sign };
  const yaw = Math.atan2(-toward.x, toward.z) * 180 / Math.PI;
  const ownEnd = toWorld(s, FRAME.end[side], FRAME.centerWide);
  const stand = { x: ownEnd.x - toward.x * 0.5, y: s.core.y, z: ownEnd.z - toward.z * 0.5 };
  safe(() => player.teleport(stand, { rotation: { x: restPitch(side, s.sens[side] || 1), y: yaw } }));
  return yaw;
}
function faceAndCamera(s, player, side) {
  const yaw = reseatPlayer(s, player, side);
  const dir = longDirWorld(s);
  const toward = { x: dir.x * FRAME.fwd[side], z: dir.z * FRAME.fwd[side] };
  const center = toWorld(s, FRAME.centerLong, FRAME.centerWide);
  const cam = { x: center.x - toward.x * CAM_BACK, y: center.y + CAM_HEIGHT2, z: center.z - toward.z * CAM_BACK };
  safe(
    () => player.camera.setCamera("minecraft:free", {
      location: cam,
      rotation: { x: CAM_PITCH, y: yaw },
      easeOptions: { easeTime: 0.6, easeType: EasingType3.InOutSine }
    })
  );
  safe(() => player.camera.setFov({ fov: CAM_FOV2 }));
}
function releasePlayer(player) {
  unlockPlayer(player);
  safe(() => player.camera.setFov());
  safe(() => player.camera.clear());
}
function endGame4(s, winner) {
  s.over = true;
  if (winner) {
    const won = OTHER[winner];
    const margin = WIN_GOALS - s.scores[won];
    const reward = Math.round(TICKET_WIN + (margin - 1) / (WIN_GOALS - 1) * (TICKET_SHUTOUT - TICKET_WIN));
    const pid = s.players[won];
    const p = pid ? safe(() => world14.getEntity(pid)) : void 0;
    if (p instanceof Player14) {
      addToLeaderboard(GAME_ID4, p, 1);
      const cab2 = safe(() => world14.getEntity(s.cabinetId));
      if (reward > 0 && cab2) dispenseTickets(cab2, TICKET_LOC5[won], reward, GAME_OVER_FLASH_TICKS - 20);
    }
    const key = winner === "blue" ? "vol_arcade.hockey.win_blue" : "vol_arcade.hockey.win_red";
    announce(s, tr(key, s.scores.blue, s.scores.red));
  } else {
    announce(s, tr("vol_arcade.hockey.ended"));
  }
  for (const side of SIDES) {
    const pid = s.players[side];
    const p = pid ? safe(() => world14.getEntity(pid)) : void 0;
    if (p instanceof Player14) releasePlayer(p);
  }
  const cab = safe(() => world14.getEntity(s.cabinetId));
  if (cab) for (const e of owned(cab, DISC)) safe(() => e.remove());
  sessions5.delete(s.cabinetId);
  if (cab) {
    standPucks(cab);
    setProp(cab, "vol_arcade:game_over", true);
    const cabId = s.cabinetId;
    system17.runTimeout(() => {
      if (sessions5.has(cabId)) return;
      const c = safe(() => world14.getEntity(cabId));
      if (!c) return;
      setProp(c, "vol_arcade:game_over", false);
      setProp(c, "vol_arcade:score_blue", 0);
      setProp(c, "vol_arcade:score_red", 0);
    }, GAME_OVER_FLASH_TICKS);
  }
}
function announce(s, msg) {
  for (const side of SIDES) {
    const pid = s.players[side];
    const p = pid ? safe(() => world14.getEntity(pid)) : void 0;
    if (p instanceof Player14) safe(() => p.onScreenDisplay.setActionBar(__i18n.M(msg)));
  }
}
function tick2() {
  const nowTick = currentTick();
  for (const s of sessions5.values()) {
    if (s.over) continue;
    const cab = getCab(s);
    if (!cab) {
      sessions5.delete(s.cabinetId);
      continue;
    }
    const locked = nowTick < s.lockUntil;
    for (const side of SIDES) {
      const pid = s.players[side];
      if (pid) {
        const p = world14.getEntity(pid);
        if (!(p instanceof Player14) || !near(p.location, s.core, PLAY_RANGE2)) {
          delete s.players[side];
          if (p instanceof Player14) releasePlayer(p);
          if (side === s.starter) {
            endGame4(s, void 0);
            break;
          }
          announce(s, tr("vol_arcade.hockey.left", side.toUpperCase()));
        } else {
          const wantCam = !locked;
          if (s.camLocked[side] !== wantCam) {
            safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory4.Camera, wantCam));
            s.camLocked[side] = wantCam;
          }
          if (!locked) drivePuckFromLook(s, side, p);
        }
      }
      if (!s.players[side] && !locked) driveCpu(s, side);
    }
    if (locked) {
      for (const side of SIDES) {
        const p = s.puck[side];
        p.long += (FRAME.puckLong[side] - p.long) * PUCK_HOME_LERP;
        p.wide += (FRAME.centerWide - p.wide) * PUCK_HOME_LERP;
        p.vlong = 0;
        p.vwide = 0;
      }
    }
    if (s.over) continue;
    if (!locked && !s.falling) {
      stepDisc(s);
      if (!s.over) checkDiscStall(s);
    }
    if (s.over) continue;
    renderEntities(s);
  }
}
function restPitch(side, sens) {
  const nearEnd = FRAME.end[side] - FRAME.fwd[side] * (WALL_INSET + PUCK_R);
  const span = FRAME.centerLong - nearEnd;
  const t = span !== 0 ? (FRAME.puckLong[side] - nearEnd) / span : 0;
  const t0 = LOOK_LONG_SIGN >= 0 ? t : 1 - t;
  return LOOK_PITCH_LO + Math.max(0, Math.min(1, t0)) * (LOOK_PITCH_HI - LOOK_PITCH_LO) / (sens || 1);
}
function drivePuckFromLook(s, side, player) {
  const look = safe(() => player.getRotation());
  if (!look) return;
  const sens = s.sens[side] || 1;
  const dir = longDirWorld(s);
  const refYaw = Math.atan2(-dir.x * FRAME.fwd[side], dir.z * FRAME.fwd[side]) * 180 / Math.PI;
  const dy = wrap180(look.y - refYaw);
  const wideSign = LOOK_WIDE_SIGN * FRAME.fwd[side];
  const wideT = FRAME.centerWide + wideSign * (dy * sens / LOOK_YAW_RANGE) * (FRAME.wideHalf - WALL_INSET - PUCK_R);
  const t0 = Math.max(0, Math.min(1, (look.x - LOOK_PITCH_LO) * sens / (LOOK_PITCH_HI - LOOK_PITCH_LO)));
  const t = LOOK_LONG_SIGN >= 0 ? t0 : 1 - t0;
  const nearEnd = FRAME.end[side] - FRAME.fwd[side] * (WALL_INSET + PUCK_R);
  const longT = nearEnd + (FRAME.centerLong - nearEnd) * t;
  chase(s.puck[side], side, longT, wideT);
}
function driveCpu(s, side) {
  const p = s.puck[side];
  const fwd = FRAME.fwd[side];
  const ownSign = Math.sign(FRAME.end[side] - FRAME.centerLong);
  const discOnOurHalf = Math.sign(s.disc.long - FRAME.centerLong) === ownSign;
  const standoff = PUCK_R + DISC_R + 0.04;
  const discSpeed = Math.hypot(s.disc.vlong, s.disc.vwide);
  let longT;
  let wideT;
  if (discOnOurHalf) {
    wideT = s.disc.wide;
    longT = discSpeed < 0.05 ? s.disc.long + fwd * standoff : s.disc.long - fwd * standoff;
  } else {
    longT = (FRAME.centerLong + FRAME.end[side]) / 2;
    wideT = FRAME.centerWide;
  }
  const spd = s.cpuEasy[side] ? CPU_SPEED_EASY : CPU_SPEED;
  const nl = p.long + Math.max(-spd, Math.min(spd, longT - p.long));
  const nw = p.wide + Math.max(-spd, Math.min(spd, wideT - p.wide));
  p.vlong = nl - p.long;
  p.vwide = nw - p.wide;
  p.long = nl;
  p.wide = nw;
  clampHalf(side, p);
}
function chase(p, side, longT, wideT) {
  const nl = p.long + (longT - p.long) * PUCK_CHASE;
  const nw = p.wide + (wideT - p.wide) * PUCK_CHASE;
  p.vlong = nl - p.long;
  p.vwide = nw - p.wide;
  p.long = nl;
  p.wide = nw;
  clampHalf(side, p);
}
function stepDisc(s) {
  const d = s.disc;
  for (const side of SIDES) {
    const p = s.puck[side];
    let nl = d.long - p.long;
    let nw = d.wide - p.wide;
    let dist = Math.hypot(nl, nw);
    const minD = PUCK_R + DISC_R;
    if (dist >= minD) continue;
    if (dist < 1e-3) {
      nl = FRAME.fwd[side];
      nw = 0;
      dist = 1;
    }
    const len = Math.hypot(nl, nw) || 1;
    nl /= len;
    nw /= len;
    const puckSpeed = Math.hypot(p.vlong, p.vwide);
    const discInSpeed = Math.hypot(d.vlong, d.vwide);
    const push = Math.min(DISC_MAX, Math.max(DISC_MIN, puckSpeed + HIT_BASE));
    d.long = p.long + nl * (minD + 2e-3);
    d.wide = p.wide + nw * (minD + 2e-3);
    d.vlong = nl * push;
    d.vwide = nw * push;
    s.discLive = true;
    if (!s.players[side]) s.cpuEasy[side] = !s.cpuEasy[side];
    playAt(s, "vol_arcade.hockey.puck_hit", d.long, d.wide, pitchFor(puckSpeed + discInSpeed, 0.2, 1));
  }
  if (s.discLive) {
    const sp = Math.hypot(d.vlong, d.vwide) || 1;
    const cl = Math.max(DISC_MIN, Math.min(DISC_MAX, sp));
    d.vlong *= cl / sp;
    d.vwide *= cl / sp;
  }
  d.long += d.vlong;
  d.wide += d.vwide;
  const discSpeed = Math.hypot(d.vlong, d.vwide);
  const wallPitch = pitchFor(discSpeed, DISC_MIN, DISC_MAX);
  const wMax = FRAME.wideHalf - WALL_INSET - DISC_R;
  if (d.wide > FRAME.centerWide + wMax) {
    d.wide = FRAME.centerWide + wMax;
    d.vwide = -Math.abs(d.vwide) * RAIL_RESTITUTION;
    playAt(s, "vol_arcade.hockey.wall_hit", d.long, d.wide, wallPitch);
  } else if (d.wide < FRAME.centerWide - wMax) {
    d.wide = FRAME.centerWide - wMax;
    d.vwide = Math.abs(d.vwide) * RAIL_RESTITUTION;
    playAt(s, "vol_arcade.hockey.wall_hit", d.long, d.wide, wallPitch);
  }
  for (const side of SIDES) {
    const line = FRAME.end[side];
    const ownDir = Math.sign(FRAME.end[side] - FRAME.centerLong);
    const reached = ownDir > 0 ? d.long >= line - DISC_R : d.long <= line + DISC_R;
    if (!reached) continue;
    if (Math.abs(d.wide - FRAME.centerWide) < FRAME.goalWideHalf) {
      score(s, side);
      return;
    }
    const rail = line - ownDir * (WALL_INSET + DISC_R);
    d.long = rail;
    d.vlong = -d.vlong * RAIL_RESTITUTION;
    playAt(s, "vol_arcade.hockey.wall_hit", d.long, d.wide, wallPitch);
  }
}
function playAt(s, sound, long, wide, pitch) {
  const opts = pitch !== void 0 ? { pitch } : void 0;
  safe(() => s.dim.playSound(sound, toWorld(s, long, wide), opts));
}
function pitchFor(vel, lo, hi) {
  const t = Math.max(0, Math.min(1, (vel - lo) / (hi - lo)));
  return 0.75 + t * 0.5;
}
function score(s, scorer) {
  s.scores[scorer]++;
  setScoreDisplay5(s);
  pulseGoal(s, scorer);
  announce(s, tr("vol_arcade.hockey.score", s.scores.blue, s.scores.red));
  const won = s.scores[scorer] >= WIN_GOALS;
  s.disc.vlong = 0;
  s.disc.vwide = 0;
  s.discLive = false;
  s.falling = true;
  s.lockUntil = currentTick() + FALL_TICKS2;
  playAt(s, "vol_arcade.hockey.fall", s.disc.long, s.disc.wide);
  for (const side of SIDES) {
    const pid = s.players[side];
    const pl = pid ? safe(() => world14.getEntity(pid)) : void 0;
    if (pl instanceof Player14) reseatPlayer(s, pl, side);
  }
  system17.runTimeout(() => {
    if (!sessions5.has(s.cabinetId) || s.over) return;
    s.falling = false;
    if (won) {
      endGame4(s, scorer);
      return;
    }
    s.disc = pitServe(scorer);
    beginServe(s);
  }, FALL_TICKS2);
}
function forceDisc(s, towardHuman) {
  const cpu = OTHER[towardHuman];
  const speed = (DISC_MIN + DISC_MAX) / 2;
  s.disc.vlong = FRAME.fwd[cpu] * speed;
  s.disc.vwide = (Math.random() - 0.5) * speed * 0.6;
  s.discLive = true;
}
function checkDiscStall(s) {
  const discSide = longSide(s.disc.long);
  if (s.discLive || currentTick() < s.lockUntil || s.players[discSide]) {
    s.discIdleTicks = 0;
    return;
  }
  s.discIdleTicks += TICK5;
  const human = OTHER[discSide];
  if (s.discIdleTicks >= PARK_FORCE_TICKS) {
    forceDisc(s, human);
    return;
  }
  if (s.discIdleTicks >= STALL_TICKS) {
    s.discIdleTicks = 0;
    s.disc = pitServe(human);
    beginServe(s);
  }
}
function renderEntities(s) {
  const cab = getCab(s);
  if (!cab) return;
  for (const side of SIDES) {
    const e = puckEntity(s, side);
    if (!e) continue;
    if (USE_MOLANG_RENDER) molangOffset(s, e, s.puck[side], FRAME.puckLong[side], FRAME.centerWide, PUCK_SCALE);
    else safe(() => e.teleport(toWorld(s, s.puck[side].long, s.puck[side].wide)));
  }
  let disc = getDiscEnt(s);
  if (!disc) {
    const discAnchor = USE_MOLANG_RENDER ? toWorld(s, FRAME.centerLong, FRAME.centerWide) : toWorld(s, s.disc.long, s.disc.wide);
    const spawned = safe(() => cab.dimension.spawnEntity(DISC, discAnchor, { initialRotation: tableYaw(s) }));
    if (spawned) safe(() => spawned.setDynamicProperty(OWNER2, cab.id));
    disc = spawned;
    s.discEnt = spawned;
    s.discFlags = void 0;
    s.snapSent.clear();
    s.offSent.clear();
  }
  if (disc) {
    if (USE_MOLANG_RENDER) molangOffset(s, disc, s.disc, FRAME.centerLong, FRAME.centerWide, DISC_SCALE);
    else safe(() => disc.teleport(toWorld(s, s.disc.long, s.disc.wide)));
    const falling = s.falling;
    const fallRed = longSide(s.disc.long) === "red";
    const ghost = currentTick() < s.lockUntil && !s.falling;
    const f = s.discFlags;
    if (!f || f.falling !== falling) safe(() => disc.setProperty("vol_arcade:falling", falling));
    if (!f || f.fallRed !== fallRed) safe(() => disc.setProperty("vol_arcade:fall_red", fallRed));
    if (!f || f.ghost !== ghost) safe(() => disc.setProperty("vol_arcade:ghost", ghost));
    s.discFlags = { falling, fallRed, ghost };
  }
}
function tableYaw(s) {
  return normYaw(cardinalToYaw(s.facing) + OBJ_BAKED_YAW);
}
function molangOffset(s, e, m, anchorLong, anchorWide, scale) {
  let ox = m.long - anchorLong;
  let oz = m.wide - anchorWide;
  if (MOLANG_SWAP) [ox, oz] = [oz, ox];
  const f = 16 / scale;
  const wx = ox * f * MOLANG_SIGN_X;
  const wz = oz * f * MOLANG_SIGN_Z;
  const last = s.offSent.get(e.id);
  if (!last || last.x !== wx || last.z !== wz) {
    setProp(e, "vol_arcade:off_x", wx);
    setProp(e, "vol_arcade:off_z", wz);
    s.offSent.set(e.id, { x: wx, z: wz });
  }
  const snap = currentTick() < s.lockUntil;
  if (s.snapSent.get(e.id) !== snap) {
    setProp(e, "vol_arcade:snap", snap);
    s.snapSent.set(e.id, snap);
  }
}
function near(a, b, r) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return dx * dx + dz * dz <= r * r;
}
function wrap180(a) {
  return ((a + 180) % 360 + 360) % 360 - 180;
}
function onHockeyBuilt(ctx) {
  safe(() => ctx.cabinet.setDynamicProperty(M_FACING2, ctx.facing));
  standPucks(ctx.cabinet);
}
function onHockeyDestroy(ctx) {
  const s = sessions5.get(ctx.cabinet.id);
  if (s) endGame4(s, void 0);
  for (const e of owned(ctx.cabinet, PUCK)) safe(() => e.remove());
  for (const e of owned(ctx.cabinet, DISC)) safe(() => e.remove());
}
function onPuckInteract(puck, player) {
  const ownerId = safe(() => puck.getDynamicProperty(OWNER2));
  const loc = safe(() => puck.location) ?? player.location;
  const cab = (ownerId ? safe(() => world14.getEntity(ownerId)) : void 0) ?? nearestCabinet2(loc);
  if (!cab) return;
  if (player.isSneaking) {
    handleSneakModify(cab, player);
    return;
  }
  const facing = safe(() => cab.getDynamicProperty(M_FACING2)) ?? "south";
  const side = sideOf(pseudoSession(cab, facing), loc);
  if (!sessions5.has(cab.id)) startGame(cab, player, side);
  else joinGame(cab, player, side);
}
function onCabinetInteract(cab, player) {
  if (player.isSneaking) handleSneakModify(cab, player);
  else cabinetTip(cab, player);
}
function initHockey() {
  ensureLeaderboard(GAME_ID4, "\xA7bAir Hockey Wins");
  registerTicketAnchor(CABINET2, TICKET_LOC5.blue);
  for (const p of world14.getAllPlayers()) syncHighscore(GAME_ID4, p);
  system17.runInterval(() => {
    if (sessions5.size > 0) tick2();
  }, TICK5);
  world14.afterEvents.playerButtonInput.subscribe((e) => {
    if (e.button !== InputButton2.Sneak || e.newButtonState !== ButtonState2.Pressed) return;
    for (const [, s] of [...sessions5]) {
      for (const side of SIDES) {
        if (s.players[side] !== e.player.id) continue;
        delete s.players[side];
        releasePlayer(e.player);
        if (side === s.starter) endGame4(s, void 0);
        else announce(s, tr("vol_arcade.hockey.left_cpu", side.toUpperCase()));
        return;
      }
    }
  });
  world14.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    const player = e.player;
    const target = e.target;
    if (target.typeId === PUCK)
      system17.run(() => onPuckInteract(target, player));
    else if (target.typeId === CABINET2) system17.run(() => onCabinetInteract(target, player));
  });
  world14.afterEvents.entityHitEntity.subscribe((e) => {
    const player = e.damagingEntity;
    if (!(player instanceof Player14)) return;
    const target = e.hitEntity;
    if (target.typeId === PUCK) onPuckInteract(target, player);
    else if (target.typeId === CABINET2) onCabinetInteract(target, player);
  });
  const cleanup4 = () => {
    for (const [, s] of [...sessions5]) {
      for (const side of SIDES) {
        const pid = s.players[side];
        const p = pid ? safe(() => world14.getEntity(pid)) : void 0;
        if (p instanceof Player14) releasePlayer(p);
      }
    }
    sessions5.clear();
    safe(() => {
      for (const e of findEntities({ type: DISC })) e.remove();
    });
    safe(() => {
      for (const e of findEntities({ type: PUCK })) e.remove();
    });
    for (const p of world14.getAllPlayers()) unlockPlayer(p);
    for (const cab of findEntities({ type: CABINET2 })) {
      standPucks(cab);
      setProp(cab, "vol_arcade:game_over", false);
      setProp(cab, "vol_arcade:score_blue", 0);
      setProp(cab, "vol_arcade:score_red", 0);
    }
  };
  system17.run(cleanup4);
  system17.runTimeout(cleanup4, 60);
  world14.afterEvents.playerSpawn.subscribe((e) => {
    syncHighscore(GAME_ID4, e.player);
    if (!sessions5.size) unlockPlayer(e.player);
  });
}
function nearestCabinet2(loc) {
  let best;
  let bd = 36;
  for (const cab of findEntities({ type: CABINET2, location: loc, maxDistance: 6 })) {
    const cl = safe(() => cab.location);
    if (!cl) continue;
    const d = (cl.x - loc.x) ** 2 + (cl.z - loc.z) ** 2;
    if (d < bd) {
      bd = d;
      best = cab;
    }
  }
  return best;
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
var sessions6 = /* @__PURE__ */ new Map();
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
    const reward = scaleTickets(s.score, SCORE_PER_165);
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
    startSession3(cab, player);
    return;
  }
  if (s.playerId !== player.id) {
    const last = busyNotice3.get(player.id) ?? -1e3;
    if (currentTick() - last >= 20) {
      busyNotice3.set(player.id, currentTick());
      const owner = getPlayer(s);
      safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "Someone"))));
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
  ensureLeaderboard(GAME_ID5, "\xA7eBall Drop High Scores");
  registerTicketAnchor(CABINET3, TICKET_LOC6);
  for (const p of world15.getAllPlayers()) syncHighscore(GAME_ID5, p);
  cleanup();
  system18.runTimeout(cleanup, 60);
  system18.runInterval(() => {
    if (sessions6.size > 0) gameTick3();
  }, TICK6);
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
  world15.afterEvents.playerSpawn.subscribe((e) => syncHighscore(GAME_ID5, e.player));
}

// scripts/machines/claw/index.ts
import {
  world as world16,
  system as system19,
  Player as Player16,
  ItemStack as ItemStack6,
  InputPermissionCategory as InputPermissionCategory5,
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
var sessions7 = /* @__PURE__ */ new Map();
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
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory5.LateralMovement, !locked));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory5.Jump, !locked));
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
  const w = localToWorld2(cab, IDLE_X, DROP_Y, IDLE_Z);
  const player = s.test ? void 0 : getPlayer2(s);
  if (w && (!s.test || TEST_DROP_PRIZE || s.wonKit)) {
    const prize = s.wonKit ? buildBlockKit(player) : safe(() => new ItemStack6(s.won, 1));
    if (prize) safe(() => cab.dimension.spawnItem(prize, w));
    else if (s.wonKit) {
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
  s.holding = false;
  s.won = void 0;
  s.wonKit = false;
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
        if (s.paid > 0 && player) giveTickets(player, s.paid);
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
          dispensePrize(s, cab);
          clawSound(cab, "vol_arcade.claw.unclasp");
          s.acted = true;
        }
        if (dt >= DOWN_TICKS + DROP_HOLD && !s.resulted) {
          clawSound(cab, "vol_arcade.claw.ascend");
          s.resulted = true;
        }
        if (dt >= DOWN_TICKS + DROP_HOLD + UP_TICKS) {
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
function maintainFields() {
  const now = currentTick();
  const delta = Math.max(0, Math.min(now - lastMaintainTick, FIELD_TICK * 2));
  lastMaintainTick = now;
  if (fieldsDirty || cabCache.some((c) => !isLive3(c))) {
    fieldsDirty = false;
    cabCache = findEntities({ type: CABINET4 });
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
    const free = safe(() => player.getGameMode() === GameMode3.Creative) ?? false;
    if (!free && getBalance(player) < CLAW_COST) {
      const last = busyNotice4.get(player.id) ?? -1e3;
      if (currentTick() - last >= 20) {
        busyNotice4.set(player.id, currentTick());
        safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.claw.needtickets", String(CLAW_COST)))));
        safe(() => player.playSound("vol_arcade.busy"));
      }
      return;
    }
    startSession4(cab, player, 0);
    if (!free) beginTicketDrain(cab.id, player);
    return;
  }
  if (s.playerId !== player.id) {
    const last = busyNotice4.get(player.id) ?? -1e3;
    if (currentTick() - last >= 20) {
      busyNotice4.set(player.id, currentTick());
      const owner = getPlayer2(s);
      safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "Someone"))));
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
  ensureLeaderboard(GAME_ID6, "\xA7dClaw Machine \u2014 Plushies Won");
  for (const p of world16.getAllPlayers()) syncHighscore(GAME_ID6, p);
  cleanup2();
  lastMaintainTick = currentTick();
  system19.runTimeout(maintainFields, 40);
  system19.runInterval(() => {
    if (sessions7.size > 0) gameTick4();
  }, TICK7);
  system19.runInterval(maintainFields, FIELD_TICK);
  world16.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    if (e.target?.typeId !== CABINET4) return;
    const cab = e.target;
    const player = e.player;
    system19.run(() => onInteract2(cab, player));
  });
  world16.afterEvents.playerButtonInput.subscribe((e) => {
    if (e.button === InputButton3.Sneak && e.newButtonState === ButtonState3.Pressed) onSneak(e.player);
  });
  system19.afterEvents.scriptEventReceive.subscribe(
    (e) => {
      const src = e.sourceEntity instanceof Player16 ? e.sourceEntity : void 0;
      if (e.id === "vol_arcade:clawtest") onTestCommand(src, (e.message ?? "").trim());
      else if (e.id === "vol_arcade:kittest") onKitTestCommand(src, (e.message ?? "").trim());
    },
    { namespaces: ["vol_arcade"] }
  );
  world16.afterEvents.playerSpawn.subscribe((e) => {
    lockInput(e.player, false);
    safe(() => e.player.camera.setFov());
    syncHighscore(GAME_ID6, e.player);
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
  InputPermissionCategory as InputPermissionCategory6,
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
var sessions8 = /* @__PURE__ */ new Map();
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
function spawnStarter(cab) {
  removeStarter(cab);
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
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory6.LateralMovement, false));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory6.Jump, false));
}
function unseatPlayer2(player) {
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory6.LateralMovement, true));
  safe(() => player.inputPermissions.setPermissionCategory(InputPermissionCategory6.Jump, true));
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
  const reward = scaleTickets(reached, 5);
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
      safe(() => player.sendMessage(__i18n.M(tr("vol_arcade.common.busy", owner?.name ?? "Someone"))));
      safe(() => player.playSound("vol_arcade.busy"));
    }
    return;
  }
  if (player.isSneaking && handleSneakModify(cab, player)) return;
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
  sessions8.clear();
  for (const type of [BUTTON, BUTTON_FRONT, STARTER]) for (const e of findEntities({ type })) safe(() => e.remove());
  for (const cab of findEntities({ type: CABINET5 })) {
    setProp(cab, P_STATE2, 0);
    setProp(cab, P_RAISED, 0);
    for (let color = 0; color < COLORS; color++) setProp(cab, P_SLOT[color], color);
    spawnStarter(cab);
  }
  for (const p of world17.getAllPlayers()) unseatPlayer2(p);
}
function initMemory() {
  ensureLeaderboard(GAME_ID7, "\xA7dMemory \u2014 Longest Sequence");
  registerTicketAnchor(CABINET5, TICKET_LOC7);
  for (const p of world17.getAllPlayers()) syncHighscore(GAME_ID7, p);
  cleanup3();
  system20.runTimeout(cleanup3, 40);
  system20.runInterval(maintain, MAINT_TICK);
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
  world17.afterEvents.playerSpawn.subscribe((e) => {
    unseatPlayer2(e.player);
    syncHighscore(GAME_ID7, e.player);
  });
}

// scripts/core/portal.ts
import { system as system21, world as world18 } from "@minecraft/server";
var PORTAL = "vol_arcade:portal_main";
var REACH = 0.8;
var EXIT_STEP = 1;
var DOOR_LOW = -0.5;
var DOOR_HIGH = 2;
var TICK8 = 5;
var portalCache = [];
var cacheDirty = true;
function isLive5(e) {
  return !!e && (safe(() => e.isValid) ?? false);
}
function portals() {
  if (cacheDirty || portalCache.some((p) => !isLive5(p))) {
    portalCache = findEntities({ type: PORTAL });
    cacheDirty = false;
  }
  return portalCache;
}
function inDoorway(portal, player) {
  const a = safe(() => portal.location);
  const b = safe(() => player.location);
  if (!a || !b) return false;
  const dy = b.y - a.y;
  if (dy < DOOR_LOW || dy >= DOOR_HIGH) return false;
  return Math.hypot(a.x - b.x, a.z - b.z) <= REACH;
}
function exitSpot(portal) {
  const at = safe(() => portal.location);
  const yaw = safe(() => portal.getRotation().y);
  if (!at || yaw === void 0) return void 0;
  const r = yaw * Math.PI / 180;
  return {
    loc: { x: at.x - Math.sin(r) * EXIT_STEP, y: at.y, z: at.z + Math.cos(r) * EXIT_STEP },
    rot: { x: 0, y: yaw }
  };
}
function tick3() {
  const live2 = portals();
  if (live2.length === 0) return;
  for (const player of world18.getAllPlayers()) {
    if (isCharging(player.id)) continue;
    const portal = live2.find((p) => inDoorway(p, player));
    if (!portal) continue;
    beginWindup(player, {
      hold: (p) => inDoorway(portal, p),
      arrive: (p) => void enterArcade(p, exitSpot(portal)).catch(() => void 0)
    });
  }
}
function onPortalBuilt() {
  cacheDirty = true;
}
function onPortalDestroy() {
  cacheDirty = true;
  cancelAllWindups();
}
function initPortal() {
  system21.runInterval(tick3, TICK8);
  world18.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    if (e.target?.typeId !== PORTAL) return;
    const portal = e.target;
    const player = e.player;
    system21.run(() => handleSneakModify(portal, player));
  });
  world18.afterEvents.entityLoad.subscribe((e) => {
    if (safe(() => e.entity.typeId) === PORTAL) cacheDirty = true;
  });
}

// scripts/main.ts
system22.run(() => {
  initClock();
  initArcadeDim();
  initPortalFx();
  initGuideBook();
  initAnchorWatch();
  initTicketDispenser();
  initDino();
  initDance();
  initBonk();
  initBowling();
  initHockey();
  initBallDrop();
  initClaw();
  initMemory();
  const SCREEN2 = "vol_arcade:cabinet_screen";
  registerRecipe({
    cartridge: "vol_arcade:cartridge_dino",
    cabinet: "vol_arcade:dino_main",
    name: "Billy The Jogger",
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
    name: "Bonk-a-Mole",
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
    name: "Beat Rush",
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
  const RACK2 = "vol_arcade:cabinet_tube";
  registerRecipe({
    cartridge: "vol_arcade:cartridge_bowling",
    cabinet: "vol_arcade:bowling_main",
    name: "Strike Zone",
    leaderboard: "bowling",
    cartVariant: 4,
    // cabinet_core cartridge state → cartridge_bowling model
    desc: "vol_arcade.bowling.desc",
    cabinetOffset: { x: 2, y: 1, z: 0 },
    // score-screen cabinet: 2 blocks left of the left rack (the player places
    //                                        the screen above the left rack at {-1,1,0}; the entity sits out to the left)
    bakedFrontYaw: 90,
    cells: [
      { x: 2, y: 1, z: 0, block: SCREEN2, ghostBaked: 180 },
      // screen above the left rack → absorbed → cabinet
      { x: -2, y: 0, z: 0, block: RACK2, keep: true },
      //         left rack (decorative; survives build)
      { x: 2, y: 0, z: 0, block: RACK2, keep: true }
      //          right rack (dispenses the ball; survives build)
    ],
    areas: [
      // 5-wide x 10-long starter lane, 1 block below, behind the racks (z 1..10). Blue (mandatory) — gates
      // the build. Accepts ANY planks (cheap survival material); onBowlingBuilt converts them to lane/gutter.
      // NOTE: keep d in sync with STARTER_LANE in the bowling module.
      {
        block: "vol_arcade:bowling_lane",
        accepts: anyPlanks,
        acceptKey: "vol_arcade.build.any_planks",
        x: -2,
        y: -1,
        z: 1,
        w: 5,
        h: 1,
        d: 10,
        keep: true
      }
    ],
    // The PIN DECK + the next GOLD lane row follow the lane length (one at a time): fill a gold row to extend
    // the lane by one (up to 12), which pushes the pin deck back; place the pin deck to finish the build.
    dynamic: bowlingDynamic,
    fill: [],
    // invisible console anchor
    regionClear: true,
    // Destroying the machine gives the lane materials back (mining a single tile uses the block's own loot).
    regionDrops: {
      "vol_arcade:bowling_lane": "minecraft:oak_planks",
      "vol_arcade:bowling_gutter": "minecraft:oak_stairs"
    },
    onBuilt: onBowlingBuilt,
    onDestroy: onBowlingDestroy
    // tear down the ball-return cabinet + any loose balls
  });
  registerRecipe({
    cartridge: "vol_arcade:cartridge_hockey",
    cabinet: "vol_arcade:hockey_main",
    name: "Air Hockey",
    leaderboard: "hockey",
    // scored by dominance (win margin) + a fast-game bonus (see hockey SCORE_* constants)
    // Per-player look sensitivity, stored as an integer PERCENT (50 slow … 200 fast; the hockey module
    // divides by 100 on seat-in). Integer steps only — fractional slider steps accumulate float error
    // client-side and render as e.g. "1.20000000000000002".
    sliders: [
      {
        prop: "vol_arcade:hockey_sens",
        label: "vol_arcade.hockey.pref_sens",
        min: 50,
        max: 200,
        step: 5,
        default: 100
      }
    ],
    cartVariant: 5,
    // cabinet_core cartridge state → cartridge_hockey model
    desc: "vol_arcade.hockey.desc",
    cabinetOffset: { x: 0, y: 0, z: 1 },
    // whole machine sits one block BACK (−z) of the core/console
    bakedFrontYaw: 180,
    // TUNE 0/90/180/270 in-game if the cabinet faces the wrong way
    // The entire footprint is shifted one block back (−z) of the core, so the core cell {0,0,0} becomes open
    // floor at the front edge and the table body sits behind it.
    cells: [
      { x: 0, y: 1, z: 1, block: SCREEN2, ghostBaked: 180 },
      // screen above the cabinet (one back of the core)
      // 5 IRON BLOCKS fill the ground footprint (absorbed on build → replaced by the barrier fill below).
      { x: -1, y: 0, z: 1, block: "minecraft:iron_block" },
      { x: 0, y: 0, z: 1, block: "minecraft:iron_block" },
      { x: 1, y: 0, z: 1, block: "minecraft:iron_block" },
      { x: -1, y: 0, z: 0, block: "minecraft:iron_block" },
      { x: 1, y: 0, z: 0, block: "minecraft:iron_block" }
    ],
    // 2x3 barrier footprint (3 along the table length = local x, 2 across = local z) — collision base + break anchors.
    fill: [
      { x: -1, y: 0, z: 1, block: "minecraft:barrier" },
      { x: 0, y: 0, z: 1, block: "minecraft:barrier" },
      { x: 1, y: 0, z: 1, block: "minecraft:barrier" },
      { x: -1, y: 0, z: 0, block: "minecraft:barrier" },
      { x: 0, y: 0, z: 0, block: "minecraft:barrier" },
      { x: 1, y: 0, z: 0, block: "minecraft:barrier" }
    ],
    onBuilt: onHockeyBuilt,
    // store facing + stand the two idle pucks on the table
    onDestroy: onHockeyDestroy
    // remove the pucks/disc + end any game
  });
  registerRecipe({
    cartridge: "vol_arcade:cartridge_balldrop",
    cabinet: "vol_arcade:ball_drop_main",
    name: "Ball Drop",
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
    name: "Claw Machine",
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
    name: "Memory",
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
  registerRecipe({
    cartridge: "vol_arcade:cartridge_pocket_arcade",
    cabinet: "vol_arcade:portal_main",
    name: "Pocket Arcade Portal",
    desc: "vol_arcade.portal.desc",
    //  shown in the portal's modify form (plain interact, no sneak)
    cartVariant: 9,
    //                 cabinet_core cartridge state -> cartridge_pocket_arcade model
    cabinetOffset: { x: 0, y: 0, z: 0 },
    bakedFrontYaw: 180,
    //             TUNE 0/90/180/270 in-game
    // The 3x3 frame minus the core cell at bottom-centre.
    cells: [
      { x: -1, y: 0, z: 0, block: SCREEN2, ghostBaked: 180 },
      { x: 1, y: 0, z: 0, block: SCREEN2, ghostBaked: 180 },
      { x: -1, y: 1, z: 0, block: SCREEN2, ghostBaked: 180 },
      { x: 0, y: 1, z: 0, block: SCREEN2, ghostBaked: 180 },
      { x: 1, y: 1, z: 0, block: SCREEN2, ghostBaked: 180 },
      { x: -1, y: 2, z: 0, block: SCREEN2, ghostBaked: 180 },
      { x: 0, y: 2, z: 0, block: SCREEN2, ghostBaked: 180 },
      { x: 1, y: 2, z: 0, block: SCREEN2, ghostBaked: 180 }
    ],
    // An ARCH, 7 barriers: 3 up each side plus a cap two above the core. The core cell and the one above it
    // stay AIR, leaving a 2-tall doorway the player walks straight through at ground level. These barriers
    // double as the break-to-destroy anchors, so the open doorway needs none of its own.
    //    # # #   y2  (cap)
    //    # . #   y1  (doorway)
    //    # . #   y0  (doorway, was the core)
    fill: [
      { x: -1, y: 0, z: 0, block: "minecraft:barrier" },
      { x: -1, y: 1, z: 0, block: "minecraft:barrier" },
      { x: -1, y: 2, z: 0, block: "minecraft:barrier" },
      { x: 0, y: 2, z: 0, block: "minecraft:barrier" },
      { x: 1, y: 0, z: 0, block: "minecraft:barrier" },
      { x: 1, y: 1, z: 0, block: "minecraft:barrier" },
      { x: 1, y: 2, z: 0, block: "minecraft:barrier" }
    ],
    onBuilt: onPortalBuilt,
    onDestroy: onPortalDestroy
  });
  initPortal();
  initBuildSystem();
});

//# sourceMappingURL=../debug/main.js.map
