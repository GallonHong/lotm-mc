import { world, system, Dimension, Entity, Player, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus } from "@minecraft/server";

const KEY = "vep_optimize";
const opt = new Set();

function load(p) {
  let v = false;
  try { v = !!p.getDynamicProperty(KEY); } catch { }
  if (v) opt.add(p.id); else opt.delete(p.id);
}

function save(p, on) {
  if (on) opt.add(p.id); else opt.delete(p.id);
  try { p.setDynamicProperty(KEY, on ? true : undefined); } catch { }
}

export function isOptimized(p) { return opt.has(p.id); }

function announce(p, on) {
  try { p.sendMessage(on ? "§a[VEP] Optimize mode ON §7- particles, bullet holes, blood, smoke and camera shake are hidden for you" : "§e[VEP] Optimize mode OFF §7- full effects restored"); } catch { }
}

const origParticle = Dimension.prototype.spawnParticle;
Dimension.prototype.spawnParticle = function (id, loc, vars) {
  if (opt.size === 0) return origParticle.call(this, id, loc, vars);
  let list = [];
  try { list = this.getPlayers({ location: loc, maxDistance: 64 }); } catch { return origParticle.call(this, id, loc, vars); }
  for (const p of list) {
    if (opt.has(p.id)) continue;
    try { p.spawnParticle(id, loc, vars); } catch { }
  }
};

const origRun = Entity.prototype.runCommand;
Entity.prototype.runCommand = function (cmd) {
  if (opt.size > 0 && this instanceof Player && opt.has(this.id) && typeof cmd === "string" && cmd.startsWith("camerashake")) return { successCount: 0 };
  return origRun.call(this, cmd);
};

world.afterEvents.playerSpawn.subscribe((e) => { load(e.player); });
world.afterEvents.playerLeave.subscribe((e) => { opt.delete(e.playerId); });
system.run(() => { for (const p of world.getAllPlayers()) load(p); });

function setMode(p, on) {
  system.run(() => { save(p, on); announce(p, on); });
}

system.beforeEvents.startup.subscribe((init) => {
  const reg = init.customCommandRegistry;
  try {
    reg.registerEnum("reim:optstate", ["on", "off"]);
    reg.registerCommand({
      name: "reim:optimize",
      description: "Turn VEP optimize mode on or off for yourself",
      permissionLevel: CommandPermissionLevel.Any,
      mandatoryParameters: [{ name: "reim:optstate", type: CustomCommandParamType.Enum }],
    }, (origin, state) => {
      const p = origin.sourceEntity;
      if (!p || p.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure, message: "Players only" };
      const on = String(state).toLowerCase() !== "off";
      setMode(p, on);
      return { status: CustomCommandStatus.Success };
    });
  } catch { }
});

system.afterEvents.scriptEventReceive.subscribe((ev) => {
  if (ev.id !== "reim:optimize") return;
  const p = ev.sourceEntity;
  if (!p || p.typeId !== "minecraft:player") return;
  setMode(p, ev.message.trim().toLowerCase() !== "off");
});
