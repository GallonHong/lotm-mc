import { world, system, ItemComponentTypes } from "@minecraft/server";

/*
========================================
    COMBINED ADDON SYSTEM
    Stable base for Minecraft Bedrock
    API: @minecraft/server 1.15.0
    MC Version: 1.21.50+
========================================
*/

/* =====================================
                FLAGS
===================================== */

const FLAGS = [
    "flag:xz1",
    "flag:xz2",
    "flag:xz3",
    "flag:usa",
    "flag:uk",
    "flag:ru",
    "flag:hammer",
    "flag:csr",
    "flag:confederates",
    "flag:be",
    "flag:pmc",
    "flag:iraq",
    "flag:vdv",
    "flag:vdv_snr",
    "flag:snr",
    "flag:miro",
    "flag:xz4",
    "flag:xz5",
    "flag:igam"
];

const DRONE_CONTROLLER = "addon:drone_controller";

const holdingFlag = new Map();
const holdingDrone = new Map();

/* =====================================
            VEHICLE LOADOUTS
===================================== */

const VEHICLE_LOADOUTS = {

    "addon:su25": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fsu 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:su_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su_fabm_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su_r60_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su_gh_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su_ltcs_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],

    "addon:su34": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fsu34 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:su34_fabm3000_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su_fabm_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su34_r60m_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su_gh_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su34_x38mt_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su_ltcs_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],

    "addon:a10": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fa10 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:a10_mk82_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:a10_aim_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:a10_gau_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ah1z_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:a10_ltc10_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],

    "addon:f16": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:ff16 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:f16_ukb_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:f16_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:f16_napalm_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:f16_agm_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:a10_ltc10_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],

    "addon:pmc_mi8amt_alsa": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fka 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:ka_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:su_gh_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ka_ltc_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],

    "addon:ka52_turret": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fka 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:ka52_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ka52_vihr_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ka52_2a42_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ka52_ltc2_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "/execute as @p[c=1,r=3] at @s positioned ~ ~ ~ run title @s title hud.ka52s"
    ],

    "addon:ah_turret": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fah 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:ah1z_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ah1z_vihr_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ah1z_gau_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:a10_ltc10_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],
    "addon:ah6_turret": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fka 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:ah6_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:a10_ltc10_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],


    "addon:mi28": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fka 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:mi28_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:mi28_shu_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:mi28_ukb_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ka_ltc_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],

    "addon:pmc_mi24_alsa": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fka 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}",
        "give @p[c=1,r=3] addon:ka_kord_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ka_shu_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ka_ukb_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}",
        "give @p[c=1,r=3] addon:ka_ltc_fire 1 1 {\"minecraft:item_lock\":{\"mode\":\"lock_in_inventory\"}}"
    ],

    "addon:mi8_turret": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fka 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}"
    ],

    "addon:uh60_turret": [
        "replaceitem entity @p[c=1,r=3] slot.weapon.offhand 0 addon:fka 1 1 {\"minecraft:item_lock\":{ \"mode\": \"lock_in_slot\" }}"
    ]
};

const seatedPlayers = new Map();

world.afterEvents.itemUse.subscribe((event) => {
    const player = event.source;
    const item = event.itemStack;

    if (!player || !item) return;

    // AGM
    if (item.typeId === "addon:f16_agm_fire") {
        player.runCommand("function svet");
        player.runCommand("camerashake add @s 0.11 0.1 rotational");
        player.runCommand("summon addon:vihr_bullet ~ ~-1 ~");
        player.runCommand("playanimation @e[r=10] animation.ka52_fire_vihr");
        player.runCommand("playsound addon.bm @a ^^^0.10 200 1");
        player.runCommand("function a10_aim");
    }

    // Napalm
    if (item.typeId === "addon:f16_napalm_fire") {
        player.runCommand("function svet");
        player.runCommand("camerashake add @s 0.11 0.1 rotational");
        player.runCommand("summon addon:napalm ~ ~-9.8 ~");
        player.runCommand("playanimation @e[r=10] animation.ka52_fire_vihr");
        player.runCommand("playsound addon.min_fire @a ^^^0.10 200 1");
        player.runCommand("function a10_mk82");
    }
});


/* =====================================
            AMMO REPAIR SYSTEM
===================================== */

const AMMO_REPAIR_CONFIG = {
    "addon:rpk74_mag_empty": {
        mag: "addon:ammo5.45x39",
        fix: 1,
        restoredItem: "addon:rpk74_mag",
        fullDamage: 44
    },
    "addon:vityaz_mag_empty": {
        mag: "addon:ammo9x19",
        fix: 1,
        restoredItem: "addon:vityaz_mag",
        fullDamage: 29
    },
    "addon:fnmag_mag_empty": {
        mag: "addon:ammo7.62x51",
        fix: 1,
        restoredItem: "addon:fnmag_mag",
        fullDamage: 49
    }
};

function hasItem(player, itemType) {
    const inventory = player.getComponent("inventory")?.container;
    if (!inventory) return false;

    for (let i = 0; i < inventory.size; i++) {
        const item = inventory.getItem(i);
        if (item && item.typeId === itemType) {
            return true;
        }
    }
    return false;
}

world.beforeEvents.itemUse.subscribe((event) => {
    const player = event.source;
    const itemStack = event.itemStack;

    if (!player || !itemStack) return;

    const item = AMMO_REPAIR_CONFIG[itemStack.typeId];
    if (!item) return;

    const hasAmmo = hasItem(player, item.mag);
    if (!hasAmmo) return;

    const durability = itemStack.getComponent(ItemComponentTypes.Durability);
    if (!durability) return;

    const currentDurability = durability.damage;
    const repairedDamage = currentDurability - item.fix;

    system.run(() => {
        try {
            player.runCommand(`clear @s ${item.mag} 0 1`);

            if (currentDurability !== 0 && currentDurability !== 1) {
                player.runCommand(
                    `replaceitem entity @s slot.weapon.mainhand 0 ${itemStack.typeId} 1 ${repairedDamage}`
                );
            } else if (currentDurability === 0) {
                player.runCommand(
                    `replaceitem entity @s slot.weapon.mainhand 0 ${itemStack.typeId} 1 ${item.fullDamage}`
                );
            } else if (currentDurability === 1) {
                player.runCommand(
                    `replaceitem entity @s slot.weapon.mainhand 0 ${item.restoredItem} 1`
                );
            }

            player.runCommand(`playsound addon.patron @a ^^^0.10 1 1`);
        } catch (e) {}
    });
});

/* =====================================
          ITEM ANIMATION SYSTEM
===================================== */

system.runInterval(() => {

    for (const player of world.getPlayers()) {

        try {

            const equip = player.getComponent("minecraft:equippable");
            if (!equip) continue;

            const item = equip.getEquipment("Mainhand");

            /* ---------- FLAG ---------- */

            const isFlag = item && FLAGS.includes(item.typeId);
            const wasFlag = holdingFlag.get(player.id) || false;

            if (isFlag !== wasFlag) {

                player.playAnimation(
                    isFlag
                        ? "animation.player.flag"
                        : "animation.player.none",
                    { blendOutTime: 0.2 }
                );

                holdingFlag.set(player.id, isFlag);
            }

            /* ---------- DRONE ---------- */

            const isDrone =
                item &&
                item.typeId === DRONE_CONTROLLER;

            const wasDrone =
                holdingDrone.get(player.id) || false;

            if (isDrone !== wasDrone) {

                player.playAnimation(
                    isDrone
                        ? "animation.kubo_ss.drone_controller.player"
                        : "animation.player.none",
                    { blendOutTime: 0.2 }
                );

                holdingDrone.set(player.id, isDrone);
            }

        } catch (e) {}

    }

}, 2);

/* =====================================
          VEHICLE LOADOUT SYSTEM
===================================== */

system.runInterval(() => {

    for (const player of world.getPlayers()) {

        try {

            const riding =
                player.getComponent("minecraft:riding");

            if (!riding || !riding.entityRidingOn) {

                seatedPlayers.delete(player.id);
                continue;
            }

            const vehicle = riding.entityRidingOn;
            const vehicleId = vehicle.typeId;

            // Выдача только водителю
            try {
                const riders = vehicle.getComponent("minecraft:rideable")?.getRiders?.() ?? [];
                if (riders.length > 0 && riders[0]?.id !== player.id) {
                    continue;
                }
            } catch {}

            if (!VEHICLE_LOADOUTS[vehicleId]) {
                continue;
            }

            const lastVehicle =
                seatedPlayers.get(player.id);

            if (lastVehicle === vehicle.id) {
                continue;
            }

            seatedPlayers.set(player.id, vehicle.id);

            const commands =
                VEHICLE_LOADOUTS[vehicleId];

            for (const cmd of commands) {

                player.runCommandAsync(cmd);

            }

        } catch (e) {}

    }

}, 1);
