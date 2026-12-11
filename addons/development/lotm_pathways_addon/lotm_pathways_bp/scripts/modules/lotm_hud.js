import { world, system } from "@minecraft/server";
import { Utils } from "../utils.js";

/**
 * 移动端/PC 通用技能条（HUD 按钮，仿手游）。
 *
 * 架构来自黑袍纠察队/Deesse 的实现思路：按钮放在 HUD 屏
 * （ui/hud_screen.json，非模态，任何平台都不锁操作），按下时发送引擎
 * 动作 button.slot_8 / button.slot_9（选中快捷栏第 8/9 格）。
 * 本模块每 tick 轮询 player.selectedSlot：
 *   - 检测到切到第 8/9 格且该格为空 → 施放主/副技能，并立刻把选中槽
 *     弹回原槽位（手持物不变，仅高亮闪一下）；
 *   - 若第 8/9 格放了物品 → 按普通槽位选择处理，不施放。
 * 因此快捷栏第 8/9 格留空即为技能键；想当普通格子用，放个东西即可。
 *
 * 没有任何隐形表单参与，PC/iPad/手机表现一致。
 */

// 由 main.js 注入，避免与 LotmManager 循环依赖：
//   castSkill(player, slot)  施放技能，slot: 1=主 2=副
let bridge = null;
const lastSlot = new Map(); // playerId -> 上一次选中的槽位索引（0-8）

export const LotmHud = {
  /** 由 main.js 注入操作桥。 */
  setBridge(fn) { bridge = fn; },

  /**
   * 读取当前选中槽位（0-8）。
   * @minecraft/server 1.19.0 的属性名是 selectedSlotIndex（旧版本为 selectedSlot），做兼容回退。
   */
  getSelectedSlot(player) {
    try {
      if (typeof player.selectedSlotIndex === "number") return player.selectedSlotIndex;
    } catch { /* ignore */ }
    try {
      if (typeof player.selectedSlot === "number") return player.selectedSlot;
    } catch { /* ignore */ }
    return -1;
  },

  /** 恢复选中槽位（施法后弹回，手持物不变）。 */
  restoreSelectedSlot(player, index) {
    try {
      if (typeof player.selectedSlotIndex === "number") player.selectedSlotIndex = index;
      else if (typeof player.selectedSlot === "number") player.selectedSlot = index;
    } catch { /* ignore */ }
  },

  /** 初始化轮询（main.js 初始化时调用一次）。 */
  init() {
    system.runInterval(() => {
      for (const player of world.getAllPlayers()) {
        try {
          if (!Utils.isValid(player)) continue;
          const cur = this.getSelectedSlot(player);
          if (cur < 0) continue;
          const last = lastSlot.get(player.id);
          if (last === undefined || cur === last) {
            lastSlot.set(player.id, cur);
            continue;
          }
          lastSlot.set(player.id, cur);
          // 快捷栏第 8/9 格（索引 7/8）：留空即为技能键
          if ((cur === 7 || cur === 8) && this.isSlotEmpty(player, cur)) {
            const restore = last;
            const slot = cur === 7 ? 1 : 2;
            try {
              bridge?.castSkill?.(player, slot);
            } catch (err) {
              console.error(`[LOTM HUD] 技能施放失败: ${err?.stack || err}`);
            }
            this.restoreSelectedSlot(player, restore);
          }
        } catch { /* ignore */ }
      }
    }, 1);
  },

  isSlotEmpty(player, index) {
    try {
      const inv = player.getComponent("minecraft:inventory");
      const slot = inv?.container?.getSlot(index);
      return !slot || !slot.hasItem();
    } catch { return true; }
  },

  onLeave(playerId) {
    lastSlot.delete(playerId);
  },
};
