import { ANIMs } from "./animations"

export const transitionMaps = { //   [TARGET]: { [FROM]: [TRANSITION] }
    [ANIMs.WALK]: {
        [ANIMs.IDLE]: ANIMs.WALK_IN,
        [ANIMs.RUN]: ANIMs.WALK_IN,
        "default": ANIMs.WALK_IN,
    },

    [ANIMs.IDLE]: {
        [ANIMs.RUN]: ANIMs.RUN_OUT,
        [ANIMs.WALK]: ANIMs.WALK_OUT,
        [ANIMs.CROUCH_IDLE]: ANIMs.CROUCH_OUT,
        [ANIMs.CROUCH_WALK]: ANIMs.WALK_OUT2,
        "default": ANIMs.IDLE,
    },

    [ANIMs.RUN]: { "default": ANIMs.RUN_IN, },

    [ANIMs.CROUCH_IDLE]: {
        [ANIMs.CROUCH_WALK]: ANIMs.WALK_OUT2,
        [ANIMs.RELOAD_CROUCH]: ANIMs.CROUCH_IDLE,
        "default": ANIMs.CROUCH_IN,
    },

    [ANIMs.CROUCH_WALK]: {
        [ANIMs.RELOAD_CROUCH_WALK]: ANIMs.CROUCH_WALK,
        "default": ANIMs.WALK_IN2,
    },

    [ANIMs.RELOAD_IDLE]: { "default": ANIMs.RELOAD_IDLE },

    [ANIMs.RELOAD_CROUCH]: { "default": ANIMs.RELOAD_CROUCH },

    [ANIMs.RELOAD_CROUCH_WALK]: { "default": ANIMs.RELOAD_CROUCH_WALK },

    [ANIMs.RELOAD_RUN]: { "default": ANIMs.RELOAD_RUN },

    [ANIMs.FIRE_IDLE]: { default: ANIMs.FIRE_IDLE },
    [ANIMs.FIRE_CROUCH]: { default: ANIMs.FIRE_CROUCH },
    [ANIMs.FIRE_CROUCH_WALK]: { default: ANIMs.FIRE_CROUCH_WALK },
    [ANIMs.FIRE_RUN]: { default: ANIMs.FIRE_RUN },
    [ANIMs.FIRE_WALK]: { default: ANIMs.FIRE_WALK },
}