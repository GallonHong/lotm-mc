import {
  ActionFormData
} from "@minecraft/server-ui";
import {
  getDynamicPropertyKey,
  setAksesoris,
  isAllowed
} from "./buahBuahApaYangBisaDigorengJawabanNyaJillKawir.js";
import {
  world,
  system
} from "@minecraft/server";
const GRIP_ITEM_MAP = {
  0: null,
  1: "krep:afg",
  2: "krep:kacgrip",
  3: "krep:gripod",
};
const SCOPE_ITEM_MAP = {
  0: null,
  1: "krep:eotech",
  2: "krep:compm4",
  3: "krep:sight1p87",
  7: "krep:acog",
  13: "krep:m157",
};
const LASER_ITEM_MAP = {
  0: null,
  1: "krep:anpeq",
};
const MUZZLE_ITEM_MAP = {
  0: null,
  1: "krep:stdsup",
  2: "krep:ngswsup",
  3: "krep:heavysup",
};

function getCurrentAttachment(player, itemId, attachmentType) {
  const key = getDynamicPropertyKey(itemId);
  if (!key) return 0;
  const [grip = 0, laser = 0, muzzle = 0, scope = 0] = (player.getDynamicProperty(key)?.split(",") || []).map(Number);
  switch (attachmentType) {
    case "grip":
      return grip;
    case "laser":
      return laser;
    case "muzzle":
      return muzzle;
    case "scope":
      return scope;
    default:
      return 0;
  }
}

function findItemInInventory(player, typeId) {
  const inventory = player.getComponent("minecraft:inventory");
  if (!inventory) return null;
  const container = inventory.container;
  for (let slot = 0; slot < container.size; slot++) {
    const item = container.getItem(slot);
    if (item && item.typeId === typeId) {
      return {
        container,
        slot,
        item
      };
    }
  }
  return null;
}

function consumeItemFromInventory(player, typeId) {
  const found = findItemInInventory(player, typeId);
  if (!found) return false;
  const {
    container,
    slot,
    item
  } = found;
  if (item.amount > 1) {
    item.amount -= 1;
    container.setItem(slot, item);
  } else {
    container.setItem(slot, undefined);
  }
  return true;
}

function giveItemToPlayer(player, typeId) {
  if (!typeId) return;
  player.runCommand(`give @s ${typeId} 1`);
}

function processAttachmentChange(player, itemId, attachmentType, newValue, itemMap) {
  const currentValue = getCurrentAttachment(player, itemId, attachmentType);
  if (newValue === currentValue) return true;
  const newItemId = itemMap[newValue] ?? null;
  const oldItemId = itemMap[currentValue] ?? null;
  if (newValue !== 0 && newItemId) {
    const found = findItemInInventory(player, newItemId);
    if (!found) {
      player.sendMessage(`§c你需要在背包里有§e${newItemId}§c才能装备这个配件！`);
      return false;
    }
    consumeItemFromInventory(player, newItemId);
  }
  if (oldItemId) {
    giveItemToPlayer(player, oldItemId);
  }
  setAksesoris(player, itemId, {
    [attachmentType]: newValue
  });
  return true;
}
const playersInPreview = new Set();

function enterPreview(player) {
  player.addTag("preview_active");
  player.runCommand("event entity @s krep:view");
  playersInPreview.add(player.id);
}

function exitPreview(player) {
  player.removeTag("preview_active");
  playersInPreview.delete(player.id);
  player.runCommand("event entity @s krep:noview");
}

function attachmentnew(player) {
  let form = new ActionFormData();
  form.title("Attachment");
  form.body("Not sure this mechanic still relevant, but ya, i dont have any time to made this mechanic more advance");
  form.button('HK416', 'textures/items/hk416');
  form.show(player).then(r => {
    if (r.canceled) return;
    switch (r.selection) {
      case 0:
        hk416att(player);
        break;
      default:
        break;
    }
  });
}

function m8att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m8" && itemId !== "krep:m8_emp")) {
    player.sendMessage("你必须手持m8 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your M8 Carbine.");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        m8attgrip(player);
        break;
      case 1:
        m8attlaser(player);
        break;
      case 2:
        m8attmuzzle(player);
        break;
      case 3:
        m8attscope(player);
        break;
    }
  });
}

function m8attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m8" && itemId !== "krep:m8_emp")) {
    player.sendMessage("你必须手持m8 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: M8 Carbine.\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      m8att(player);
    } else {
      m8attgrip(player);
    }
  });
}

function m8attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m8" && itemId !== "krep:m8_emp")) {
    player.sendMessage("你必须手持m8 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: M8 Carbine.\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      m8att(player);
    } else {
      m8attlaser(player);
    }
  });
}

function m8attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m8" && itemId !== "krep:m8_emp")) {
    player.sendMessage("你必须手持m8 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: M8 Carbine.\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      m8attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      m8att(player);
    } else {
      m8attscope(player);
    }
  });
}

function m8attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m8" && itemId !== "krep:m8_emp")) {
    player.sendMessage("你必须手持m8 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: M8 Carbine.\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      m8att(player);
    } else {
      m8attmuzzle(player);
    }
  });
}

function qbz191att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbz191" && itemId !== "krep:qbz191_emp")) {
    player.sendMessage("你必须手持qbz191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your QBZ-191");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        qbz191attgrip(player);
        break;
      case 1:
        qbz191attlaser(player);
        break;
      case 2:
        qbz191attmuzzle(player);
        break;
      case 3:
        qbz191attscope(player);
        break;
    }
  });
}

function qbz191attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbz191" && itemId !== "krep:qbz191_emp")) {
    player.sendMessage("你必须手持qbz191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: QBZ-191\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      qbz191att(player);
    } else {
      qbz191attgrip(player);
    }
  });
}

function qbz191attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbz191" && itemId !== "krep:qbz191_emp")) {
    player.sendMessage("你必须手持qbz191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: QBZ-191\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      qbz191att(player);
    } else {
      qbz191attlaser(player);
    }
  });
}

function qbz191attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbz191" && itemId !== "krep:qbz191_emp")) {
    player.sendMessage("你必须手持qbz191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: QBZ-191\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      qbz191attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      qbz191att(player);
    } else {
      qbz191attscope(player);
    }
  });
}

function qbz191attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbz191" && itemId !== "krep:qbz191_emp")) {
    player.sendMessage("你必须手持qbz191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: QBZ-191\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      qbz191att(player);
    } else {
      qbz191attmuzzle(player);
    }
  });
}

function ak12att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:ak12" && itemId !== "krep:ak12_emp")) {
    player.sendMessage("你必须手持ak12 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your AK-12.");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        ak12attgrip(player);
        break;
      case 1:
        ak12attlaser(player);
        break;
      case 2:
        ak12attmuzzle(player);
        break;
      case 3:
        ak12attscope(player);
        break;
    }
  });
}

function ak12attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:ak12" && itemId !== "krep:ak12_emp")) {
    player.sendMessage("你必须手持ak12 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: AK-12.\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      ak12att(player);
    } else {
      ak12attgrip(player);
    }
  });
}

function ak12attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:ak12" && itemId !== "krep:ak12_emp")) {
    player.sendMessage("你必须手持ak12 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: AK-12.\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      ak12att(player);
    } else {
      ak12attlaser(player);
    }
  });
}

function ak12attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:ak12" && itemId !== "krep:ak12_emp")) {
    player.sendMessage("你必须手持ak12 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: AK-12.\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      ak12attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      ak12att(player);
    } else {
      ak12attscope(player);
    }
  });
}

function ak12attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:ak12" && itemId !== "krep:ak12_emp")) {
    player.sendMessage("你必须手持ak12 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: AK-12.\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      ak12att(player);
    } else {
      ak12attmuzzle(player);
    }
  });
}

function hk416att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:hk416" && itemId !== "krep:hk416_emp")) {
    player.sendMessage("你必须手持hk416 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your HK416.");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        hk416attgrip(player);
        break;
      case 1:
        hk416attlaser(player);
        break;
      case 2:
        hk416attmuzzle(player);
        break;
      case 3:
        hk416attscope(player);
        break;
    }
  });
}

function hk416attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:hk416" && itemId !== "krep:hk416_emp")) {
    player.sendMessage("你必须手持hk416 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: HK416.\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      hk416att(player);
    } else {
      hk416attgrip(player);
    }
  });
}

function hk416attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:hk416" && itemId !== "krep:hk416_emp")) {
    player.sendMessage("你必须手持hk416 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: HK416.\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      hk416att(player);
    } else {
      hk416attlaser(player);
    }
  });
}

function hk416attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:hk416" && itemId !== "krep:hk416_emp")) {
    player.sendMessage("你必须手持hk416 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: HK416.\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      hk416attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      hk416att(player);
    } else {
      hk416attscope(player);
    }
  });
}

function hk416attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:hk416" && itemId !== "krep:hk416_emp")) {
    player.sendMessage("你必须手持hk416 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: HK416.\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      hk416att(player);
    } else {
      hk416attmuzzle(player);
    }
  });
}

function m16a4att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m16a4" && itemId !== "krep:m16a4_emp")) {
    player.sendMessage("你必须手持M16A4 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your M16A4.");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        m16a4attgrip(player);
        break;
      case 1:
        m16a4attlaser(player);
        break;
      case 2:
        m16a4attmuzzle(player);
        break;
      case 3:
        m16a4attscope(player);
        break;
    }
  });
}

function m16a4attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m16a4" && itemId !== "krep:m16a4_emp")) {
    player.sendMessage("你必须手持M16A4 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: M16A4.\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      m16a4att(player);
    } else {
      m16a4attgrip(player);
    }
  });
}

function m16a4attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m16a4" && itemId !== "krep:m16a4_emp")) {
    player.sendMessage("你必须手持M16A4 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: M16A4.\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      m16a4att(player);
    } else {
      m16a4attlaser(player);
    }
  });
}

function m16a4attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m16a4" && itemId !== "krep:m16a4_emp")) {
    player.sendMessage("你必须手持M16A4 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: M16A4.\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      m16a4attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      m16a4att(player);
    } else {
      m16a4attscope(player);
    }
  });
}

function m16a4attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m16a4" && itemId !== "krep:m16a4_emp")) {
    player.sendMessage("你必须手持M16A4 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: M16A4.\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      m16a4att(player);
    } else {
      m16a4attmuzzle(player);
    }
  });
}

function qbu191att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbu191" && itemId !== "krep:qbu191_emp")) {
    player.sendMessage("你必须手持qbu191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your QBU-191");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        qbu191attgrip(player);
        break;
      case 1:
        qbu191attlaser(player);
        break;
      case 2:
        qbu191attmuzzle(player);
        break;
      case 3:
        qbu191attscope(player);
        break;
    }
  });
}

function qbu191attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbu191" && itemId !== "krep:qbu191_emp")) {
    player.sendMessage("你必须手持qbu191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: QBU-191\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      qbu191att(player);
    } else {
      qbu191attgrip(player);
    }
  });
}

function qbu191attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbu191" && itemId !== "krep:qbu191_emp")) {
    player.sendMessage("你必须手持qbu191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: QBU-191\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      qbu191att(player);
    } else {
      qbu191attlaser(player);
    }
  });
}

function qbu191attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbu191" && itemId !== "krep:qbu191_emp")) {
    player.sendMessage("你必须手持qbu191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: QBU-191\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      qbu191attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      qbu191att(player);
    } else {
      qbu191attscope(player);
    }
  });
}

function qbu191attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:qbu191" && itemId !== "krep:qbu191_emp")) {
    player.sendMessage("你必须手持qbu191 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: QBU-191\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      qbu191att(player);
    } else {
      qbu191attmuzzle(player);
    }
  });
}

function type95att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:type95" && itemId !== "krep:type95_emp")) {
    player.sendMessage("你必须手持type95 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your QBZ-95-1");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        type95attgrip(player);
        break;
      case 1:
        type95attlaser(player);
        break;
      case 2:
        type95attmuzzle(player);
        break;
      case 3:
        type95attscope(player);
        break;
    }
  });
}

function type95attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:type95" && itemId !== "krep:type95_emp")) {
    player.sendMessage("你必须手持type95 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: QBZ-95-1\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      type95att(player);
    } else {
      type95attgrip(player);
    }
  });
}

function type95attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:type95" && itemId !== "krep:type95_emp")) {
    player.sendMessage("你必须手持type95 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: QBZ-95-1\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      type95att(player);
    } else {
      type95attlaser(player);
    }
  });
}

function type95attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:type95" && itemId !== "krep:type95_emp")) {
    player.sendMessage("你必须手持type95 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: QBZ-95-1\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      type95attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      type95att(player);
    } else {
      type95attscope(player);
    }
  });
}

function type95attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:type95" && itemId !== "krep:type95_emp")) {
    player.sendMessage("你必须手持type95 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: QBZ-95-1\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      type95att(player);
    } else {
      type95attmuzzle(player);
    }
  });
}

function m7att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m7" && itemId !== "krep:m7_emp")) {
    player.sendMessage("你必须手持m7 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your M7");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        m7attgrip(player);
        break;
      case 1:
        m7attlaser(player);
        break;
      case 2:
        m7attmuzzle(player);
        break;
      case 3:
        m7attscope(player);
        break;
    }
  });
}

function m7attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m7" && itemId !== "krep:m7_emp")) {
    player.sendMessage("你必须手持m7 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: M7\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      m7att(player);
    } else {
      m7attgrip(player);
    }
  });
}

function m7attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m7" && itemId !== "krep:m7_emp")) {
    player.sendMessage("你必须手持m7 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: M7\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      m7att(player);
    } else {
      m7attlaser(player);
    }
  });
}

function m7attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m7" && itemId !== "krep:m7_emp")) {
    player.sendMessage("你必须手持m7 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: M7\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      m7attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      m7att(player);
    } else {
      m7attscope(player);
    }
  });
}

function m7attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:m7" && itemId !== "krep:m7_emp")) {
    player.sendMessage("你必须手持m7 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: M7\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      m7att(player);
    } else {
      m7attmuzzle(player);
    }
  });
}

function t112att(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:t112" && itemId !== "krep:t112_emp")) {
    player.sendMessage("你必须手持t112 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your T112");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        t112attgrip(player);
        break;
      case 1:
        t112attlaser(player);
        break;
      case 2:
        t112attmuzzle(player);
        break;
      case 3:
        t112attscope(player);
        break;
    }
  });
}

function t112attgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:t112" && itemId !== "krep:t112_emp")) {
    player.sendMessage("你必须手持t112 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: T112\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      t112att(player);
    } else {
      t112attgrip(player);
    }
  });
}

function t112attlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:t112" && itemId !== "krep:t112_emp")) {
    player.sendMessage("你必须手持t112 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: T112\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      t112att(player);
    } else {
      t112attlaser(player);
    }
  });
}

function t112attscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:t112" && itemId !== "krep:t112_emp")) {
    player.sendMessage("你必须手持t112 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: T112\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      t112attscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      t112att(player);
    } else {
      t112attscope(player);
    }
  });
}

function t112attmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:t112" && itemId !== "krep:t112_emp")) {
    player.sendMessage("你必须手持t112 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: T112\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      t112att(player);
    } else {
      t112attmuzzle(player);
    }
  });
}

function arkaatt(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:arka" && itemId !== "krep:arka_emp")) {
    player.sendMessage("你必须手持arka 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("Select an attachment type to customize your FN-ARKA");
  form.button("Grip", "textures/ui/grip1");
  form.button("Laser", "textures/ui/laser1");
  form.button("Muzzle", "textures/ui/muzzle1");
  form.button("Sight", "textures/ui/scope1");
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    switch (response.selection) {
      case 0:
        arkaattgrip(player);
        break;
      case 1:
        arkaattlaser(player);
        break;
      case 2:
        arkaattmuzzle(player);
        break;
      case 3:
        arkaattscope(player);
        break;
    }
  });
}

function arkaattgrip(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:arka" && itemId !== "krep:arka_emp")) {
    player.sendMessage("你必须手持arka 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentGrip = getCurrentAttachment(player, itemId, "grip");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择握把: FN-ARKA\n§7(需要背包中有该握把)");
  const gripEntries = [{
    name: "无握把",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AFG-2",
    value: 1,
    tex: "textures/ui/grip1"
  }, {
    name: "KAC垂直握把",
    value: 2,
    tex: "textures/ui/grip2"
  }, {
    name: "两脚架握把",
    value: 3,
    tex: "textures/ui/grip3"
  }, ];
  gripEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentGrip === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = gripEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "grip", selected.value, GRIP_ITEM_MAP);
    if (success) {
      arkaatt(player);
    } else {
      arkaattgrip(player);
    }
  });
}

function arkaattlaser(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:arka" && itemId !== "krep:arka_emp")) {
    player.sendMessage("你必须手持arka 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentLaser = getCurrentAttachment(player, itemId, "laser");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择激光指示器: FN-ARKA\n§7(需要背包中有该激光指示器)");
  const laserEntries = [{
    name: "无激光",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "AN/PEQ-15激光指示器",
    value: 1,
    tex: "textures/ui/laser1"
  }, ];
  laserEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentLaser === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = laserEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "laser", selected.value, LASER_ITEM_MAP);
    if (success) {
      arkaatt(player);
    } else {
      arkaattlaser(player);
    }
  });
}

function arkaattscope(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:arka" && itemId !== "krep:arka_emp")) {
    player.sendMessage("你必须手持arka 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentScope = getCurrentAttachment(player, itemId, "scope");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择瞄具: FN-ARKA\n§7(需要背包中有该瞄具)");
  const scopeEntries = [{
    name: "无瞄具",
    value: 0,
    tex: "textures/ui/nothing",
    hasItem: true
  }, {
    name: "EOtech全息",
    value: 1,
    tex: "textures/ui/scope1",
    hasItem: true
  }, {
    name: "COMP M4红点瞄准镜",
    value: 2,
    tex: "textures/ui/scope2",
    hasItem: true
  }, {
    name: "1P87反射式瞄准镜",
    value: 3,
    tex: "textures/ui/scope3",
    hasItem: true
  }, {
    name: "M157激光指示器",
    value: 13,
    tex: "textures/ui/scope6",
    hasItem: true
  }, {
    name: "ACOG光学瞄准镜",
    value: 7,
    tex: "textures/ui/scope10",
    hasItem: true
  }, ];
  scopeEntries.forEach(({
    name,
    value,
    hasItem
  }) => {
    const equippedTag = currentScope === value ? " §a(已装备)" : "";
    const itemTag = !hasItem && value !== 0 ? " §8[WIP]" : "";
    const entryIndex = scopeEntries.findIndex(e => e.value === value);
    const tex = scopeEntries[entryIndex].tex;
    form.button(`${name}${equippedTag}${itemTag}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = scopeEntries[response.selection];
    if (!selected) return;
    if (!selected.hasItem && selected.value !== 0) {
      player.sendMessage("§c该瞄具尚未开放(敬请期待)");
      arkaattscope(player);
      return;
    }
    const success = processAttachmentChange(player, itemId, "scope", selected.value, SCOPE_ITEM_MAP);
    if (success) {
      arkaatt(player);
    } else {
      arkaattscope(player);
    }
  });
}

function arkaattmuzzle(player) {
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId || !isAllowed(itemId) || (itemId !== "krep:arka" && itemId !== "krep:arka_emp")) {
    player.sendMessage("你必须手持arka 才能使用此界面！");
    return;
  }
  enterPreview(player);
  const currentMuzzle = getCurrentAttachment(player, itemId, "muzzle");
  const form = new ActionFormData();
  form.title("kanjut");
  form.body("选择枪口配件: FN-ARKA\n§7(需要背包中有该枪口)");
  const muzzleEntries = [{
    name: "无枪口",
    value: 0,
    tex: "textures/ui/nothing"
  }, {
    name: "标准抑制器",
    value: 1,
    tex: "textures/ui/muzzle1"
  }, {
    name: "重型抑制器",
    value: 2,
    tex: "textures/ui/muzzle2"
  }, {
    name: "重型抑制器",
    value: 3,
    tex: "textures/ui/muzzle3"
  }, ];
  muzzleEntries.forEach(({
    name,
    value,
    tex
  }) => {
    form.button(`${name}${currentMuzzle === value ? " §a(已装备)" : ""}`, tex);
  });
  form.show(player).then((response) => {
    exitPreview(player);
    if (response.canceled) return;
    const selected = muzzleEntries[response.selection];
    if (!selected) return;
    const success = processAttachmentChange(player, itemId, "muzzle", selected.value, MUZZLE_ITEM_MAP);
    if (success) {
      arkaatt(player);
    } else {
      arkaattmuzzle(player);
    }
  });
}
system.runInterval(() => {
  for (let player of world.getPlayers()) {
    if (player.hasTag("preview_active") && !playersInPreview.has(player.id)) {
      player.removeTag("preview_active");
      player.runCommand("event entity @s krep:noview");
    }
  }
}, 20);
system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id !== "eac:attachment") return;
  const player = event.sourceEntity;
  if (!player || player.typeId !== "minecraft:player") return;
  const equipped = player.getComponent("minecraft:equippable");
  const item = equipped?.getEquipment("Mainhand");
  const itemId = item?.typeId;
  if (!itemId) {
    player.sendMessage("§c你必须手持一把武器！");
    return;
  }
  switch (itemId) {
    case "krep:hk416":
    case "krep:hk416_emp":
      hk416att(player);
      break;
    case "krep:m16a4":
    case "krep:m16a4_emp":
      m16a4att(player);
      break;
    case "krep:ak12":
    case "krep:ak12_emp":
      ak12att(player);
      break;
    case "krep:m8":
    case "krep:m8_emp":
      m8att(player);
      break;
    case "krep:qbz191":
    case "krep:qbz191_emp":
      qbz191att(player);
      break;
    case "krep:qbu191":
    case "krep:qbu191_emp":
      qbu191att(player);
      break;
    case "krep:type95":
    case "krep:type95_emp":
      type95att(player);
      break;
    case "krep:m7":
    case "krep:m7_emp":
      m7att(player);
      break;
    case "krep:t112":
    case "krep:t112_emp":
      t112att(player);
      break;
    case "krep:arka":
    case "krep:arka_emp":
      arkaatt(player);
      break;
    default:
      player.sendMessage(`§c未找到适用于${itemId}的配件改装界面`);
      break;
  }
});