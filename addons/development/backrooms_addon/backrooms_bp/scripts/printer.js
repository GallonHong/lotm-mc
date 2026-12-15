// Only plain stacks listed here can enter the machine. Never persist a player's ItemStack.
const recipes = new Map([
  ["minecraft:bread", [1, 2, 3, 3, 5]],
  ["ab_ve:bottle_water", [1, 2, 2, 5, 6]],
  ["ab_ve:bandage", [1, 2, 2, 5, 6]],
  ["test_gun:ammo_45acp", [10, 15, 20, 8, 10]],
  ["test_gun:ammo_rifle", [10, 15, 20, 8, 10]],
  ["test_gun:ammo_shotgun", [10, 15, 20, 8, 10]],
  ["survival_vehicle:scrap_metal", [5, 7, 10, 8, 10]],
  ["minecraft:diamond", [1, 1, 1, 15, 15]],
]);
const rare = ["ab_ve:energy_drink", "xp_backrooms:mysterious_jelly", "xp_backrooms:bottle_of_pain"];
const restricted = new Set(["test_gun:dbss", "test_gun:baizhan"]);
const ACTIVE = "xp_backrooms:item_printer.active";
const DIM = "apoc_backrooms:liminal";
const QUOTA = "apoc_br:shared_printer_quota";
const PERIOD = 30 * 60 * 1000;
const tryFx = (fn) => {
  try {
    fn();
  } catch {}
};

export function printResult(id, rng = Math.random) {
  const [cost, min, max] = recipes.get(id);
  const roll = Math.floor(rng() * 100);
  if (roll >= 80 && roll < 90) return { item: id, count: cost, type: "故障退料" };
  if (roll >= 97) return { item: "xp_backrooms:mysterious_jelly", count: 2, type: "未知物质" };
  if (roll >= 90) return { item: "xp_backrooms:bottle_of_pain", count: 1, type: "异常打印" };
  const extra = roll >= 70;
  const item = id === "minecraft:diamond" ? rare[Math.floor(rng() * rare.length)] : id;
  return {
    item,
    count: (min + Math.floor(rng() * (max - min + 1))) * (extra ? 2 : 1),
    type: extra ? "超量打印" : "重构完成",
  };
}
function key(block) {
  const { x, y, z } = block.location;
  return "apoc_br:printer_" + x + "_" + y + "_" + z;
}
function setActive(block, value) {
  block.setPermutation(block.permutation.withState(ACTIVE, value));
}
function point(block) {
  const { x, y, z } = block.location;
  return { x: x + 0.5, y: y + 1.15, z: z + 0.5 };
}
function read(world, k, now) {
  const data = JSON.parse(world.getDynamicProperty(k) || '{"uses":[]}');
  data.uses = data.uses.filter((t) => now - t < PERIOD);
  return data;
}
function effects(block, phase) {
  const dim = block.dimension,
    pos = point(block);
  tryFx(() => dim.playSound("xp_backrooms:item_printer." + phase, pos));
  tryFx(() => dim.spawnParticle("xp_backrooms:printer.sparks", pos));
  if (phase === "start") tryFx(() => dim.spawnParticle("xp_backrooms:printer.phasing", pos));
}
export function makePrinter(world, ItemStack, rules, clock = Date.now, rng = Math.random) {
  function start({ player: p, block: b, isFirstEvent }) {
    if (!p?.isValid || !b?.isValid || isFirstEvent === false || b.permutation.getState(ACTIVE)) return;
    const tell = (text) => p.sendMessage("§6[异常物质重构机] §f" + text);
    if (b.dimension.id !== DIM || p.dimension.id !== DIM) return tell("仅在后室内可用。");
    const gear = p.getComponent("minecraft:equippable");
    const stack = gear?.getEquipment("Mainhand");
    if (!stack) return tell("可投入面包、瓶装水、绷带、普通弹药、废金属或钻石。全服所有打印机每半小时共用3次。");
    const id = stack.typeId,
      recipe = recipes.get(id);
    if (!recipe) {
      if (restricted.has(id)) {
        tryFx(() => b.dimension.spawnParticle("minecraft:basic_smoke_particle", point(b)));
        tryFx(() => p.playSound("xp_backrooms:switches.off"));
        return tell("检测到无法解析的超自然力量。§c它拒绝被复制。");
      }
      return tell("该物品无法重构，原件已保留。");
    }
    if (!["survival", "adventure"].includes(String(p.getGameMode()).toLowerCase()))
      return tell("仅生存和冒险模式可使用。");
    if (
      stack.nameTag ||
      stack.getLore().length ||
      stack.getDynamicPropertyIds().length ||
      stack.keepOnDeath ||
      (stack.lockMode && String(stack.lockMode).toLowerCase() !== "none")
    )
      return tell("请使用没有附加标记的普通材料。");
    const [amount, , , sanity, seconds] = recipe;
    if (stack.amount < amount) return tell("需要同时投入 " + amount + " 个。");
    if (!rules.canPrint(p)) return tell("需要在迷宫中保持至少20点理智。");
    const k = key(b),
      now = clock(),
      data = read(world, k, now);
    if (data.job) {
      setActive(b, true);
      return tell("正在处理上一次订单。");
    }
    const quota = read(world, QUOTA, now);
    if (quota.uses.length >= 3)
      return tell("全服打印次数已用完，" + Math.ceil((quota.uses[0] + PERIOD - now) / 1000) + "秒后恢复一次。");
    const job = { ...printResult(id, rng), until: now + seconds * 1000, owner: p.id };
    // Reject invalid definitions before taking either resource.
    new ItemStack(job.item, 1);
    const remainder = stack.amount > amount ? stack.clone() : undefined;
    if (remainder) remainder.amount -= amount;
    const snapshot = world.getDynamicProperty(k);
    const previous = world.getDynamicProperty(QUOTA);
    setActive(b, true);
    try {
      world.setDynamicProperty(QUOTA, JSON.stringify({ uses: [...quota.uses, now] }));
      world.setDynamicProperty(k, JSON.stringify({ uses: [], job }));
      if (!gear.setEquipment("Mainhand", remainder)) throw Error("扣料失败");
    } catch (err) {
      try {
        world.setDynamicProperty(QUOTA, previous);
        world.setDynamicProperty(k, snapshot);
      } finally {
        setActive(b, false);
      }
      return tell("设备未能启动，请稍后再试。");
    }
    rules.print(p, sanity, job.type === "异常打印");
    effects(b, "start");
    tryFx(() => p.playSound("xp_backrooms:item_printer.phasing", { location: point(b), volume: 0.4 }));
    tell(
      "理智 -" + sanity + "，噪音 +40。" + seconds + "秒后在设备上方取物，全服剩余 " + (2 - quota.uses.length) + " 次。",
    );
  }
  // The existing block component only ticks once a second while active.
  // Loading the chunk after a restart resumes the same pre-rolled job.
  function tick({ block: b }) {
    if (!b?.isValid || !b.permutation.getState(ACTIVE)) return;
    if (b.dimension.id !== DIM) {
      setActive(b, false);
      return;
    }
    const k = key(b),
      now = clock(),
      data = read(world, k, now),
      job = data.job;
    if (!job) {
      setActive(b, false);
      return;
    }
    if (now < job.until) return;
    const stack = new ItemStack(job.item, 1);
    const count = Math.min(stack.maxAmount, job.count);
    stack.amount = count;
    const remaining = job.count - count;
    // Commit before emitting. A failed spawn may retry, a completed one cannot replay.
    if (remaining) data.job = { ...job, count: remaining };
    else delete data.job;
    world.setDynamicProperty(k, remaining ? JSON.stringify(data) : undefined);
    try {
      b.dimension.spawnItem(stack, point(b));
    } catch {
      world.setDynamicProperty(k, JSON.stringify({ ...data, job }));
      return;
    }
    if (remaining) return;
    setActive(b, false);
    effects(b, "end");
    tryFx(() => world.getEntity(job.owner)?.sendMessage("§6[异常物质重构机] §f" + job.type + "，请在设备上方取物。"));
  }
  return { start, tick };
}
