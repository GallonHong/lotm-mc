export class Attachments {
    //// Attachments
    static attachments = {
        "magazine": [
            {
                itemID: "minecraft:wind_charge",
                modifiers: {
                    ":scalars": { coolingRate: { normal: 5, overheat: 5 } },  // +500% cooling rate
                },
            },
            {
                itemID: "tacz:extended_mag",
                modifiers: {
                    ":adders": { magazine: { maxAmmo: 10 } },   // +10 rounds  ( AKM: 30 -> 40 )
                },
            },
        ],
        "laser": [],
        "grip": [],
        "stock": [
            {
                itemID: "minecraft:end_rod",
                modifiers: {
                    ":setters": { movementSpeed: 1 }, // set normal speed
                    ":scalars": {
                        bulletRecoil: {
                            pitch: 0.5,         // -50% pitch recoil
                            yaw: 0.5,           // -50% yaw recoil
                        },
                    },
                },
            },
        ],
        "muzzle": [
            {
                itemID: "minecraft:command_block",
                modifiers: {
                    ":setters": {
                        movementSpeed: 1.5,
                        delay: -50,
                        magazine: { reloadTime: 0, tacReloadTime: 0, maxAmmo: 1000 },
                        bulletRecoil: { yaw: 45, pitch: 0 },
                        // ammo: "minecraft:dirt"
                    }
                }
            },
            {
                itemID: "tacz:muzzle_silencer_knight_qd",
                modifiers: {
                    ":setters": { shootSound: "ak47.silence" },   // replaces the shot sound while attached
                },
            }
        ],
        "scope": [
            {
                itemID: "minecraft:iron_ingot",
                modifiers: {
                    ":setters": {
                        bulletRecoil: {
                            pitch: 0,
                            yaw: 0
                        },
                        movementSpeed: 1
                    },
                },
            },
            {
                itemID: "minecraft:spyglass",
                modifiers: {
                    ":scalars": {
                        bulletRecoil: {
                            pitch: 0.7,         // -30% pitch recoil
                            yaw: 0.7            // -30% yaw recoil
                        },
                    },
                },
            },
            {
                itemID: "tacz:scope_acog_ta31",
                modifiers: {},  // visual scope only, add stat modifiers here (same format as the others)
            },
            {
                itemID: "tacz:scope_elcan_4x",
                modifiers: {},  // visual scope only, add stat modifiers here (same format as the others)
            },
            {
                itemID: "tacz:scope_holo",
                modifiers: {},
            },
            {
                itemID: "tacz:scope_mkhd",
                modifiers: {},
            },
            {
                itemID: "tacz:scope_t2",
                modifiers: {},
            },
            {
                itemID: "tacz:scope_pu",
                modifiers: {},   // PU 3.5x scope (zoom set in guns/scopeZoom.js)
            },
        ],
    }
    ////


    //// SoundEffects
    static soundEffects = {
        successAttach: "",
        failAttach: "",
        
        successDetach: "",
        failDetach: "",

        categoryNext: "",
        categoryBack: "",
    }
    ////
}