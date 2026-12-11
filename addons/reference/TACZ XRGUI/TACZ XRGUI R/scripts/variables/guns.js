import { FireModes } from "../guns/fireModes"
import { addonWatermark } from "./others"


export const consecutiveShots = new WeakMap()   // player => { [gunID]: shotCount }
export const gunShotDelays = new WeakMap()      // player => { [gunID]: ticksUntilFireable }
export const prevHeldGun = new Map()            // player.id => { gunID, timestamp }
export const currentHeldGun = new Map()         // player.id => gunID
export const drawCooldownItems = [ "tacz:ak47" ]
export const gunDataPrefix = "taczGuns:"

export const animationState = new Map()

export const gunDefaults = {
    "ammo": 0,
    "temp": 0,
    "attachments": "{}",
}


export const fireArms = {
    "tacz:ak47": {
        firingMethod: FireModes.auto,       // type of gun firing
        ammo: "tacz:762x39",                // item ID of ammo for gun
        movementSpeed: 0.948,               // Movement speed scalar
        delay: 2,                           // delay inbetween each shot fired ( in ticks )
        shootSound: "ak47.shoot",           // gun firing sound ID
        damage: 9,                          // damage dealt by the projectile
        unequipTime: 1,                     // time delay before restoring hotbar on unequip ( in seconds )
        magazine: {                         //// Magazine
            maxAmmo: 30,                      // Max ammo
            reloadTime: 55,                   // normal reload time
            tacReloadTime: 55                 // tactical reload time
        },
        bulletRecoil: {                     //// recoil config ( affects bullet traj )
            pitch: 0.15,                      // vertical recoil in degrees ( positive for up )
            yaw: 1.2,                         // horizontal recoil spread in degrees ( randomized left/right )
            sneakingScale: 0.5,               // scale used when sneaking
        },
        tracerSpawnOffset: { x: 0.7, y: 0, z: 0.075 },      // base tracer spawn offset
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },  // tracer spawn offset when sneaking ( overrides ALL )
        tracerRecoilConfig: {                               //// tracer config used while shooting
            increment: { x: 0, y: 0.01, z: 0.0025 },          // vector to increment per shot
            max: { x: 0, y: 0.075, z: 0.013 },                // max vector
            scale: 0.55,                                      // scalar used per increment ( to adjust scale of curve )
        },

        customAttachmentUI: true,

        lore: [
            "§r§7From jungles to bays,it's always present.",
            "§r§e       7.62x39mm Bullet\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b9",
            "§r§625% Minecraft Armor Piercing",
            "§r§6150% Headshot Damage",
            "§r§cMovement speed: -5.2%",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:hk_mp5a5": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x39",
        maxAmmo: 30,
        movementSpeed: 0.962,
        delay: 2,
        shootSound: "hk_mp5a5.shoot",
        damage: 9,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 68,
            tacReloadTime: 46
        },
        bulletRecoil: {
            pitch: 0.15,
            yaw: 1.2,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
        },

        lore: [
            "§r§7Just like petting a purring cat.",
            "§r§a       9mm Bullet\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bSMG",
            "§r§8Damage: §b6",
            "§r§615% Minecraft Armor Piercing",
            "§r§6125% Headshot Damage",
            "§r§cMovement speed: -3.8%",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:deagle": {
        firingMethod: FireModes.auto,
        ammo: "tacz:50ae",
        maxAmmo: 7,
        movementSpeed: 0.97,
        delay: 6,
        shootSound: "deagle.shoot",
        damage: 16,
        unequipTime: 1,
        magazine: {
            maxAmmo: 7,
            reloadTime: 48,
            tacReloadTime: 40
        },
        bulletRecoil: {
            pitch: 0.4,
            yaw: 2,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7It can destroy anything just like your wrists.",
            "§r§c       .50 AE\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b16",
            "§r§625% Minecraft Armor Piercing",
            "§r§6175% Headshot Damage",
            "§r§cMovement speed: -3%",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:timeless50": {
        firingMethod: FireModes.auto,
        ammo: "tacz:50ae",
        maxAmmo: 7,
        movementSpeed: 1,
        delay: 6,
        shootSound: "timeless50.shoot",
        damage: 16,
        unequipTime: 1,
        magazine: {
            maxAmmo: 7,
            reloadTime: 46,
            tacReloadTime: 42
        },
        bulletRecoil: {
            pitch: 0.3,
            yaw: 1.5,
            sneakingScale: 0.5,
        },

        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Let it all start from zero again.\n§eTaCZ 1st Anniversary",
            "§r§c       .50 AE\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b16",
            "§r§625% Minecraft Armor Piercing",
            "§r§6150% Headshot Damage",
            "§r§cMovement speed: -0%",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:g3": {
        firingMethod: FireModes.single,
        ammo: "tacz:9mm",
        maxAmmo: 15,
        movementSpeed: 0.97,
        delay: 4,
        shootSound: "g3.shoot",
        damage: 12,
        unequipTime: 1,
        magazine: {
            maxAmmo: 15,
            reloadTime: 45,
            tacReloadTime: 43
        },
        bulletRecoil: {
            pitch: 0.35,
            yaw: 1.8,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Compact sidearm. §8(M9A4 model)",
            "§r§e       9x19mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b12",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:m9": {
        firingMethod: FireModes.single,
        ammo: "tacz:50ae",
        maxAmmo: 6,
        movementSpeed: 0.97,
        delay: 8,
        shootSound: "m9.shoot",
        damage: 15,
        unequipTime: 1,
        magazine: {
            maxAmmo: 6,
            reloadTime: 85,
            tacReloadTime: 69
        },
        bulletRecoil: {
            pitch: 0.5,
            yaw: 2.2,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Six chambers, no second chances. §8(Rhino 357 model)",
            "§r§c       .50 AE\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRevolver",
            "§r§8Damage: §b15",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:tabuksr": {
        firingMethod: FireModes.single,
        ammo: "tacz:50ae",
        maxAmmo: 5,
        movementSpeed: 0.97,
        delay: 12,
        shootSound: "tabuksr.shoot",
        damage: 30,
        unequipTime: 1,
        magazine: {
            maxAmmo: 5,
            reloadTime: 92,
            tacReloadTime: 68
        },
        bulletRecoil: {
            pitch: 0.8,
            yaw: 2.8,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7A hand cannon with a long reach. §8(Taurus 500 model)",
            "§r§c       .50 AE\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRevolver",
            "§r§8Damage: §b30",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:glock17": {
        firingMethod: FireModes.single,
        ammo: "tacz:9mm",
        maxAmmo: 17,
        movementSpeed: 0.97,
        delay: 3,
        shootSound: "glock17.shoot",
        damage: 11,
        unequipTime: 1,
        magazine: {
            maxAmmo: 17,
            reloadTime: 46,
            tacReloadTime: 39
        },
        bulletRecoil: {
            pitch: 0.4,
            yaw: 1.7,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Reliable polymer-framed sidearm.",
            "§r§e       9x19mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b11",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:m4a1": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 30,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "m4a1.shoot",
        damage: 12,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 53,
            tacReloadTime: 47
        },
        bulletRecoil: {
            pitch: 0.45,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Lightweight carbine.",
            "§r§6       5.56x45mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b12",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:p320": {
        firingMethod: FireModes.single,
        ammo: "tacz:9mm",
        maxAmmo: 12,
        movementSpeed: 0.97,
        delay: 3,
        shootSound: "p320.shoot",
        damage: 14,
        unequipTime: 1,
        magazine: {
            maxAmmo: 12,
            reloadTime: 50,
            tacReloadTime: 42
        },
        bulletRecoil: {
            pitch: 0.4,
            yaw: 1.7,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Modular duty pistol.",
            "§r§e       9x19mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b14",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:cz75": {
        firingMethod: FireModes.auto,
        ammo: "tacz:9mm",
        maxAmmo: 25,
        movementSpeed: 0.97,
        delay: 1,
        shootSound: "cz75.shoot",
        damage: 9,
        unequipTime: 1,
        magazine: {
            maxAmmo: 25,
            reloadTime: 49,
            tacReloadTime: 36
        },
        bulletRecoil: {
            pitch: 0.5,
            yaw: 1.9,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Fully automatic. Burns through a magazine in no time.",
            "§r§e       9x19mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b9",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:rpk": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x39",
        maxAmmo: 40,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "rpk.shoot",
        damage: 18,
        unequipTime: 1,
        magazine: {
            maxAmmo: 40,
            reloadTime: 81,
            tacReloadTime: 61
        },
        bulletRecoil: {
            pitch: 0.5,
            yaw: 1.4,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Light machine gun with a long barrel.",
            "§r§e       7.62x39mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bLMG",
            "§r§8Damage: §b18",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:ai_awp": {
        firingMethod: FireModes.single,
        ammo: "tacz:308lapua",
        maxAmmo: 5,
        movementSpeed: 0.97,
        delay: 25,
        shootSound: "ai_awp.shoot",
        damage: 75,
        unequipTime: 1,
        magazine: {
            maxAmmo: 5,
            reloadTime: 74,
            tacReloadTime: 60
        },
        bulletRecoil: {
            pitch: 1.2,
            yaw: 0.6,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Bolt-action sniper rifle.",
            "§r§c       .308 Lapua\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bSniper",
            "§r§8Damage: §b75",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:fzbe_akm": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x39",
        maxAmmo: 30,
        movementSpeed: 0.95,
        delay: 2,
        shootSound: "fzbe_akm.shoot",
        damage: 9,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 88,
            tacReloadTime: 55
        },
        bulletRecoil: {
            pitch: 0.2,
            yaw: 1.0,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7AKM IZHMASH from the FZBE pack.",
            "§r§e       7.62x39mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b9",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:fzbe_vss": {
        firingMethod: FireModes.auto,
        ammo: "tacz:9x39",
        maxAmmo: 10,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "fzbe_vss.shoot",
        damage: 11,
        unequipTime: 1,
        magazine: {
            maxAmmo: 10,
            reloadTime: 70,
            tacReloadTime: 63
        },
        bulletRecoil: {
            pitch: 0.12,
            yaw: 0.4,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7VSS Vintorez from the FZBE pack. Quiet.",
            "§r§e       9x39mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bSniper",
            "§r§8Damage: §b11",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:fzbe_aks74u_stock": {
        firingMethod: FireModes.auto,
        ammo: "tacz:545x39",
        maxAmmo: 30,
        movementSpeed: 0.96,
        delay: 2,
        shootSound: "fzbe_aks74u_stock.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 128,
            tacReloadTime: 53
        },
        bulletRecoil: {
            pitch: 0.18,
            yaw: 0.7,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7AKS-74U with stock from the FZBE pack.",
            "§r§e       5.45x39mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:fzbe_pb": {
        firingMethod: FireModes.single,
        ammo: "tacz:9x18",
        maxAmmo: 8,
        movementSpeed: 0.99,
        delay: 5,
        shootSound: "fzbe_pb.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 8,
            reloadTime: 63,
            tacReloadTime: 57
        },
        bulletRecoil: {
            pitch: 0.3,
            yaw: 0.6,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7PB silenced pistol from the FZBE pack.",
            "§r§e       9x18mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:fzbe_mosin": {
        firingMethod: FireModes.single,
        ammo: "tacz:762x54r",
        maxAmmo: 5,
        movementSpeed: 0.95,
        delay: 40,
        shootSound: "fzbe_mosin.shoot",
        damage: 40,
        unequipTime: 1,
        magazine: {
            maxAmmo: 5,
            reloadTime: 111,
            tacReloadTime: 111
        },
        bulletRecoil: {
            pitch: 2,
            yaw: 1,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Mosin-Nagant 91/30 bolt-action rifle.",
            "§r§e       7.62x54mmR\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b40",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:fzbe_galil": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 35,
        movementSpeed: 0.95,
        delay: 2,
        shootSound: "fzbe_galil.shoot",
        damage: 9,
        unequipTime: 1,
        magazine: {
            maxAmmo: 35,
            reloadTime: 61,
            tacReloadTime: 48
        },
        bulletRecoil: {
            pitch: 0.2,
            yaw: 1.0,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Galil ARM assault rifle.",
            "§r§e       5.56x45mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b9",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:ccrp_m110": {
        firingMethod: FireModes.single,
        ammo: "tacz:308",
        maxAmmo: 15,
        movementSpeed: 0.93,
        delay: 3,
        shootSound: "ccrp_m110.shoot",
        damage: 16,
        unequipTime: 1,
        magazine: {
            maxAmmo: 15,
            reloadTime: 64,
            tacReloadTime: 61
        },
        bulletRecoil: {
            pitch: 0.5,
            yaw: 0.4,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M110 SASS semi-automatic marksman rifle.",
            "§r§e       .308 Winchester\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bMarksman Rifle",
            "§r§8Damage: §b16",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:tacz_ak74m": {
        firingMethod: FireModes.auto,
        ammo: "tacz:545x39",
        maxAmmo: 30,
        movementSpeed: 0.96,
        delay: 2,
        shootSound: "tacz_ak74m.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 69,
            tacReloadTime: 52
        },
        bulletRecoil: {
            pitch: 0.18,
            yaw: 0.7,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7AK-74M assault rifle.",
            "§r§e       5.45x39mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:tacz_ak12": {
        firingMethod: FireModes.auto,
        ammo: "tacz:545x39",
        maxAmmo: 30,
        movementSpeed: 0.96,
        delay: 2,
        shootSound: "tacz_ak12.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 54,
            tacReloadTime: 46
        },
        bulletRecoil: {
            pitch: 0.16,
            yaw: 0.6,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7AK-12 assault rifle.",
            "§r§e       5.45x39mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:tacz_spr15hb": {
        firingMethod: FireModes.single,
        ammo: "tacz:556x45",
        maxAmmo: 15,
        movementSpeed: 0.95,
        delay: 3,
        shootSound: "tacz_spr15hb.shoot",
        damage: 12,
        unequipTime: 1,
        magazine: {
            maxAmmo: 15,
            reloadTime: 53,
            tacReloadTime: 38
        },
        bulletRecoil: {
            pitch: 0.3,
            yaw: 0.3,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7SPR-15 HB semi-automatic marksman rifle.",
            "§r§e       5.56x45mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bMarksman Rifle",
            "§r§8Damage: §b12",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:df_ash12": {
        firingMethod: FireModes.auto,
        ammo: "tacz:308",
        maxAmmo: 20,
        movementSpeed: 0.9,
        delay: 3,
        shootSound: "df_ash12.shoot",
        damage: 12,
        unequipTime: 1,
        magazine: {
            maxAmmo: 20,
            reloadTime: 86,
            tacReloadTime: 78
        },
        bulletRecoil: {
            pitch: 0.3,
            yaw: 0.7,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7ASh-12 heavy assault rifle (Delta Force).",
            "§r§e       .308\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b12",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:df_asval": {
        firingMethod: FireModes.auto,
        ammo: "tacz:9x39",
        maxAmmo: 15,
        movementSpeed: 0.96,
        delay: 1,
        shootSound: "df_asval.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 15,
            reloadTime: 69,
            tacReloadTime: 60
        },
        bulletRecoil: {
            pitch: 0.12,
            yaw: 0.4,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7AS Val integrally suppressed rifle (Delta Force).",
            "§r§e       9x39mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:df_m7": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x54r",
        maxAmmo: 30,
        movementSpeed: 0.94,
        delay: 2,
        shootSound: "df_m7.shoot",
        damage: 10,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 66,
            tacReloadTime: 60
        },
        bulletRecoil: {
            pitch: 0.35,
            yaw: 0.7,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M7 battle rifle (Delta Force).",
            "§r§e       7.62x54mmR\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b10",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:df_m7_l1": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x54r",
        maxAmmo: 45,
        movementSpeed: 0.9,
        delay: 2,
        shootSound: "df_m7_l1.shoot",
        damage: 10,
        unequipTime: 1,
        magazine: {
            maxAmmo: 45,
            reloadTime: 67,
            tacReloadTime: 63
        },
        bulletRecoil: {
            pitch: 0.35,
            yaw: 0.8,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M7 light machine gun (Delta Force).",
            "§r§e       7.62x54mmR\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bLMG",
            "§r§8Damage: §b10",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:df_m7_l2": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x54r",
        maxAmmo: 45,
        movementSpeed: 0.9,
        delay: 2,
        shootSound: "df_m7_l2.shoot",
        damage: 10,
        unequipTime: 1,
        magazine: {
            maxAmmo: 45,
            reloadTime: 67,
            tacReloadTime: 63
        },
        bulletRecoil: {
            pitch: 0.35,
            yaw: 0.8,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M7 light machine gun, skin 2 (Delta Force).",
            "§r§e       7.62x54mmR\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bLMG",
            "§r§8Damage: §b10",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:df_m7_l3": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x54r",
        maxAmmo: 45,
        movementSpeed: 0.9,
        delay: 2,
        shootSound: "df_m7_l3.shoot",
        damage: 10,
        unequipTime: 1,
        magazine: {
            maxAmmo: 45,
            reloadTime: 67,
            tacReloadTime: 63
        },
        bulletRecoil: {
            pitch: 0.35,
            yaw: 0.8,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M7 light machine gun, skin 3 (Delta Force).",
            "§r§e       7.62x54mmR\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bLMG",
            "§r§8Damage: §b10",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:df_m82": {
        firingMethod: FireModes.single,
        ammo: "tacz:50bmg",
        maxAmmo: 5,
        movementSpeed: 0.8,
        delay: 24,
        shootSound: "df_m82.shoot",
        damage: 60,
        unequipTime: 1,
        magazine: {
            maxAmmo: 5,
            reloadTime: 111,
            tacReloadTime: 97
        },
        bulletRecoil: {
            pitch: 3.0,
            yaw: 0.8,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M82 anti-materiel rifle (Delta Force).",
            "§r§e       .50 BMG\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bSniper",
            "§r§8Damage: §b60",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:df_sr25": {
        firingMethod: FireModes.single,
        ammo: "tacz:556x45",
        maxAmmo: 10,
        movementSpeed: 0.95,
        delay: 3,
        shootSound: "df_sr25.shoot",
        damage: 20,
        unequipTime: 1,
        magazine: {
            maxAmmo: 10,
            reloadTime: 65,
            tacReloadTime: 49
        },
        bulletRecoil: {
            pitch: 0.5,
            yaw: 0.4,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7SR-25 marksman rifle (Delta Force).",
            "§r§e       5.56x45mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bMarksman Rifle",
            "§r§8Damage: §b20",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:hk_aug": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 30,
        movementSpeed: 0.95,
        delay: 2,
        shootSound: "hk_aug.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 66,
            tacReloadTime: 53
        },
        bulletRecoil: {
            pitch: 0.2,
            yaw: 0.6,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Steyr AUG A3 bullpup rifle.",
            "§r§e       5.56x45mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:hk_416a_gen3": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 30,
        movementSpeed: 0.97,
        delay: 1,
        shootSound: "hk_416a_gen3.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 52,
            tacReloadTime: 47
        },
        bulletRecoil: {
            pitch: 0.18,
            yaw: 0.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Compact HK-416A5, third generation.",
            "§r§e       5.56x45mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:hk_m27": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 30,
        movementSpeed: 0.95,
        delay: 2,
        shootSound: "hk_m27.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 52,
            tacReloadTime: 47
        },
        bulletRecoil: {
            pitch: 0.2,
            yaw: 0.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M27 Infantry Automatic Rifle.",
            "§r§e       5.56x45mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:hk_416a5": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 30,
        movementSpeed: 0.96,
        delay: 1,
        shootSound: "hk_416a5.shoot",
        damage: 7,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 52,
            tacReloadTime: 47
        },
        bulletRecoil: {
            pitch: 0.18,
            yaw: 0.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7HK-416A5 assault rifle.",
            "§r§e       5.56x45mm\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b7",
            "§r§e§o\n<<< Port of the FZBE gun pack >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_ak47": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x39",
        maxAmmo: 30,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "mw4_ak47.shoot",
        damage: 15,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 79,
            tacReloadTime: 68
        },
        bulletRecoil: {
            pitch: 0.33,
            yaw: 0.8,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7AK-47 from the Modern Warfare pack.",
            "§r§e       762x39\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b15",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_awp": {
        firingMethod: FireModes.single,
        ammo: "tacz:308lapua",
        maxAmmo: 5,
        movementSpeed: 0.97,
        delay: 25,
        shootSound: "mw4_awp.shoot",
        damage: 49,
        unequipTime: 1,
        magazine: {
            maxAmmo: 5,
            reloadTime: 111,
            tacReloadTime: 86
        },
        bulletRecoil: {
            pitch: 2.27,
            yaw: 3.8,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Accuracy International AWP from the Modern Warfare pack.",
            "§r§e       308lapua\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b49",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_deagle": {
        firingMethod: FireModes.single,
        ammo: "tacz:50ae",
        maxAmmo: 7,
        movementSpeed: 0.97,
        delay: 5,
        shootSound: "mw4_deagle.shoot",
        damage: 15,
        unequipTime: 1,
        magazine: {
            maxAmmo: 7,
            reloadTime: 53,
            tacReloadTime: 45
        },
        bulletRecoil: {
            pitch: 0.62,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7Desert Eagle from the Modern Warfare pack.",
            "§r§e       50ae\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b15",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_fn_fal": {
        firingMethod: FireModes.single,
        ammo: "tacz:308",
        maxAmmo: 20,
        movementSpeed: 0.97,
        delay: 3,
        shootSound: "mw4_fn_fal.shoot",
        damage: 25,
        unequipTime: 1,
        magazine: {
            maxAmmo: 20,
            reloadTime: 81,
            tacReloadTime: 59
        },
        bulletRecoil: {
            pitch: 0.81,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7FN FAL from the Modern Warfare pack.",
            "§r§e       308\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b25",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_hk416d": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 30,
        movementSpeed: 0.97,
        delay: 1,
        shootSound: "mw4_hk416d.shoot",
        damage: 12,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 57,
            tacReloadTime: 51
        },
        bulletRecoil: {
            pitch: 0.41,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7HK416D from the Modern Warfare pack.",
            "§r§e       556x45\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b12",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_hkg3": {
        firingMethod: FireModes.single,
        ammo: "tacz:308",
        maxAmmo: 20,
        movementSpeed: 0.97,
        delay: 4,
        shootSound: "mw4_hkg3.shoot",
        damage: 25,
        unequipTime: 1,
        magazine: {
            maxAmmo: 20,
            reloadTime: 79,
            tacReloadTime: 73
        },
        bulletRecoil: {
            pitch: 0.65,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7HK G3 from the Modern Warfare pack.",
            "§r§e       308\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b25",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_m16a1": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 20,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "mw4_m16a1.shoot",
        damage: 13,
        unequipTime: 1,
        magazine: {
            maxAmmo: 20,
            reloadTime: 55,
            tacReloadTime: 39
        },
        bulletRecoil: {
            pitch: 0.45,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M16A1 from the Modern Warfare pack.",
            "§r§e       556x45\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b13",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_m4a1": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 30,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "mw4_m4a1.shoot",
        damage: 12,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 54,
            tacReloadTime: 50
        },
        bulletRecoil: {
            pitch: 0.45,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M4A1 from the Modern Warfare pack.",
            "§r§e       556x45\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b12",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_m700": {
        firingMethod: FireModes.single,
        ammo: "tacz:308",
        maxAmmo: 5,
        movementSpeed: 0.97,
        delay: 25,
        shootSound: "mw4_m700.shoot",
        damage: 43,
        unequipTime: 1,
        magazine: {
            maxAmmo: 5,
            reloadTime: 78,
            tacReloadTime: 59
        },
        bulletRecoil: {
            pitch: 2.11,
            yaw: 2.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7M700 from the Modern Warfare pack.",
            "§r§e       308\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b43",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_mcx_spear_lt": {
        firingMethod: FireModes.auto,
        ammo: "tacz:556x45",
        maxAmmo: 30,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "mw4_mcx_spear_lt.shoot",
        damage: 12,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 59,
            tacReloadTime: 50
        },
        bulletRecoil: {
            pitch: 0.45,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7MCX Spear LT from the Modern Warfare pack.",
            "§r§e       556x45\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b12",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_mk23": {
        firingMethod: FireModes.single,
        ammo: "tacz:45acp",
        maxAmmo: 12,
        movementSpeed: 0.97,
        delay: 5,
        shootSound: "mw4_mk23.shoot",
        damage: 8,
        unequipTime: 1,
        magazine: {
            maxAmmo: 12,
            reloadTime: 47,
            tacReloadTime: 58
        },
        bulletRecoil: {
            pitch: 0.98,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7HK MK23 from the Modern Warfare pack.",
            "§r§e       45acp\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bPistol",
            "§r§8Damage: §b8",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_mrad": {
        firingMethod: FireModes.single,
        ammo: "tacz:308lapua",
        maxAmmo: 10,
        movementSpeed: 0.97,
        delay: 25,
        shootSound: "mw4_mrad.shoot",
        damage: 49,
        unequipTime: 1,
        magazine: {
            maxAmmo: 10,
            reloadTime: 95,
            tacReloadTime: 85
        },
        bulletRecoil: {
            pitch: 1.95,
            yaw: 6.2,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7MRAD from the Modern Warfare pack.",
            "§r§e       308lapua\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b49",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_rpk": {
        firingMethod: FireModes.auto,
        ammo: "tacz:762x39",
        maxAmmo: 100,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "mw4_rpk.shoot",
        damage: 18,
        unequipTime: 1,
        magazine: {
            maxAmmo: 100,
            reloadTime: 99,
            tacReloadTime: 98
        },
        bulletRecoil: {
            pitch: 0.39,
            yaw: 1.9,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7RPK from the Modern Warfare pack.",
            "§r§e       762x39\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b18",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:mw4_scar_h": {
        firingMethod: FireModes.single,
        ammo: "tacz:308",
        maxAmmo: 30,
        movementSpeed: 0.97,
        delay: 2,
        shootSound: "mw4_scar_h.shoot",
        damage: 36,
        unequipTime: 1,
        magazine: {
            maxAmmo: 30,
            reloadTime: 60,
            tacReloadTime: 51
        },
        bulletRecoil: {
            pitch: 0.42,
            yaw: 1.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 0.7, y: 0.05, z: 0.075 },
        tracerSpawnOffsetCrouch: { x: 0.7, y: 0.1, z: 0 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.075, z: 0.013 },
            scale: 0.55,
            sneakingScale: 0.8,
        },

        lore: [
            "§r§7SCAR-H from the Modern Warfare pack.",
            "§r§e       308\n§r§8 ammo/maxammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bRifle",
            "§r§8Damage: §b36",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },

    "tacz:m134": {
        firingMethod: FireModes.minigun,
        movementSpeed: 0.768,
        ammo: "tacz:762x39",
        damage: 20,
        shootSound: "minigun.shoot",
        maxTemp: 150,                   // max temp ( shots minigun can fire before overheating )
        delay: 0,                       // delay inbetween each shot fired ( in ticks )
        startCoolingDelay: 0.7,         // delay before cooling starts ( in seconds )
        coolingRate: {                  //// cooling config
            normal: 1.5,                  // rate when cooling normally
            overheat: 1,                  // rate when cooling after overheat
        },
        bulletRecoil: {                 // recoil config ( treated as bullet spread rather than recoil )
            pitch: 2.5,
            yaw: 2.5,
            sneakingScale: 0.5,
        },
        tracerSpawnOffset: { x: 1, y: -0.05, z: 0.05 },
        tracerSpawnOffsetCrouch: { x: 1, y: -0.05, z: 0.075 },
        tracerRecoilConfig: {
            increment: { x: 0, y: 0.01, z: 0.0025 },
            max: { x: 0, y: 0.05, z: 0.013 },
            scale: 0.2,
        },
        unequipTime: 1,

        lore: [
            '§r§6"Burn me to the ground"',
            "§r§b       .308 Winchester Bullet\n§r§e Use Inv. Ammo",
            "§r§8\nLevel:§5 0 (MAX)",
            "§r§8Type: §bMachine Gun",
            "§r§8Damage: §b8",
            "§r§650% Minecraft Armor Piercing",
            "§r§6150% Headshot Damage",
            "§r§cMovement speed: -23.2%",
            "§r§e§o\n<<< Look up and Interact in-game for Attachments >>>",
            addonWatermark,
        ]
    },
}