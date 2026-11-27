// data/modules/startup.ts
import { BlockPermutation, system, world } from "@minecraft/server";

// data/modules/constants.ts
var NAMESPACE = "mythicus_blp";
var SCRIPTEVENT_NAMESPACE = "mythicus_blp";
var ENTITY_BLOOP = "mythicus_blp:the_bloop";
var ENTITY_BLOOP_CORE = "mythicus_blp:bloop_core";
var ENTITY_BLOOP_HUNT = "mythicus_blp:the_bloop_hunt";
var ENTITY_BLOOP_PROJECTILE = "mythicus_blp:bloop_projectile";
var ENTITY_BLOOP_GOOP = "mythicus_blp:bloop_goop";
var ENTITY_BLOOP_LOUSE = "mythicus_blp:louse";
var ENTITY_HARPOON_PROJECTILE = "mythicus_blp:harpoon_projectile";
var ENTITY_SUBMARINE = "mythicus_blp:submarine";
var ENTITY_PRISMARINE_GOLEM = "mythicus_blp:prismarine_golem";
var ENTITY_VILLAGE_MARKER = "mythicus_blp:village_marker";
var ENTITY_BLOCK_BREAKER = "mythicus_blp:block_breaker";
var ITEM_DEEP_SEA_HELMET = "mythicus_blp:deep_sea_helmet";
var ITEM_DEEP_SEA_CHESTPLATE = "mythicus_blp:deep_sea_chestplate";
var ITEM_DEEP_SEA_LEGGINGS = "mythicus_blp:deep_sea_leggings";
var ITEM_DEEP_SEA_BOOTS = "mythicus_blp:deep_sea_boots";
var ITEM_HARPOON = "mythicus_blp:harpoon";
var ITEM_HARPOON_AMMO = "mythicus_blp:harpoon_ammo";
var ITEM_NAUTICAL_PERFUME = "mythicus_blp:nautical_perfume";
var TAG_PERFUMED = "mythicus_blp:perfumed";
var TAG_IN_SUBMARINE = "mythicus_blp:in_submarine";
var ITEM_ANCHOR = "mythicus_blp:ancient_anchor";
var BLOCK_ANCHOR_ALTAR = "mythicus_blp:anchor_altar";
var TAG_ELDRITCH_BOOK = "mythicus_blp:eldritch_book";
var TAG_ANCHOR = "mythicus_blp:anchor";
var TAG_BLOOP_HUNT_TARGET = "mythicus_blp:bloop_hunt_target";
var TAG_CIVILIZATION_BLOCK_BREAKER = "mythicus_blp:civilization_block_breaker";
var ENCHANT_VEIN_MINING = "vein_mining";
var ENCHANT_UNDERTOW = "undertow";
var ENCHANT_TORRENT = "torrent";
var ENCHANT_SOULBOUND = "soulbound";
var ENCHANT_DEEP_HARVEST = "deep_harvest";
var ENCHANT_CRUSHING_DEPTHS = "crushing_depths";
var ENCHANT_DREDGE = "dredge";
var ENCHANT_WEIGHTED = "weighted";
var BLOCK_STATE_HAS_ANCHOR = "mythicus_blp:has_anchor";
var STORAGE_ANCHOR_ENCHANTS = "mythicus_blp:anchor_enchants";
var STORAGE_ALTAR_NS = "mythicus_blp:anchor_altar";
var STORAGE_ALTAR_ANCHOR_KEY = "anchor";
var STORAGE_TORRENT_CD = "torrent_cd";
var DEBUG_FEEDBACK = false;
var PROP_BLOOP_ALIVE = "mythicus_blp:bloop_alive";
var PROP_BLOOP_AGGRESSION = "mythicus_blp:bloop_aggression";
var PROP_DUNGEON_GENERATED = "mythicus_blp:dungeon_generated";
var PROP_BLOOP_CORE_DIM_PLATFORM_BUILT = "mythicus_blp:bloop_core_dim_platform_built";
var PROP_BOSS_ALIVE = "mythicus_blp:boss_alive";
var PROP_DUNGEON_LOCATION = "mythicus_blp:dungeon_location";
var PROP_BOSS_EXIT_OPEN = "mythicus_blp:boss_exit_open";
var PROP_WATER_CACHE = "mythicus_blp:water_cache";
var PROP_NETWORK_NODES = "mythicus_blp:network_nodes";
var PROP_NETWORK_EDGES = "mythicus_blp:network_edges";
var PROP_BLOOP_CORE_LOCATION = "mythicus_blp:bloop_core_location";
var PROP_VILLAGE_LOCATIONS = "mythicus_blp:village_locations";
var PROP_RETURN_LOCATION = "mythicus_blp:return_location";
var STORAGE_PERFUME_REMAINING = "mythicus_blp:perfume_remaining";
var BOSS_MUSIC_PROP = "mythicus_blp:boss_music";
var PROP_UPDATE_VERSION = "mythicus_blp:updateVersion";
var PROP_GIVEN_GUIDEBOOK = "mythicus_blp:given_guidebook";
var PROP_VISIBILITY_STATE = "mythicus_blp:visibility_state";
var PROP_IS_OWNER = "mythicus_blp:is_owner";
var PROP_IS_VISIBLE = "mythicus_blp:is_visible";
var PROP_IS_ATTACKING = "mythicus_blp:is_attacking";
var PROP_REL_X = "mythicus_blp:rel_x";
var PROP_REL_Y = "mythicus_blp:rel_y";
var PROP_REL_Z = "mythicus_blp:rel_z";
var PROP_WORLD_X = "mythicus_blp:world_x";
var PROP_WORLD_Y = "mythicus_blp:world_y";
var PROP_WORLD_Z = "mythicus_blp:world_z";
var PROP_YAW = "mythicus_blp:yaw";
var PROP_PITCH = "mythicus_blp:pitch";
var PROP_YAW_SPEED = "mythicus_blp:yaw_speed";
var PROP_PITCH_SPEED = "mythicus_blp:pitch_speed";
var PROP_SURFACE_DEPTH = "mythicus_blp:surface_depth";
var PROP_FADE = "mythicus_blp:fade";
var PROP_AGGRESSION = "mythicus_blp:aggression";
var PROP_SPLINE_STATE = "mythicus_blp:spline_state";
var PROP_SPLINE_PHASE_TIMER = "mythicus_blp:spline_phase_timer";
var PROP_MOVEMENT_SPEED = "mythicus_blp:movement_speed";
var PROP_IS_BREACHING = "mythicus_blp:is_breaching";
var PROP_BREACH_TIME = "mythicus_blp:breach_time";
var PROP_IS_ROARING = "mythicus_blp:is_roaring";
var PROP_BLOOP_MODE = "mythicus_blp:bloop_mode";
var PROP_BLOOP_KILL_COUNT = "mythicus_blp:bloop_kill_count";
var PROP_HEART_STATE = "mythicus_blp:heart_state";
var PROP_IS_CHARGING = "mythicus_blp:is_charging";
var PROP_HEARTBEAT = "mythicus_blp:heartbeat";
var PROP_IS_ENRAGED = "mythicus_blp:is_enraged";
var EVENT_SUBMARINE_RIDER_ENTER = "mythicus_blp:on_rider";
var EVENT_SUBMARINE_RIDER_EXIT = "mythicus_blp:remove_rider";
var EVENT_SUBMARINE_START_SHAKING = "mythicus_blp:on_start_shaking";
var EVENT_SUBMARINE_STOP_SHAKING = "mythicus_blp:on_stop_shaking";
var EVENT_SUBMARINE_DESPAWN = "mythicus_blp:on_despawn";
var ENTITY_MOUNTED_HARPOON = "mythicus_blp:mounted_harpoon";
var ENTITY_MOUNTED_HARPOON_PROJECTILE = "mythicus_blp:mounted_harpoon_projectile";
var EVENT_MOUNTED_HARPOON_RIDER_ENTER = "mythicus_blp:turret_rider_enter";
var EVENT_MOUNTED_HARPOON_RIDER_EXIT = "mythicus_blp:turret_rider_exit";
var EVENT_MOUNTED_HARPOON_START_SHAKING = "mythicus_blp:on_start_shaking";
var EVENT_MOUNTED_HARPOON_STOP_SHAKING = "mythicus_blp:on_stop_shaking";
var EVENT_MOUNTED_HARPOON_DESPAWN = "mythicus_blp:on_despawn";
var PROP_MOUNTED_HARPOON_ANCHOR_X = "mythicus_blp:anchor_x";
var PROP_MOUNTED_HARPOON_ANCHOR_Y = "mythicus_blp:anchor_y";
var PROP_MOUNTED_HARPOON_ANCHOR_Z = "mythicus_blp:anchor_z";
var PROP_MOUNTED_HARPOON_ANCHOR_YAW = "mythicus_blp:anchor_yaw";
var SOUND_ROAR_KNOCKBACK = "mythicus_blp:haunt_knockback_roar";
var SOUND_BLOOP_ROAR = "mythicus_blp:bloop_roar";
var SOUND_BLOOP_GRUMBLE = "mythicus_blp:bloop.threaten.grumble";
var SOUND_BLOOP_GRUMBLE2 = "mythicus_blp:bloop.threaten.grumble2";
var SOUND_BLOOP_HEARTBEAT = "mythicus_blp:bloop_heartbeat";
var SOUND_HEART_CHARGE = "mythicus_blp:core.charge_shoot";
var SOUND_HEART_SHOCKWAVE = "mythicus_blp:core.ground_slam";
var SOUND_HEART_DEATH = "mythicus_blp:core.death.heart";
var PARTICLE_DEBUG = "mythicus_blp:debug";
var PARTICLE_SHOCKWAVE = "mythicus_blp:shockwave";
var PARTICLE_ATTACK_BUBBLES = "mythicus_blp:attack_bubbles";
var PARTICLE_NAUTICAL_PERFUME_AURA = "mythicus_blp:nautical_perfume_aura";
var STRUCTURE_DUNGEON = "mythicus_blp:dungeon_blp";
var CLEAR_STRUCTURE_DUNGEON = "mythicus_blp:clear_dungeon";
var OCEAN_BIOMES = [
  "minecraft:ocean",
  "minecraft:deep_ocean",
  "minecraft:warm_ocean",
  "minecraft:lukewarm_ocean",
  "minecraft:deep_lukewarm_ocean",
  "minecraft:cold_ocean",
  "minecraft:deep_cold_ocean",
  "minecraft:frozen_ocean",
  "minecraft:deep_frozen_ocean",
  "mythicus_blp:deep_ocean"
];
var DEEP_OCEAN_BIOMES = [
  "minecraft:deep_ocean",
  "minecraft:deep_lukewarm_ocean",
  "minecraft:deep_cold_ocean",
  "minecraft:deep_frozen_ocean",
  "mythicus_blp:deep_ocean"
];
var DUNGEON_LOCATION = { x: 8, y: 64, z: 4 };
var DUNGEON_DIMENSION = "mythicus_blp:bloop_core_dimension";
var DIMENSION_BLOOP_CORE = "mythicus_blp:bloop_core_dimension";

// data/modules/startup.ts
var BLOOP_CORE_PLATFORM = {
  dimensionId: DIMENSION_BLOOP_CORE,
  blockId: "minecraft:deepslate",
  radius: 4,
  center: { x: 0, y: 64, z: 0 }
};
system.beforeEvents.startup.subscribe((event) => {
  event.dimensionRegistry.registerCustomDimension(DIMENSION_BLOOP_CORE);
});
world.afterEvents.worldLoad.subscribe(() => {
  void ensurePlatformBuilt(BLOOP_CORE_PLATFORM);
});
async function ensurePlatformBuilt(config) {
  if (world.getDynamicProperty(PROP_BLOOP_CORE_DIM_PLATFORM_BUILT)) return;
  const dim = world.getDimension(config.dimensionId);
  const tickingAreaId = `${config.dimensionId}_platform`;
  const margin = 2;
  await world.tickingAreaManager.createTickingArea(tickingAreaId, {
    dimension: dim,
    from: {
      x: config.center.x - config.radius - margin,
      y: config.center.y - 1,
      z: config.center.z - config.radius - margin
    },
    to: {
      x: config.center.x + config.radius + margin,
      y: config.center.y + 4,
      z: config.center.z + config.radius + margin
    }
  });
  system.runJob(buildPlatformJob(dim, config, tickingAreaId));
}
function* buildPlatformJob(dim, config, tickingAreaId) {
  const perm = BlockPermutation.resolve(config.blockId);
  const { center, radius } = config;
  for (let x = -radius; x <= radius; x++) {
    for (let z = -radius; z <= radius; z++) {
      dim.getBlock({ x: center.x + x, y: center.y, z: center.z + z })?.setPermutation(perm);
    }
    yield;
  }
  world.tickingAreaManager.removeTickingArea(tickingAreaId);
  world.setDynamicProperty(PROP_BLOOP_CORE_DIM_PLATFORM_BUILT, true);
}

// data/modules/debug.ts
import { GameMode as GameMode3, LocationInUnloadedChunkError as LocationInUnloadedChunkError2, Player as Player22, system as system15, world as world28 } from "@minecraft/server";

// ../../node_modules/@minecraft/math/lib/src/general/clamp.js
function clampNumber(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

// ../../node_modules/@minecraft/math/lib/src/vector3/coreHelpers.js
var Vector3Utils = class _Vector3Utils {
  /**
   * equals
   *
   * Check the equality of two vectors
   */
  static equals(v1, v2) {
    return v1.x === v2.x && v1.y === v2.y && v1.z === v2.z;
  }
  /**
   * add
   *
   * Add two vectors to produce a new vector
   */
  static add(v1, v2) {
    return { x: v1.x + (v2.x ?? 0), y: v1.y + (v2.y ?? 0), z: v1.z + (v2.z ?? 0) };
  }
  /**
   * subtract
   *
   * Subtract two vectors to produce a new vector (v1-v2)
   */
  static subtract(v1, v2) {
    return { x: v1.x - (v2.x ?? 0), y: v1.y - (v2.y ?? 0), z: v1.z - (v2.z ?? 0) };
  }
  /** scale
   *
   * Multiple all entries in a vector by a single scalar value producing a new vector
   */
  static scale(v1, scale) {
    return { x: v1.x * scale, y: v1.y * scale, z: v1.z * scale };
  }
  /**
   * dot
   *
   * Calculate the dot product of two vectors
   */
  static dot(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }
  /**
   * cross
   *
   * Calculate the cross product of two vectors. Returns a new vector.
   */
  static cross(a, b) {
    return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
  }
  /**
   * magnitude
   *
   * The magnitude of a vector
   */
  static magnitude(v) {
    return Math.sqrt(v.x ** 2 + v.y ** 2 + v.z ** 2);
  }
  /**
   * distance
   *
   * Calculate the distance between two vectors
   */
  static distance(a, b) {
    return _Vector3Utils.magnitude(_Vector3Utils.subtract(a, b));
  }
  /**
   * normalize
   *
   * Takes a vector 3 and normalizes it to a unit vector
   */
  static normalize(v) {
    const mag = _Vector3Utils.magnitude(v);
    return { x: v.x / mag, y: v.y / mag, z: v.z / mag };
  }
  /**
   * floor
   *
   * Floor the components of a vector to produce a new vector
   */
  static floor(v) {
    return { x: Math.floor(v.x), y: Math.floor(v.y), z: Math.floor(v.z) };
  }
  /**
   * ceil
   *
   * Ceil the components of a vector to produce a new vector
   */
  static ceil(v) {
    return { x: Math.ceil(v.x), y: Math.ceil(v.y), z: Math.ceil(v.z) };
  }
  /**
   * min
   *
   * Min the components of two vectors to produce a new vector
   */
  static min(a, b) {
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), z: Math.min(a.z, b.z) };
  }
  /**
   * max
   *
   * Max the components of two vectors to produce a new vector
   */
  static max(a, b) {
    return { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y), z: Math.max(a.z, b.z) };
  }
  /**
   * toString
   *
   * Create a string representation of a vector3
   */
  static toString(v, options) {
    const decimals = options?.decimals ?? 2;
    const str = [v.x.toFixed(decimals), v.y.toFixed(decimals), v.z.toFixed(decimals)];
    return str.join(options?.delimiter ?? ", ");
  }
  /**
   * fromString
   *
   * Gets a Vector3 from the string representation produced by {@link Vector3Utils.toString}. If any numeric value is not a number
   * or the format is invalid, undefined is returned.
   * @param str - The string to parse
   * @param delimiter - The delimiter used to separate the components. Defaults to the same as the default for {@link Vector3Utils.toString}
   */
  static fromString(str, delimiter = ",") {
    const parts = str.split(delimiter);
    if (parts.length !== 3) {
      return void 0;
    }
    const output = parts.map((part) => parseFloat(part));
    if (output.some((part) => isNaN(part))) {
      return void 0;
    }
    return { x: output[0], y: output[1], z: output[2] };
  }
  /**
   * clamp
   *
   * Clamps the components of a vector to limits to produce a new vector
   */
  static clamp(v, limits) {
    return {
      x: clampNumber(v.x, limits?.min?.x ?? Number.MIN_SAFE_INTEGER, limits?.max?.x ?? Number.MAX_SAFE_INTEGER),
      y: clampNumber(v.y, limits?.min?.y ?? Number.MIN_SAFE_INTEGER, limits?.max?.y ?? Number.MAX_SAFE_INTEGER),
      z: clampNumber(v.z, limits?.min?.z ?? Number.MIN_SAFE_INTEGER, limits?.max?.z ?? Number.MAX_SAFE_INTEGER)
    };
  }
  /**
   * lerp
   *
   * Constructs a new vector using linear interpolation on each component from two vectors.
   */
  static lerp(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
  }
  /**
   * slerp
   *
   * Constructs a new vector using spherical linear interpolation on each component from two vectors.
   */
  static slerp(a, b, t) {
    const theta = Math.acos(_Vector3Utils.dot(a, b));
    const sinTheta = Math.sin(theta);
    const ta = Math.sin((1 - t) * theta) / sinTheta;
    const tb = Math.sin(t * theta) / sinTheta;
    return _Vector3Utils.add(_Vector3Utils.scale(a, ta), _Vector3Utils.scale(b, tb));
  }
  /**
   * multiply
   *
   * Element-wise multiplication of two vectors together.
   * Not to be confused with {@link Vector3Utils.dot} product or {@link Vector3Utils.cross} product
   */
  static multiply(a, b) {
    return { x: a.x * b.x, y: a.y * b.y, z: a.z * b.z };
  }
  /**
   * rotateX
   *
   * Rotates the vector around the x axis counterclockwise (left hand rule)
   * @param a - Angle in radians
   */
  static rotateX(v, a) {
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    return { x: v.x, y: v.y * cos - v.z * sin, z: v.z * cos + v.y * sin };
  }
  /**
   * rotateY
   *
   * Rotates the vector around the y axis counterclockwise (left hand rule)
   * @param a - Angle in radians
   */
  static rotateY(v, a) {
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    return { x: v.x * cos + v.z * sin, y: v.y, z: v.z * cos - v.x * sin };
  }
  /**
   * rotateZ
   *
   * Rotates the vector around the z axis counterclockwise (left hand rule)
   * @param a - Angle in radians
   */
  static rotateZ(v, a) {
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    return { x: v.x * cos - v.y * sin, y: v.y * cos + v.x * sin, z: v.z };
  }
};

// ../../node_modules/@minecraft/math/lib/src/general/colorUtils.js
var Colors = {
  Black: { red: 29 / 255, green: 29 / 255, blue: 33 / 255, alpha: 1 },
  Blue: { red: 60 / 255, green: 68 / 255, blue: 170 / 255, alpha: 1 },
  Brown: { red: 131 / 255, green: 84 / 255, blue: 50 / 255, alpha: 1 },
  Cyan: { red: 22 / 255, green: 156 / 255, blue: 156 / 255, alpha: 1 },
  Gray: { red: 71 / 255, green: 79 / 255, blue: 82 / 255, alpha: 1 },
  Green: { red: 94 / 255, green: 124 / 255, blue: 22 / 255, alpha: 1 },
  LightBlue: { red: 58 / 255, green: 179 / 255, blue: 218 / 255, alpha: 1 },
  Lime: { red: 128 / 255, green: 199 / 255, blue: 31 / 255, alpha: 1 },
  Magenta: { red: 199 / 255, green: 78 / 255, blue: 189 / 255, alpha: 1 },
  Orange: { red: 249 / 255, green: 128 / 255, blue: 29 / 255, alpha: 1 },
  Pink: { red: 243 / 255, green: 139 / 255, blue: 170 / 255, alpha: 1 },
  Purple: { red: 137 / 255, green: 50 / 255, blue: 184 / 255, alpha: 1 },
  Red: { red: 176 / 255, green: 46 / 255, blue: 38 / 255, alpha: 1 },
  Silver: { red: 157 / 255, green: 157 / 255, blue: 151 / 255, alpha: 1 },
  White: { red: 240 / 255, green: 240 / 255, blue: 240 / 255, alpha: 1 },
  Yellow: { red: 254 / 255, green: 216 / 255, blue: 61 / 255, alpha: 1 },
  PureWhite: { red: 1, green: 1, blue: 1, alpha: 1 },
  PureBlack: { red: 0, green: 0, blue: 0, alpha: 1 },
  PureRed: { red: 1, green: 0, blue: 0, alpha: 1 },
  PureGreen: { red: 0, green: 1, blue: 0, alpha: 1 },
  PureBlue: { red: 0, green: 0, blue: 1, alpha: 1 },
  Transparent: { red: 0, green: 0, blue: 0, alpha: 0 }
};

// ../../node_modules/@minecraft/math/lib/src/aabb/coreHelpers.js
import { BlockVolume } from "@minecraft/server";

// data/modules/spline_network/spline_network.ts
import { MolangVariableMap, system as system3, world as world3 } from "@minecraft/server";

// ../../node_modules/@minecraft/vanilla-data/lib/index.js
var MinecraftBiomeTypes = ((MinecraftBiomeTypes2) => {
  MinecraftBiomeTypes2["BambooJungle"] = "minecraft:bamboo_jungle";
  MinecraftBiomeTypes2["BambooJungleHills"] = "minecraft:bamboo_jungle_hills";
  MinecraftBiomeTypes2["BasaltDeltas"] = "minecraft:basalt_deltas";
  MinecraftBiomeTypes2["Beach"] = "minecraft:beach";
  MinecraftBiomeTypes2["BirchForest"] = "minecraft:birch_forest";
  MinecraftBiomeTypes2["BirchForestHills"] = "minecraft:birch_forest_hills";
  MinecraftBiomeTypes2["BirchForestHillsMutated"] = "minecraft:birch_forest_hills_mutated";
  MinecraftBiomeTypes2["BirchForestMutated"] = "minecraft:birch_forest_mutated";
  MinecraftBiomeTypes2["CherryGrove"] = "minecraft:cherry_grove";
  MinecraftBiomeTypes2["ColdBeach"] = "minecraft:cold_beach";
  MinecraftBiomeTypes2["ColdOcean"] = "minecraft:cold_ocean";
  MinecraftBiomeTypes2["ColdTaiga"] = "minecraft:cold_taiga";
  MinecraftBiomeTypes2["ColdTaigaHills"] = "minecraft:cold_taiga_hills";
  MinecraftBiomeTypes2["ColdTaigaMutated"] = "minecraft:cold_taiga_mutated";
  MinecraftBiomeTypes2["CrimsonForest"] = "minecraft:crimson_forest";
  MinecraftBiomeTypes2["DeepColdOcean"] = "minecraft:deep_cold_ocean";
  MinecraftBiomeTypes2["DeepDark"] = "minecraft:deep_dark";
  MinecraftBiomeTypes2["DeepFrozenOcean"] = "minecraft:deep_frozen_ocean";
  MinecraftBiomeTypes2["DeepLukewarmOcean"] = "minecraft:deep_lukewarm_ocean";
  MinecraftBiomeTypes2["DeepOcean"] = "minecraft:deep_ocean";
  MinecraftBiomeTypes2["DeepWarmOcean"] = "minecraft:deep_warm_ocean";
  MinecraftBiomeTypes2["Desert"] = "minecraft:desert";
  MinecraftBiomeTypes2["DesertHills"] = "minecraft:desert_hills";
  MinecraftBiomeTypes2["DesertMutated"] = "minecraft:desert_mutated";
  MinecraftBiomeTypes2["DripstoneCaves"] = "minecraft:dripstone_caves";
  MinecraftBiomeTypes2["ExtremeHills"] = "minecraft:extreme_hills";
  MinecraftBiomeTypes2["ExtremeHillsEdge"] = "minecraft:extreme_hills_edge";
  MinecraftBiomeTypes2["ExtremeHillsMutated"] = "minecraft:extreme_hills_mutated";
  MinecraftBiomeTypes2["ExtremeHillsPlusTrees"] = "minecraft:extreme_hills_plus_trees";
  MinecraftBiomeTypes2["ExtremeHillsPlusTreesMutated"] = "minecraft:extreme_hills_plus_trees_mutated";
  MinecraftBiomeTypes2["FlowerForest"] = "minecraft:flower_forest";
  MinecraftBiomeTypes2["Forest"] = "minecraft:forest";
  MinecraftBiomeTypes2["ForestHills"] = "minecraft:forest_hills";
  MinecraftBiomeTypes2["FrozenOcean"] = "minecraft:frozen_ocean";
  MinecraftBiomeTypes2["FrozenPeaks"] = "minecraft:frozen_peaks";
  MinecraftBiomeTypes2["FrozenRiver"] = "minecraft:frozen_river";
  MinecraftBiomeTypes2["Grove"] = "minecraft:grove";
  MinecraftBiomeTypes2["Hell"] = "minecraft:hell";
  MinecraftBiomeTypes2["IceMountains"] = "minecraft:ice_mountains";
  MinecraftBiomeTypes2["IcePlains"] = "minecraft:ice_plains";
  MinecraftBiomeTypes2["IcePlainsSpikes"] = "minecraft:ice_plains_spikes";
  MinecraftBiomeTypes2["JaggedPeaks"] = "minecraft:jagged_peaks";
  MinecraftBiomeTypes2["Jungle"] = "minecraft:jungle";
  MinecraftBiomeTypes2["JungleEdge"] = "minecraft:jungle_edge";
  MinecraftBiomeTypes2["JungleEdgeMutated"] = "minecraft:jungle_edge_mutated";
  MinecraftBiomeTypes2["JungleHills"] = "minecraft:jungle_hills";
  MinecraftBiomeTypes2["JungleMutated"] = "minecraft:jungle_mutated";
  MinecraftBiomeTypes2["LegacyFrozenOcean"] = "minecraft:legacy_frozen_ocean";
  MinecraftBiomeTypes2["LukewarmOcean"] = "minecraft:lukewarm_ocean";
  MinecraftBiomeTypes2["LushCaves"] = "minecraft:lush_caves";
  MinecraftBiomeTypes2["MangroveSwamp"] = "minecraft:mangrove_swamp";
  MinecraftBiomeTypes2["Meadow"] = "minecraft:meadow";
  MinecraftBiomeTypes2["MegaTaiga"] = "minecraft:mega_taiga";
  MinecraftBiomeTypes2["MegaTaigaHills"] = "minecraft:mega_taiga_hills";
  MinecraftBiomeTypes2["Mesa"] = "minecraft:mesa";
  MinecraftBiomeTypes2["MesaBryce"] = "minecraft:mesa_bryce";
  MinecraftBiomeTypes2["MesaPlateau"] = "minecraft:mesa_plateau";
  MinecraftBiomeTypes2["MesaPlateauMutated"] = "minecraft:mesa_plateau_mutated";
  MinecraftBiomeTypes2["MesaPlateauStone"] = "minecraft:mesa_plateau_stone";
  MinecraftBiomeTypes2["MesaPlateauStoneMutated"] = "minecraft:mesa_plateau_stone_mutated";
  MinecraftBiomeTypes2["MushroomIsland"] = "minecraft:mushroom_island";
  MinecraftBiomeTypes2["MushroomIslandShore"] = "minecraft:mushroom_island_shore";
  MinecraftBiomeTypes2["Ocean"] = "minecraft:ocean";
  MinecraftBiomeTypes2["PaleGarden"] = "minecraft:pale_garden";
  MinecraftBiomeTypes2["Plains"] = "minecraft:plains";
  MinecraftBiomeTypes2["RedwoodTaigaHillsMutated"] = "minecraft:redwood_taiga_hills_mutated";
  MinecraftBiomeTypes2["RedwoodTaigaMutated"] = "minecraft:redwood_taiga_mutated";
  MinecraftBiomeTypes2["River"] = "minecraft:river";
  MinecraftBiomeTypes2["RoofedForest"] = "minecraft:roofed_forest";
  MinecraftBiomeTypes2["RoofedForestMutated"] = "minecraft:roofed_forest_mutated";
  MinecraftBiomeTypes2["Savanna"] = "minecraft:savanna";
  MinecraftBiomeTypes2["SavannaMutated"] = "minecraft:savanna_mutated";
  MinecraftBiomeTypes2["SavannaPlateau"] = "minecraft:savanna_plateau";
  MinecraftBiomeTypes2["SavannaPlateauMutated"] = "minecraft:savanna_plateau_mutated";
  MinecraftBiomeTypes2["SnowySlopes"] = "minecraft:snowy_slopes";
  MinecraftBiomeTypes2["SoulsandValley"] = "minecraft:soulsand_valley";
  MinecraftBiomeTypes2["StoneBeach"] = "minecraft:stone_beach";
  MinecraftBiomeTypes2["StonyPeaks"] = "minecraft:stony_peaks";
  MinecraftBiomeTypes2["SulfurCaves"] = "minecraft:sulfur_caves";
  MinecraftBiomeTypes2["SunflowerPlains"] = "minecraft:sunflower_plains";
  MinecraftBiomeTypes2["Swampland"] = "minecraft:swampland";
  MinecraftBiomeTypes2["SwamplandMutated"] = "minecraft:swampland_mutated";
  MinecraftBiomeTypes2["Taiga"] = "minecraft:taiga";
  MinecraftBiomeTypes2["TaigaHills"] = "minecraft:taiga_hills";
  MinecraftBiomeTypes2["TaigaMutated"] = "minecraft:taiga_mutated";
  MinecraftBiomeTypes2["TheEnd"] = "minecraft:the_end";
  MinecraftBiomeTypes2["WarmOcean"] = "minecraft:warm_ocean";
  MinecraftBiomeTypes2["WarpedForest"] = "minecraft:warped_forest";
  return MinecraftBiomeTypes2;
})(MinecraftBiomeTypes || {});
var MinecraftBlockTypes = ((MinecraftBlockTypes2) => {
  MinecraftBlockTypes2["AcaciaButton"] = "minecraft:acacia_button";
  MinecraftBlockTypes2["AcaciaDoor"] = "minecraft:acacia_door";
  MinecraftBlockTypes2["AcaciaDoubleSlab"] = "minecraft:acacia_double_slab";
  MinecraftBlockTypes2["AcaciaFence"] = "minecraft:acacia_fence";
  MinecraftBlockTypes2["AcaciaFenceGate"] = "minecraft:acacia_fence_gate";
  MinecraftBlockTypes2["AcaciaHangingSign"] = "minecraft:acacia_hanging_sign";
  MinecraftBlockTypes2["AcaciaLeaves"] = "minecraft:acacia_leaves";
  MinecraftBlockTypes2["AcaciaLog"] = "minecraft:acacia_log";
  MinecraftBlockTypes2["AcaciaPlanks"] = "minecraft:acacia_planks";
  MinecraftBlockTypes2["AcaciaPressurePlate"] = "minecraft:acacia_pressure_plate";
  MinecraftBlockTypes2["AcaciaSapling"] = "minecraft:acacia_sapling";
  MinecraftBlockTypes2["AcaciaShelf"] = "minecraft:acacia_shelf";
  MinecraftBlockTypes2["AcaciaSlab"] = "minecraft:acacia_slab";
  MinecraftBlockTypes2["AcaciaStairs"] = "minecraft:acacia_stairs";
  MinecraftBlockTypes2["AcaciaStandingSign"] = "minecraft:acacia_standing_sign";
  MinecraftBlockTypes2["AcaciaTrapdoor"] = "minecraft:acacia_trapdoor";
  MinecraftBlockTypes2["AcaciaWallSign"] = "minecraft:acacia_wall_sign";
  MinecraftBlockTypes2["AcaciaWood"] = "minecraft:acacia_wood";
  MinecraftBlockTypes2["ActivatorRail"] = "minecraft:activator_rail";
  MinecraftBlockTypes2["Air"] = "minecraft:air";
  MinecraftBlockTypes2["Allium"] = "minecraft:allium";
  MinecraftBlockTypes2["Allow"] = "minecraft:allow";
  MinecraftBlockTypes2["AmethystBlock"] = "minecraft:amethyst_block";
  MinecraftBlockTypes2["AmethystCluster"] = "minecraft:amethyst_cluster";
  MinecraftBlockTypes2["AncientDebris"] = "minecraft:ancient_debris";
  MinecraftBlockTypes2["Andesite"] = "minecraft:andesite";
  MinecraftBlockTypes2["AndesiteDoubleSlab"] = "minecraft:andesite_double_slab";
  MinecraftBlockTypes2["AndesiteSlab"] = "minecraft:andesite_slab";
  MinecraftBlockTypes2["AndesiteStairs"] = "minecraft:andesite_stairs";
  MinecraftBlockTypes2["AndesiteWall"] = "minecraft:andesite_wall";
  MinecraftBlockTypes2["Anvil"] = "minecraft:anvil";
  MinecraftBlockTypes2["Azalea"] = "minecraft:azalea";
  MinecraftBlockTypes2["AzaleaLeaves"] = "minecraft:azalea_leaves";
  MinecraftBlockTypes2["AzaleaLeavesFlowered"] = "minecraft:azalea_leaves_flowered";
  MinecraftBlockTypes2["AzureBluet"] = "minecraft:azure_bluet";
  MinecraftBlockTypes2["Bamboo"] = "minecraft:bamboo";
  MinecraftBlockTypes2["BambooBlock"] = "minecraft:bamboo_block";
  MinecraftBlockTypes2["BambooButton"] = "minecraft:bamboo_button";
  MinecraftBlockTypes2["BambooDoor"] = "minecraft:bamboo_door";
  MinecraftBlockTypes2["BambooDoubleSlab"] = "minecraft:bamboo_double_slab";
  MinecraftBlockTypes2["BambooFence"] = "minecraft:bamboo_fence";
  MinecraftBlockTypes2["BambooFenceGate"] = "minecraft:bamboo_fence_gate";
  MinecraftBlockTypes2["BambooHangingSign"] = "minecraft:bamboo_hanging_sign";
  MinecraftBlockTypes2["BambooMosaic"] = "minecraft:bamboo_mosaic";
  MinecraftBlockTypes2["BambooMosaicDoubleSlab"] = "minecraft:bamboo_mosaic_double_slab";
  MinecraftBlockTypes2["BambooMosaicSlab"] = "minecraft:bamboo_mosaic_slab";
  MinecraftBlockTypes2["BambooMosaicStairs"] = "minecraft:bamboo_mosaic_stairs";
  MinecraftBlockTypes2["BambooPlanks"] = "minecraft:bamboo_planks";
  MinecraftBlockTypes2["BambooPressurePlate"] = "minecraft:bamboo_pressure_plate";
  MinecraftBlockTypes2["BambooSapling"] = "minecraft:bamboo_sapling";
  MinecraftBlockTypes2["BambooShelf"] = "minecraft:bamboo_shelf";
  MinecraftBlockTypes2["BambooSlab"] = "minecraft:bamboo_slab";
  MinecraftBlockTypes2["BambooStairs"] = "minecraft:bamboo_stairs";
  MinecraftBlockTypes2["BambooStandingSign"] = "minecraft:bamboo_standing_sign";
  MinecraftBlockTypes2["BambooTrapdoor"] = "minecraft:bamboo_trapdoor";
  MinecraftBlockTypes2["BambooWallSign"] = "minecraft:bamboo_wall_sign";
  MinecraftBlockTypes2["Barrel"] = "minecraft:barrel";
  MinecraftBlockTypes2["Barrier"] = "minecraft:barrier";
  MinecraftBlockTypes2["Basalt"] = "minecraft:basalt";
  MinecraftBlockTypes2["Beacon"] = "minecraft:beacon";
  MinecraftBlockTypes2["Bed"] = "minecraft:bed";
  MinecraftBlockTypes2["Bedrock"] = "minecraft:bedrock";
  MinecraftBlockTypes2["BeeNest"] = "minecraft:bee_nest";
  MinecraftBlockTypes2["Beehive"] = "minecraft:beehive";
  MinecraftBlockTypes2["Beetroot"] = "minecraft:beetroot";
  MinecraftBlockTypes2["Bell"] = "minecraft:bell";
  MinecraftBlockTypes2["BigDripleaf"] = "minecraft:big_dripleaf";
  MinecraftBlockTypes2["BirchButton"] = "minecraft:birch_button";
  MinecraftBlockTypes2["BirchDoor"] = "minecraft:birch_door";
  MinecraftBlockTypes2["BirchDoubleSlab"] = "minecraft:birch_double_slab";
  MinecraftBlockTypes2["BirchFence"] = "minecraft:birch_fence";
  MinecraftBlockTypes2["BirchFenceGate"] = "minecraft:birch_fence_gate";
  MinecraftBlockTypes2["BirchHangingSign"] = "minecraft:birch_hanging_sign";
  MinecraftBlockTypes2["BirchLeaves"] = "minecraft:birch_leaves";
  MinecraftBlockTypes2["BirchLog"] = "minecraft:birch_log";
  MinecraftBlockTypes2["BirchPlanks"] = "minecraft:birch_planks";
  MinecraftBlockTypes2["BirchPressurePlate"] = "minecraft:birch_pressure_plate";
  MinecraftBlockTypes2["BirchSapling"] = "minecraft:birch_sapling";
  MinecraftBlockTypes2["BirchShelf"] = "minecraft:birch_shelf";
  MinecraftBlockTypes2["BirchSlab"] = "minecraft:birch_slab";
  MinecraftBlockTypes2["BirchStairs"] = "minecraft:birch_stairs";
  MinecraftBlockTypes2["BirchStandingSign"] = "minecraft:birch_standing_sign";
  MinecraftBlockTypes2["BirchTrapdoor"] = "minecraft:birch_trapdoor";
  MinecraftBlockTypes2["BirchWallSign"] = "minecraft:birch_wall_sign";
  MinecraftBlockTypes2["BirchWood"] = "minecraft:birch_wood";
  MinecraftBlockTypes2["BlackCandle"] = "minecraft:black_candle";
  MinecraftBlockTypes2["BlackCandleCake"] = "minecraft:black_candle_cake";
  MinecraftBlockTypes2["BlackCarpet"] = "minecraft:black_carpet";
  MinecraftBlockTypes2["BlackConcrete"] = "minecraft:black_concrete";
  MinecraftBlockTypes2["BlackConcretePowder"] = "minecraft:black_concrete_powder";
  MinecraftBlockTypes2["BlackGlazedTerracotta"] = "minecraft:black_glazed_terracotta";
  MinecraftBlockTypes2["BlackShulkerBox"] = "minecraft:black_shulker_box";
  MinecraftBlockTypes2["BlackStainedGlass"] = "minecraft:black_stained_glass";
  MinecraftBlockTypes2["BlackStainedGlassPane"] = "minecraft:black_stained_glass_pane";
  MinecraftBlockTypes2["BlackTerracotta"] = "minecraft:black_terracotta";
  MinecraftBlockTypes2["BlackWool"] = "minecraft:black_wool";
  MinecraftBlockTypes2["Blackstone"] = "minecraft:blackstone";
  MinecraftBlockTypes2["BlackstoneDoubleSlab"] = "minecraft:blackstone_double_slab";
  MinecraftBlockTypes2["BlackstoneSlab"] = "minecraft:blackstone_slab";
  MinecraftBlockTypes2["BlackstoneStairs"] = "minecraft:blackstone_stairs";
  MinecraftBlockTypes2["BlackstoneWall"] = "minecraft:blackstone_wall";
  MinecraftBlockTypes2["BlastFurnace"] = "minecraft:blast_furnace";
  MinecraftBlockTypes2["BlueCandle"] = "minecraft:blue_candle";
  MinecraftBlockTypes2["BlueCandleCake"] = "minecraft:blue_candle_cake";
  MinecraftBlockTypes2["BlueCarpet"] = "minecraft:blue_carpet";
  MinecraftBlockTypes2["BlueConcrete"] = "minecraft:blue_concrete";
  MinecraftBlockTypes2["BlueConcretePowder"] = "minecraft:blue_concrete_powder";
  MinecraftBlockTypes2["BlueGlazedTerracotta"] = "minecraft:blue_glazed_terracotta";
  MinecraftBlockTypes2["BlueIce"] = "minecraft:blue_ice";
  MinecraftBlockTypes2["BlueOrchid"] = "minecraft:blue_orchid";
  MinecraftBlockTypes2["BlueShulkerBox"] = "minecraft:blue_shulker_box";
  MinecraftBlockTypes2["BlueStainedGlass"] = "minecraft:blue_stained_glass";
  MinecraftBlockTypes2["BlueStainedGlassPane"] = "minecraft:blue_stained_glass_pane";
  MinecraftBlockTypes2["BlueTerracotta"] = "minecraft:blue_terracotta";
  MinecraftBlockTypes2["BlueWool"] = "minecraft:blue_wool";
  MinecraftBlockTypes2["BoneBlock"] = "minecraft:bone_block";
  MinecraftBlockTypes2["Bookshelf"] = "minecraft:bookshelf";
  MinecraftBlockTypes2["BorderBlock"] = "minecraft:border_block";
  MinecraftBlockTypes2["BrainCoral"] = "minecraft:brain_coral";
  MinecraftBlockTypes2["BrainCoralBlock"] = "minecraft:brain_coral_block";
  MinecraftBlockTypes2["BrainCoralFan"] = "minecraft:brain_coral_fan";
  MinecraftBlockTypes2["BrainCoralWallFan"] = "minecraft:brain_coral_wall_fan";
  MinecraftBlockTypes2["BrewingStand"] = "minecraft:brewing_stand";
  MinecraftBlockTypes2["BrickBlock"] = "minecraft:brick_block";
  MinecraftBlockTypes2["BrickDoubleSlab"] = "minecraft:brick_double_slab";
  MinecraftBlockTypes2["BrickSlab"] = "minecraft:brick_slab";
  MinecraftBlockTypes2["BrickStairs"] = "minecraft:brick_stairs";
  MinecraftBlockTypes2["BrickWall"] = "minecraft:brick_wall";
  MinecraftBlockTypes2["BrownCandle"] = "minecraft:brown_candle";
  MinecraftBlockTypes2["BrownCandleCake"] = "minecraft:brown_candle_cake";
  MinecraftBlockTypes2["BrownCarpet"] = "minecraft:brown_carpet";
  MinecraftBlockTypes2["BrownConcrete"] = "minecraft:brown_concrete";
  MinecraftBlockTypes2["BrownConcretePowder"] = "minecraft:brown_concrete_powder";
  MinecraftBlockTypes2["BrownGlazedTerracotta"] = "minecraft:brown_glazed_terracotta";
  MinecraftBlockTypes2["BrownMushroom"] = "minecraft:brown_mushroom";
  MinecraftBlockTypes2["BrownMushroomBlock"] = "minecraft:brown_mushroom_block";
  MinecraftBlockTypes2["BrownShulkerBox"] = "minecraft:brown_shulker_box";
  MinecraftBlockTypes2["BrownStainedGlass"] = "minecraft:brown_stained_glass";
  MinecraftBlockTypes2["BrownStainedGlassPane"] = "minecraft:brown_stained_glass_pane";
  MinecraftBlockTypes2["BrownTerracotta"] = "minecraft:brown_terracotta";
  MinecraftBlockTypes2["BrownWool"] = "minecraft:brown_wool";
  MinecraftBlockTypes2["BubbleColumn"] = "minecraft:bubble_column";
  MinecraftBlockTypes2["BubbleCoral"] = "minecraft:bubble_coral";
  MinecraftBlockTypes2["BubbleCoralBlock"] = "minecraft:bubble_coral_block";
  MinecraftBlockTypes2["BubbleCoralFan"] = "minecraft:bubble_coral_fan";
  MinecraftBlockTypes2["BubbleCoralWallFan"] = "minecraft:bubble_coral_wall_fan";
  MinecraftBlockTypes2["BuddingAmethyst"] = "minecraft:budding_amethyst";
  MinecraftBlockTypes2["Bush"] = "minecraft:bush";
  MinecraftBlockTypes2["Cactus"] = "minecraft:cactus";
  MinecraftBlockTypes2["CactusFlower"] = "minecraft:cactus_flower";
  MinecraftBlockTypes2["Cake"] = "minecraft:cake";
  MinecraftBlockTypes2["Calcite"] = "minecraft:calcite";
  MinecraftBlockTypes2["CalibratedSculkSensor"] = "minecraft:calibrated_sculk_sensor";
  MinecraftBlockTypes2["Camera"] = "minecraft:camera";
  MinecraftBlockTypes2["Campfire"] = "minecraft:campfire";
  MinecraftBlockTypes2["Candle"] = "minecraft:candle";
  MinecraftBlockTypes2["CandleCake"] = "minecraft:candle_cake";
  MinecraftBlockTypes2["Carrots"] = "minecraft:carrots";
  MinecraftBlockTypes2["CartographyTable"] = "minecraft:cartography_table";
  MinecraftBlockTypes2["CarvedPumpkin"] = "minecraft:carved_pumpkin";
  MinecraftBlockTypes2["Cauldron"] = "minecraft:cauldron";
  MinecraftBlockTypes2["CaveVines"] = "minecraft:cave_vines";
  MinecraftBlockTypes2["CaveVinesBodyWithBerries"] = "minecraft:cave_vines_body_with_berries";
  MinecraftBlockTypes2["CaveVinesHeadWithBerries"] = "minecraft:cave_vines_head_with_berries";
  MinecraftBlockTypes2["ChainCommandBlock"] = "minecraft:chain_command_block";
  MinecraftBlockTypes2["ChemicalHeat"] = "minecraft:chemical_heat";
  MinecraftBlockTypes2["CherryButton"] = "minecraft:cherry_button";
  MinecraftBlockTypes2["CherryDoor"] = "minecraft:cherry_door";
  MinecraftBlockTypes2["CherryDoubleSlab"] = "minecraft:cherry_double_slab";
  MinecraftBlockTypes2["CherryFence"] = "minecraft:cherry_fence";
  MinecraftBlockTypes2["CherryFenceGate"] = "minecraft:cherry_fence_gate";
  MinecraftBlockTypes2["CherryHangingSign"] = "minecraft:cherry_hanging_sign";
  MinecraftBlockTypes2["CherryLeaves"] = "minecraft:cherry_leaves";
  MinecraftBlockTypes2["CherryLog"] = "minecraft:cherry_log";
  MinecraftBlockTypes2["CherryPlanks"] = "minecraft:cherry_planks";
  MinecraftBlockTypes2["CherryPressurePlate"] = "minecraft:cherry_pressure_plate";
  MinecraftBlockTypes2["CherrySapling"] = "minecraft:cherry_sapling";
  MinecraftBlockTypes2["CherryShelf"] = "minecraft:cherry_shelf";
  MinecraftBlockTypes2["CherrySlab"] = "minecraft:cherry_slab";
  MinecraftBlockTypes2["CherryStairs"] = "minecraft:cherry_stairs";
  MinecraftBlockTypes2["CherryStandingSign"] = "minecraft:cherry_standing_sign";
  MinecraftBlockTypes2["CherryTrapdoor"] = "minecraft:cherry_trapdoor";
  MinecraftBlockTypes2["CherryWallSign"] = "minecraft:cherry_wall_sign";
  MinecraftBlockTypes2["CherryWood"] = "minecraft:cherry_wood";
  MinecraftBlockTypes2["Chest"] = "minecraft:chest";
  MinecraftBlockTypes2["ChippedAnvil"] = "minecraft:chipped_anvil";
  MinecraftBlockTypes2["ChiseledBookshelf"] = "minecraft:chiseled_bookshelf";
  MinecraftBlockTypes2["ChiseledCinnabar"] = "minecraft:chiseled_cinnabar";
  MinecraftBlockTypes2["ChiseledCopper"] = "minecraft:chiseled_copper";
  MinecraftBlockTypes2["ChiseledDeepslate"] = "minecraft:chiseled_deepslate";
  MinecraftBlockTypes2["ChiseledNetherBricks"] = "minecraft:chiseled_nether_bricks";
  MinecraftBlockTypes2["ChiseledPolishedBlackstone"] = "minecraft:chiseled_polished_blackstone";
  MinecraftBlockTypes2["ChiseledQuartzBlock"] = "minecraft:chiseled_quartz_block";
  MinecraftBlockTypes2["ChiseledRedSandstone"] = "minecraft:chiseled_red_sandstone";
  MinecraftBlockTypes2["ChiseledResinBricks"] = "minecraft:chiseled_resin_bricks";
  MinecraftBlockTypes2["ChiseledSandstone"] = "minecraft:chiseled_sandstone";
  MinecraftBlockTypes2["ChiseledStoneBricks"] = "minecraft:chiseled_stone_bricks";
  MinecraftBlockTypes2["ChiseledSulfur"] = "minecraft:chiseled_sulfur";
  MinecraftBlockTypes2["ChiseledTuff"] = "minecraft:chiseled_tuff";
  MinecraftBlockTypes2["ChiseledTuffBricks"] = "minecraft:chiseled_tuff_bricks";
  MinecraftBlockTypes2["ChorusFlower"] = "minecraft:chorus_flower";
  MinecraftBlockTypes2["ChorusPlant"] = "minecraft:chorus_plant";
  MinecraftBlockTypes2["Cinnabar"] = "minecraft:cinnabar";
  MinecraftBlockTypes2["CinnabarBrickDoubleSlab"] = "minecraft:cinnabar_brick_double_slab";
  MinecraftBlockTypes2["CinnabarBrickSlab"] = "minecraft:cinnabar_brick_slab";
  MinecraftBlockTypes2["CinnabarBrickStairs"] = "minecraft:cinnabar_brick_stairs";
  MinecraftBlockTypes2["CinnabarBrickWall"] = "minecraft:cinnabar_brick_wall";
  MinecraftBlockTypes2["CinnabarBricks"] = "minecraft:cinnabar_bricks";
  MinecraftBlockTypes2["CinnabarDoubleSlab"] = "minecraft:cinnabar_double_slab";
  MinecraftBlockTypes2["CinnabarSlab"] = "minecraft:cinnabar_slab";
  MinecraftBlockTypes2["CinnabarStairs"] = "minecraft:cinnabar_stairs";
  MinecraftBlockTypes2["CinnabarWall"] = "minecraft:cinnabar_wall";
  MinecraftBlockTypes2["Clay"] = "minecraft:clay";
  MinecraftBlockTypes2["ClosedEyeblossom"] = "minecraft:closed_eyeblossom";
  MinecraftBlockTypes2["CoalBlock"] = "minecraft:coal_block";
  MinecraftBlockTypes2["CoalOre"] = "minecraft:coal_ore";
  MinecraftBlockTypes2["CoarseDirt"] = "minecraft:coarse_dirt";
  MinecraftBlockTypes2["CobbledDeepslate"] = "minecraft:cobbled_deepslate";
  MinecraftBlockTypes2["CobbledDeepslateDoubleSlab"] = "minecraft:cobbled_deepslate_double_slab";
  MinecraftBlockTypes2["CobbledDeepslateSlab"] = "minecraft:cobbled_deepslate_slab";
  MinecraftBlockTypes2["CobbledDeepslateStairs"] = "minecraft:cobbled_deepslate_stairs";
  MinecraftBlockTypes2["CobbledDeepslateWall"] = "minecraft:cobbled_deepslate_wall";
  MinecraftBlockTypes2["Cobblestone"] = "minecraft:cobblestone";
  MinecraftBlockTypes2["CobblestoneDoubleSlab"] = "minecraft:cobblestone_double_slab";
  MinecraftBlockTypes2["CobblestoneSlab"] = "minecraft:cobblestone_slab";
  MinecraftBlockTypes2["CobblestoneWall"] = "minecraft:cobblestone_wall";
  MinecraftBlockTypes2["Cocoa"] = "minecraft:cocoa";
  MinecraftBlockTypes2["ColoredTorchBlue"] = "minecraft:colored_torch_blue";
  MinecraftBlockTypes2["ColoredTorchGreen"] = "minecraft:colored_torch_green";
  MinecraftBlockTypes2["ColoredTorchPurple"] = "minecraft:colored_torch_purple";
  MinecraftBlockTypes2["ColoredTorchRed"] = "minecraft:colored_torch_red";
  MinecraftBlockTypes2["CommandBlock"] = "minecraft:command_block";
  MinecraftBlockTypes2["Composter"] = "minecraft:composter";
  MinecraftBlockTypes2["CompoundCreator"] = "minecraft:compound_creator";
  MinecraftBlockTypes2["Conduit"] = "minecraft:conduit";
  MinecraftBlockTypes2["CopperBars"] = "minecraft:copper_bars";
  MinecraftBlockTypes2["CopperBlock"] = "minecraft:copper_block";
  MinecraftBlockTypes2["CopperBulb"] = "minecraft:copper_bulb";
  MinecraftBlockTypes2["CopperChain"] = "minecraft:copper_chain";
  MinecraftBlockTypes2["CopperChest"] = "minecraft:copper_chest";
  MinecraftBlockTypes2["CopperDoor"] = "minecraft:copper_door";
  MinecraftBlockTypes2["CopperGolemStatue"] = "minecraft:copper_golem_statue";
  MinecraftBlockTypes2["CopperGrate"] = "minecraft:copper_grate";
  MinecraftBlockTypes2["CopperLantern"] = "minecraft:copper_lantern";
  MinecraftBlockTypes2["CopperOre"] = "minecraft:copper_ore";
  MinecraftBlockTypes2["CopperTorch"] = "minecraft:copper_torch";
  MinecraftBlockTypes2["CopperTrapdoor"] = "minecraft:copper_trapdoor";
  MinecraftBlockTypes2["Cornflower"] = "minecraft:cornflower";
  MinecraftBlockTypes2["CrackedDeepslateBricks"] = "minecraft:cracked_deepslate_bricks";
  MinecraftBlockTypes2["CrackedDeepslateTiles"] = "minecraft:cracked_deepslate_tiles";
  MinecraftBlockTypes2["CrackedNetherBricks"] = "minecraft:cracked_nether_bricks";
  MinecraftBlockTypes2["CrackedPolishedBlackstoneBricks"] = "minecraft:cracked_polished_blackstone_bricks";
  MinecraftBlockTypes2["CrackedStoneBricks"] = "minecraft:cracked_stone_bricks";
  MinecraftBlockTypes2["Crafter"] = "minecraft:crafter";
  MinecraftBlockTypes2["CraftingTable"] = "minecraft:crafting_table";
  MinecraftBlockTypes2["CreakingHeart"] = "minecraft:creaking_heart";
  MinecraftBlockTypes2["CreeperHead"] = "minecraft:creeper_head";
  MinecraftBlockTypes2["CrimsonButton"] = "minecraft:crimson_button";
  MinecraftBlockTypes2["CrimsonDoor"] = "minecraft:crimson_door";
  MinecraftBlockTypes2["CrimsonDoubleSlab"] = "minecraft:crimson_double_slab";
  MinecraftBlockTypes2["CrimsonFence"] = "minecraft:crimson_fence";
  MinecraftBlockTypes2["CrimsonFenceGate"] = "minecraft:crimson_fence_gate";
  MinecraftBlockTypes2["CrimsonFungus"] = "minecraft:crimson_fungus";
  MinecraftBlockTypes2["CrimsonHangingSign"] = "minecraft:crimson_hanging_sign";
  MinecraftBlockTypes2["CrimsonHyphae"] = "minecraft:crimson_hyphae";
  MinecraftBlockTypes2["CrimsonNylium"] = "minecraft:crimson_nylium";
  MinecraftBlockTypes2["CrimsonPlanks"] = "minecraft:crimson_planks";
  MinecraftBlockTypes2["CrimsonPressurePlate"] = "minecraft:crimson_pressure_plate";
  MinecraftBlockTypes2["CrimsonRoots"] = "minecraft:crimson_roots";
  MinecraftBlockTypes2["CrimsonShelf"] = "minecraft:crimson_shelf";
  MinecraftBlockTypes2["CrimsonSlab"] = "minecraft:crimson_slab";
  MinecraftBlockTypes2["CrimsonStairs"] = "minecraft:crimson_stairs";
  MinecraftBlockTypes2["CrimsonStandingSign"] = "minecraft:crimson_standing_sign";
  MinecraftBlockTypes2["CrimsonStem"] = "minecraft:crimson_stem";
  MinecraftBlockTypes2["CrimsonTrapdoor"] = "minecraft:crimson_trapdoor";
  MinecraftBlockTypes2["CrimsonWallSign"] = "minecraft:crimson_wall_sign";
  MinecraftBlockTypes2["CryingObsidian"] = "minecraft:crying_obsidian";
  MinecraftBlockTypes2["CutCopper"] = "minecraft:cut_copper";
  MinecraftBlockTypes2["CutCopperSlab"] = "minecraft:cut_copper_slab";
  MinecraftBlockTypes2["CutCopperStairs"] = "minecraft:cut_copper_stairs";
  MinecraftBlockTypes2["CutRedSandstone"] = "minecraft:cut_red_sandstone";
  MinecraftBlockTypes2["CutRedSandstoneDoubleSlab"] = "minecraft:cut_red_sandstone_double_slab";
  MinecraftBlockTypes2["CutRedSandstoneSlab"] = "minecraft:cut_red_sandstone_slab";
  MinecraftBlockTypes2["CutSandstone"] = "minecraft:cut_sandstone";
  MinecraftBlockTypes2["CutSandstoneDoubleSlab"] = "minecraft:cut_sandstone_double_slab";
  MinecraftBlockTypes2["CutSandstoneSlab"] = "minecraft:cut_sandstone_slab";
  MinecraftBlockTypes2["CyanCandle"] = "minecraft:cyan_candle";
  MinecraftBlockTypes2["CyanCandleCake"] = "minecraft:cyan_candle_cake";
  MinecraftBlockTypes2["CyanCarpet"] = "minecraft:cyan_carpet";
  MinecraftBlockTypes2["CyanConcrete"] = "minecraft:cyan_concrete";
  MinecraftBlockTypes2["CyanConcretePowder"] = "minecraft:cyan_concrete_powder";
  MinecraftBlockTypes2["CyanGlazedTerracotta"] = "minecraft:cyan_glazed_terracotta";
  MinecraftBlockTypes2["CyanShulkerBox"] = "minecraft:cyan_shulker_box";
  MinecraftBlockTypes2["CyanStainedGlass"] = "minecraft:cyan_stained_glass";
  MinecraftBlockTypes2["CyanStainedGlassPane"] = "minecraft:cyan_stained_glass_pane";
  MinecraftBlockTypes2["CyanTerracotta"] = "minecraft:cyan_terracotta";
  MinecraftBlockTypes2["CyanWool"] = "minecraft:cyan_wool";
  MinecraftBlockTypes2["DamagedAnvil"] = "minecraft:damaged_anvil";
  MinecraftBlockTypes2["Dandelion"] = "minecraft:dandelion";
  MinecraftBlockTypes2["DarkOakButton"] = "minecraft:dark_oak_button";
  MinecraftBlockTypes2["DarkOakDoor"] = "minecraft:dark_oak_door";
  MinecraftBlockTypes2["DarkOakDoubleSlab"] = "minecraft:dark_oak_double_slab";
  MinecraftBlockTypes2["DarkOakFence"] = "minecraft:dark_oak_fence";
  MinecraftBlockTypes2["DarkOakFenceGate"] = "minecraft:dark_oak_fence_gate";
  MinecraftBlockTypes2["DarkOakHangingSign"] = "minecraft:dark_oak_hanging_sign";
  MinecraftBlockTypes2["DarkOakLeaves"] = "minecraft:dark_oak_leaves";
  MinecraftBlockTypes2["DarkOakLog"] = "minecraft:dark_oak_log";
  MinecraftBlockTypes2["DarkOakPlanks"] = "minecraft:dark_oak_planks";
  MinecraftBlockTypes2["DarkOakPressurePlate"] = "minecraft:dark_oak_pressure_plate";
  MinecraftBlockTypes2["DarkOakSapling"] = "minecraft:dark_oak_sapling";
  MinecraftBlockTypes2["DarkOakShelf"] = "minecraft:dark_oak_shelf";
  MinecraftBlockTypes2["DarkOakSlab"] = "minecraft:dark_oak_slab";
  MinecraftBlockTypes2["DarkOakStairs"] = "minecraft:dark_oak_stairs";
  MinecraftBlockTypes2["DarkOakTrapdoor"] = "minecraft:dark_oak_trapdoor";
  MinecraftBlockTypes2["DarkOakWood"] = "minecraft:dark_oak_wood";
  MinecraftBlockTypes2["DarkPrismarine"] = "minecraft:dark_prismarine";
  MinecraftBlockTypes2["DarkPrismarineDoubleSlab"] = "minecraft:dark_prismarine_double_slab";
  MinecraftBlockTypes2["DarkPrismarineSlab"] = "minecraft:dark_prismarine_slab";
  MinecraftBlockTypes2["DarkPrismarineStairs"] = "minecraft:dark_prismarine_stairs";
  MinecraftBlockTypes2["DarkoakStandingSign"] = "minecraft:darkoak_standing_sign";
  MinecraftBlockTypes2["DarkoakWallSign"] = "minecraft:darkoak_wall_sign";
  MinecraftBlockTypes2["DaylightDetector"] = "minecraft:daylight_detector";
  MinecraftBlockTypes2["DaylightDetectorInverted"] = "minecraft:daylight_detector_inverted";
  MinecraftBlockTypes2["DeadBrainCoral"] = "minecraft:dead_brain_coral";
  MinecraftBlockTypes2["DeadBrainCoralBlock"] = "minecraft:dead_brain_coral_block";
  MinecraftBlockTypes2["DeadBrainCoralFan"] = "minecraft:dead_brain_coral_fan";
  MinecraftBlockTypes2["DeadBrainCoralWallFan"] = "minecraft:dead_brain_coral_wall_fan";
  MinecraftBlockTypes2["DeadBubbleCoral"] = "minecraft:dead_bubble_coral";
  MinecraftBlockTypes2["DeadBubbleCoralBlock"] = "minecraft:dead_bubble_coral_block";
  MinecraftBlockTypes2["DeadBubbleCoralFan"] = "minecraft:dead_bubble_coral_fan";
  MinecraftBlockTypes2["DeadBubbleCoralWallFan"] = "minecraft:dead_bubble_coral_wall_fan";
  MinecraftBlockTypes2["DeadFireCoral"] = "minecraft:dead_fire_coral";
  MinecraftBlockTypes2["DeadFireCoralBlock"] = "minecraft:dead_fire_coral_block";
  MinecraftBlockTypes2["DeadFireCoralFan"] = "minecraft:dead_fire_coral_fan";
  MinecraftBlockTypes2["DeadFireCoralWallFan"] = "minecraft:dead_fire_coral_wall_fan";
  MinecraftBlockTypes2["DeadHornCoral"] = "minecraft:dead_horn_coral";
  MinecraftBlockTypes2["DeadHornCoralBlock"] = "minecraft:dead_horn_coral_block";
  MinecraftBlockTypes2["DeadHornCoralFan"] = "minecraft:dead_horn_coral_fan";
  MinecraftBlockTypes2["DeadHornCoralWallFan"] = "minecraft:dead_horn_coral_wall_fan";
  MinecraftBlockTypes2["DeadTubeCoral"] = "minecraft:dead_tube_coral";
  MinecraftBlockTypes2["DeadTubeCoralBlock"] = "minecraft:dead_tube_coral_block";
  MinecraftBlockTypes2["DeadTubeCoralFan"] = "minecraft:dead_tube_coral_fan";
  MinecraftBlockTypes2["DeadTubeCoralWallFan"] = "minecraft:dead_tube_coral_wall_fan";
  MinecraftBlockTypes2["Deadbush"] = "minecraft:deadbush";
  MinecraftBlockTypes2["DecoratedPot"] = "minecraft:decorated_pot";
  MinecraftBlockTypes2["Deepslate"] = "minecraft:deepslate";
  MinecraftBlockTypes2["DeepslateBrickDoubleSlab"] = "minecraft:deepslate_brick_double_slab";
  MinecraftBlockTypes2["DeepslateBrickSlab"] = "minecraft:deepslate_brick_slab";
  MinecraftBlockTypes2["DeepslateBrickStairs"] = "minecraft:deepslate_brick_stairs";
  MinecraftBlockTypes2["DeepslateBrickWall"] = "minecraft:deepslate_brick_wall";
  MinecraftBlockTypes2["DeepslateBricks"] = "minecraft:deepslate_bricks";
  MinecraftBlockTypes2["DeepslateCoalOre"] = "minecraft:deepslate_coal_ore";
  MinecraftBlockTypes2["DeepslateCopperOre"] = "minecraft:deepslate_copper_ore";
  MinecraftBlockTypes2["DeepslateDiamondOre"] = "minecraft:deepslate_diamond_ore";
  MinecraftBlockTypes2["DeepslateEmeraldOre"] = "minecraft:deepslate_emerald_ore";
  MinecraftBlockTypes2["DeepslateGoldOre"] = "minecraft:deepslate_gold_ore";
  MinecraftBlockTypes2["DeepslateIronOre"] = "minecraft:deepslate_iron_ore";
  MinecraftBlockTypes2["DeepslateLapisOre"] = "minecraft:deepslate_lapis_ore";
  MinecraftBlockTypes2["DeepslateRedstoneOre"] = "minecraft:deepslate_redstone_ore";
  MinecraftBlockTypes2["DeepslateTileDoubleSlab"] = "minecraft:deepslate_tile_double_slab";
  MinecraftBlockTypes2["DeepslateTileSlab"] = "minecraft:deepslate_tile_slab";
  MinecraftBlockTypes2["DeepslateTileStairs"] = "minecraft:deepslate_tile_stairs";
  MinecraftBlockTypes2["DeepslateTileWall"] = "minecraft:deepslate_tile_wall";
  MinecraftBlockTypes2["DeepslateTiles"] = "minecraft:deepslate_tiles";
  MinecraftBlockTypes2["Deny"] = "minecraft:deny";
  MinecraftBlockTypes2["DetectorRail"] = "minecraft:detector_rail";
  MinecraftBlockTypes2["DiamondBlock"] = "minecraft:diamond_block";
  MinecraftBlockTypes2["DiamondOre"] = "minecraft:diamond_ore";
  MinecraftBlockTypes2["Diorite"] = "minecraft:diorite";
  MinecraftBlockTypes2["DioriteDoubleSlab"] = "minecraft:diorite_double_slab";
  MinecraftBlockTypes2["DioriteSlab"] = "minecraft:diorite_slab";
  MinecraftBlockTypes2["DioriteStairs"] = "minecraft:diorite_stairs";
  MinecraftBlockTypes2["DioriteWall"] = "minecraft:diorite_wall";
  MinecraftBlockTypes2["Dirt"] = "minecraft:dirt";
  MinecraftBlockTypes2["DirtWithRoots"] = "minecraft:dirt_with_roots";
  MinecraftBlockTypes2["Dispenser"] = "minecraft:dispenser";
  MinecraftBlockTypes2["DoubleCutCopperSlab"] = "minecraft:double_cut_copper_slab";
  MinecraftBlockTypes2["DragonEgg"] = "minecraft:dragon_egg";
  MinecraftBlockTypes2["DragonHead"] = "minecraft:dragon_head";
  MinecraftBlockTypes2["DriedGhast"] = "minecraft:dried_ghast";
  MinecraftBlockTypes2["DriedKelpBlock"] = "minecraft:dried_kelp_block";
  MinecraftBlockTypes2["DripstoneBlock"] = "minecraft:dripstone_block";
  MinecraftBlockTypes2["Dropper"] = "minecraft:dropper";
  MinecraftBlockTypes2["Element0"] = "minecraft:element_0";
  MinecraftBlockTypes2["Element1"] = "minecraft:element_1";
  MinecraftBlockTypes2["Element10"] = "minecraft:element_10";
  MinecraftBlockTypes2["Element100"] = "minecraft:element_100";
  MinecraftBlockTypes2["Element101"] = "minecraft:element_101";
  MinecraftBlockTypes2["Element102"] = "minecraft:element_102";
  MinecraftBlockTypes2["Element103"] = "minecraft:element_103";
  MinecraftBlockTypes2["Element104"] = "minecraft:element_104";
  MinecraftBlockTypes2["Element105"] = "minecraft:element_105";
  MinecraftBlockTypes2["Element106"] = "minecraft:element_106";
  MinecraftBlockTypes2["Element107"] = "minecraft:element_107";
  MinecraftBlockTypes2["Element108"] = "minecraft:element_108";
  MinecraftBlockTypes2["Element109"] = "minecraft:element_109";
  MinecraftBlockTypes2["Element11"] = "minecraft:element_11";
  MinecraftBlockTypes2["Element110"] = "minecraft:element_110";
  MinecraftBlockTypes2["Element111"] = "minecraft:element_111";
  MinecraftBlockTypes2["Element112"] = "minecraft:element_112";
  MinecraftBlockTypes2["Element113"] = "minecraft:element_113";
  MinecraftBlockTypes2["Element114"] = "minecraft:element_114";
  MinecraftBlockTypes2["Element115"] = "minecraft:element_115";
  MinecraftBlockTypes2["Element116"] = "minecraft:element_116";
  MinecraftBlockTypes2["Element117"] = "minecraft:element_117";
  MinecraftBlockTypes2["Element118"] = "minecraft:element_118";
  MinecraftBlockTypes2["Element12"] = "minecraft:element_12";
  MinecraftBlockTypes2["Element13"] = "minecraft:element_13";
  MinecraftBlockTypes2["Element14"] = "minecraft:element_14";
  MinecraftBlockTypes2["Element15"] = "minecraft:element_15";
  MinecraftBlockTypes2["Element16"] = "minecraft:element_16";
  MinecraftBlockTypes2["Element17"] = "minecraft:element_17";
  MinecraftBlockTypes2["Element18"] = "minecraft:element_18";
  MinecraftBlockTypes2["Element19"] = "minecraft:element_19";
  MinecraftBlockTypes2["Element2"] = "minecraft:element_2";
  MinecraftBlockTypes2["Element20"] = "minecraft:element_20";
  MinecraftBlockTypes2["Element21"] = "minecraft:element_21";
  MinecraftBlockTypes2["Element22"] = "minecraft:element_22";
  MinecraftBlockTypes2["Element23"] = "minecraft:element_23";
  MinecraftBlockTypes2["Element24"] = "minecraft:element_24";
  MinecraftBlockTypes2["Element25"] = "minecraft:element_25";
  MinecraftBlockTypes2["Element26"] = "minecraft:element_26";
  MinecraftBlockTypes2["Element27"] = "minecraft:element_27";
  MinecraftBlockTypes2["Element28"] = "minecraft:element_28";
  MinecraftBlockTypes2["Element29"] = "minecraft:element_29";
  MinecraftBlockTypes2["Element3"] = "minecraft:element_3";
  MinecraftBlockTypes2["Element30"] = "minecraft:element_30";
  MinecraftBlockTypes2["Element31"] = "minecraft:element_31";
  MinecraftBlockTypes2["Element32"] = "minecraft:element_32";
  MinecraftBlockTypes2["Element33"] = "minecraft:element_33";
  MinecraftBlockTypes2["Element34"] = "minecraft:element_34";
  MinecraftBlockTypes2["Element35"] = "minecraft:element_35";
  MinecraftBlockTypes2["Element36"] = "minecraft:element_36";
  MinecraftBlockTypes2["Element37"] = "minecraft:element_37";
  MinecraftBlockTypes2["Element38"] = "minecraft:element_38";
  MinecraftBlockTypes2["Element39"] = "minecraft:element_39";
  MinecraftBlockTypes2["Element4"] = "minecraft:element_4";
  MinecraftBlockTypes2["Element40"] = "minecraft:element_40";
  MinecraftBlockTypes2["Element41"] = "minecraft:element_41";
  MinecraftBlockTypes2["Element42"] = "minecraft:element_42";
  MinecraftBlockTypes2["Element43"] = "minecraft:element_43";
  MinecraftBlockTypes2["Element44"] = "minecraft:element_44";
  MinecraftBlockTypes2["Element45"] = "minecraft:element_45";
  MinecraftBlockTypes2["Element46"] = "minecraft:element_46";
  MinecraftBlockTypes2["Element47"] = "minecraft:element_47";
  MinecraftBlockTypes2["Element48"] = "minecraft:element_48";
  MinecraftBlockTypes2["Element49"] = "minecraft:element_49";
  MinecraftBlockTypes2["Element5"] = "minecraft:element_5";
  MinecraftBlockTypes2["Element50"] = "minecraft:element_50";
  MinecraftBlockTypes2["Element51"] = "minecraft:element_51";
  MinecraftBlockTypes2["Element52"] = "minecraft:element_52";
  MinecraftBlockTypes2["Element53"] = "minecraft:element_53";
  MinecraftBlockTypes2["Element54"] = "minecraft:element_54";
  MinecraftBlockTypes2["Element55"] = "minecraft:element_55";
  MinecraftBlockTypes2["Element56"] = "minecraft:element_56";
  MinecraftBlockTypes2["Element57"] = "minecraft:element_57";
  MinecraftBlockTypes2["Element58"] = "minecraft:element_58";
  MinecraftBlockTypes2["Element59"] = "minecraft:element_59";
  MinecraftBlockTypes2["Element6"] = "minecraft:element_6";
  MinecraftBlockTypes2["Element60"] = "minecraft:element_60";
  MinecraftBlockTypes2["Element61"] = "minecraft:element_61";
  MinecraftBlockTypes2["Element62"] = "minecraft:element_62";
  MinecraftBlockTypes2["Element63"] = "minecraft:element_63";
  MinecraftBlockTypes2["Element64"] = "minecraft:element_64";
  MinecraftBlockTypes2["Element65"] = "minecraft:element_65";
  MinecraftBlockTypes2["Element66"] = "minecraft:element_66";
  MinecraftBlockTypes2["Element67"] = "minecraft:element_67";
  MinecraftBlockTypes2["Element68"] = "minecraft:element_68";
  MinecraftBlockTypes2["Element69"] = "minecraft:element_69";
  MinecraftBlockTypes2["Element7"] = "minecraft:element_7";
  MinecraftBlockTypes2["Element70"] = "minecraft:element_70";
  MinecraftBlockTypes2["Element71"] = "minecraft:element_71";
  MinecraftBlockTypes2["Element72"] = "minecraft:element_72";
  MinecraftBlockTypes2["Element73"] = "minecraft:element_73";
  MinecraftBlockTypes2["Element74"] = "minecraft:element_74";
  MinecraftBlockTypes2["Element75"] = "minecraft:element_75";
  MinecraftBlockTypes2["Element76"] = "minecraft:element_76";
  MinecraftBlockTypes2["Element77"] = "minecraft:element_77";
  MinecraftBlockTypes2["Element78"] = "minecraft:element_78";
  MinecraftBlockTypes2["Element79"] = "minecraft:element_79";
  MinecraftBlockTypes2["Element8"] = "minecraft:element_8";
  MinecraftBlockTypes2["Element80"] = "minecraft:element_80";
  MinecraftBlockTypes2["Element81"] = "minecraft:element_81";
  MinecraftBlockTypes2["Element82"] = "minecraft:element_82";
  MinecraftBlockTypes2["Element83"] = "minecraft:element_83";
  MinecraftBlockTypes2["Element84"] = "minecraft:element_84";
  MinecraftBlockTypes2["Element85"] = "minecraft:element_85";
  MinecraftBlockTypes2["Element86"] = "minecraft:element_86";
  MinecraftBlockTypes2["Element87"] = "minecraft:element_87";
  MinecraftBlockTypes2["Element88"] = "minecraft:element_88";
  MinecraftBlockTypes2["Element89"] = "minecraft:element_89";
  MinecraftBlockTypes2["Element9"] = "minecraft:element_9";
  MinecraftBlockTypes2["Element90"] = "minecraft:element_90";
  MinecraftBlockTypes2["Element91"] = "minecraft:element_91";
  MinecraftBlockTypes2["Element92"] = "minecraft:element_92";
  MinecraftBlockTypes2["Element93"] = "minecraft:element_93";
  MinecraftBlockTypes2["Element94"] = "minecraft:element_94";
  MinecraftBlockTypes2["Element95"] = "minecraft:element_95";
  MinecraftBlockTypes2["Element96"] = "minecraft:element_96";
  MinecraftBlockTypes2["Element97"] = "minecraft:element_97";
  MinecraftBlockTypes2["Element98"] = "minecraft:element_98";
  MinecraftBlockTypes2["Element99"] = "minecraft:element_99";
  MinecraftBlockTypes2["ElementConstructor"] = "minecraft:element_constructor";
  MinecraftBlockTypes2["EmeraldBlock"] = "minecraft:emerald_block";
  MinecraftBlockTypes2["EmeraldOre"] = "minecraft:emerald_ore";
  MinecraftBlockTypes2["EnchantingTable"] = "minecraft:enchanting_table";
  MinecraftBlockTypes2["EndBrickStairs"] = "minecraft:end_brick_stairs";
  MinecraftBlockTypes2["EndBricks"] = "minecraft:end_bricks";
  MinecraftBlockTypes2["EndPortal"] = "minecraft:end_portal";
  MinecraftBlockTypes2["EndPortalFrame"] = "minecraft:end_portal_frame";
  MinecraftBlockTypes2["EndRod"] = "minecraft:end_rod";
  MinecraftBlockTypes2["EndStone"] = "minecraft:end_stone";
  MinecraftBlockTypes2["EndStoneBrickDoubleSlab"] = "minecraft:end_stone_brick_double_slab";
  MinecraftBlockTypes2["EndStoneBrickSlab"] = "minecraft:end_stone_brick_slab";
  MinecraftBlockTypes2["EndStoneBrickWall"] = "minecraft:end_stone_brick_wall";
  MinecraftBlockTypes2["EnderChest"] = "minecraft:ender_chest";
  MinecraftBlockTypes2["ExposedChiseledCopper"] = "minecraft:exposed_chiseled_copper";
  MinecraftBlockTypes2["ExposedCopper"] = "minecraft:exposed_copper";
  MinecraftBlockTypes2["ExposedCopperBars"] = "minecraft:exposed_copper_bars";
  MinecraftBlockTypes2["ExposedCopperBulb"] = "minecraft:exposed_copper_bulb";
  MinecraftBlockTypes2["ExposedCopperChain"] = "minecraft:exposed_copper_chain";
  MinecraftBlockTypes2["ExposedCopperChest"] = "minecraft:exposed_copper_chest";
  MinecraftBlockTypes2["ExposedCopperDoor"] = "minecraft:exposed_copper_door";
  MinecraftBlockTypes2["ExposedCopperGolemStatue"] = "minecraft:exposed_copper_golem_statue";
  MinecraftBlockTypes2["ExposedCopperGrate"] = "minecraft:exposed_copper_grate";
  MinecraftBlockTypes2["ExposedCopperLantern"] = "minecraft:exposed_copper_lantern";
  MinecraftBlockTypes2["ExposedCopperTrapdoor"] = "minecraft:exposed_copper_trapdoor";
  MinecraftBlockTypes2["ExposedCutCopper"] = "minecraft:exposed_cut_copper";
  MinecraftBlockTypes2["ExposedCutCopperSlab"] = "minecraft:exposed_cut_copper_slab";
  MinecraftBlockTypes2["ExposedCutCopperStairs"] = "minecraft:exposed_cut_copper_stairs";
  MinecraftBlockTypes2["ExposedDoubleCutCopperSlab"] = "minecraft:exposed_double_cut_copper_slab";
  MinecraftBlockTypes2["ExposedLightningRod"] = "minecraft:exposed_lightning_rod";
  MinecraftBlockTypes2["Farmland"] = "minecraft:farmland";
  MinecraftBlockTypes2["FenceGate"] = "minecraft:fence_gate";
  MinecraftBlockTypes2["Fern"] = "minecraft:fern";
  MinecraftBlockTypes2["Fire"] = "minecraft:fire";
  MinecraftBlockTypes2["FireCoral"] = "minecraft:fire_coral";
  MinecraftBlockTypes2["FireCoralBlock"] = "minecraft:fire_coral_block";
  MinecraftBlockTypes2["FireCoralFan"] = "minecraft:fire_coral_fan";
  MinecraftBlockTypes2["FireCoralWallFan"] = "minecraft:fire_coral_wall_fan";
  MinecraftBlockTypes2["FireflyBush"] = "minecraft:firefly_bush";
  MinecraftBlockTypes2["FletchingTable"] = "minecraft:fletching_table";
  MinecraftBlockTypes2["FlowerPot"] = "minecraft:flower_pot";
  MinecraftBlockTypes2["FloweringAzalea"] = "minecraft:flowering_azalea";
  MinecraftBlockTypes2["FlowingLava"] = "minecraft:flowing_lava";
  MinecraftBlockTypes2["FlowingWater"] = "minecraft:flowing_water";
  MinecraftBlockTypes2["Frame"] = "minecraft:frame";
  MinecraftBlockTypes2["FrogSpawn"] = "minecraft:frog_spawn";
  MinecraftBlockTypes2["FrostedIce"] = "minecraft:frosted_ice";
  MinecraftBlockTypes2["Furnace"] = "minecraft:furnace";
  MinecraftBlockTypes2["GildedBlackstone"] = "minecraft:gilded_blackstone";
  MinecraftBlockTypes2["Glass"] = "minecraft:glass";
  MinecraftBlockTypes2["GlassPane"] = "minecraft:glass_pane";
  MinecraftBlockTypes2["GlowFrame"] = "minecraft:glow_frame";
  MinecraftBlockTypes2["GlowLichen"] = "minecraft:glow_lichen";
  MinecraftBlockTypes2["Glowstone"] = "minecraft:glowstone";
  MinecraftBlockTypes2["GoldBlock"] = "minecraft:gold_block";
  MinecraftBlockTypes2["GoldOre"] = "minecraft:gold_ore";
  MinecraftBlockTypes2["GoldenDandelion"] = "minecraft:golden_dandelion";
  MinecraftBlockTypes2["GoldenRail"] = "minecraft:golden_rail";
  MinecraftBlockTypes2["Granite"] = "minecraft:granite";
  MinecraftBlockTypes2["GraniteDoubleSlab"] = "minecraft:granite_double_slab";
  MinecraftBlockTypes2["GraniteSlab"] = "minecraft:granite_slab";
  MinecraftBlockTypes2["GraniteStairs"] = "minecraft:granite_stairs";
  MinecraftBlockTypes2["GraniteWall"] = "minecraft:granite_wall";
  MinecraftBlockTypes2["GrassBlock"] = "minecraft:grass_block";
  MinecraftBlockTypes2["GrassPath"] = "minecraft:grass_path";
  MinecraftBlockTypes2["Gravel"] = "minecraft:gravel";
  MinecraftBlockTypes2["GrayCandle"] = "minecraft:gray_candle";
  MinecraftBlockTypes2["GrayCandleCake"] = "minecraft:gray_candle_cake";
  MinecraftBlockTypes2["GrayCarpet"] = "minecraft:gray_carpet";
  MinecraftBlockTypes2["GrayConcrete"] = "minecraft:gray_concrete";
  MinecraftBlockTypes2["GrayConcretePowder"] = "minecraft:gray_concrete_powder";
  MinecraftBlockTypes2["GrayGlazedTerracotta"] = "minecraft:gray_glazed_terracotta";
  MinecraftBlockTypes2["GrayShulkerBox"] = "minecraft:gray_shulker_box";
  MinecraftBlockTypes2["GrayStainedGlass"] = "minecraft:gray_stained_glass";
  MinecraftBlockTypes2["GrayStainedGlassPane"] = "minecraft:gray_stained_glass_pane";
  MinecraftBlockTypes2["GrayTerracotta"] = "minecraft:gray_terracotta";
  MinecraftBlockTypes2["GrayWool"] = "minecraft:gray_wool";
  MinecraftBlockTypes2["GreenCandle"] = "minecraft:green_candle";
  MinecraftBlockTypes2["GreenCandleCake"] = "minecraft:green_candle_cake";
  MinecraftBlockTypes2["GreenCarpet"] = "minecraft:green_carpet";
  MinecraftBlockTypes2["GreenConcrete"] = "minecraft:green_concrete";
  MinecraftBlockTypes2["GreenConcretePowder"] = "minecraft:green_concrete_powder";
  MinecraftBlockTypes2["GreenGlazedTerracotta"] = "minecraft:green_glazed_terracotta";
  MinecraftBlockTypes2["GreenShulkerBox"] = "minecraft:green_shulker_box";
  MinecraftBlockTypes2["GreenStainedGlass"] = "minecraft:green_stained_glass";
  MinecraftBlockTypes2["GreenStainedGlassPane"] = "minecraft:green_stained_glass_pane";
  MinecraftBlockTypes2["GreenTerracotta"] = "minecraft:green_terracotta";
  MinecraftBlockTypes2["GreenWool"] = "minecraft:green_wool";
  MinecraftBlockTypes2["Grindstone"] = "minecraft:grindstone";
  MinecraftBlockTypes2["HangingRoots"] = "minecraft:hanging_roots";
  MinecraftBlockTypes2["HardBlackStainedGlass"] = "minecraft:hard_black_stained_glass";
  MinecraftBlockTypes2["HardBlackStainedGlassPane"] = "minecraft:hard_black_stained_glass_pane";
  MinecraftBlockTypes2["HardBlueStainedGlass"] = "minecraft:hard_blue_stained_glass";
  MinecraftBlockTypes2["HardBlueStainedGlassPane"] = "minecraft:hard_blue_stained_glass_pane";
  MinecraftBlockTypes2["HardBrownStainedGlass"] = "minecraft:hard_brown_stained_glass";
  MinecraftBlockTypes2["HardBrownStainedGlassPane"] = "minecraft:hard_brown_stained_glass_pane";
  MinecraftBlockTypes2["HardCyanStainedGlass"] = "minecraft:hard_cyan_stained_glass";
  MinecraftBlockTypes2["HardCyanStainedGlassPane"] = "minecraft:hard_cyan_stained_glass_pane";
  MinecraftBlockTypes2["HardGlass"] = "minecraft:hard_glass";
  MinecraftBlockTypes2["HardGlassPane"] = "minecraft:hard_glass_pane";
  MinecraftBlockTypes2["HardGrayStainedGlass"] = "minecraft:hard_gray_stained_glass";
  MinecraftBlockTypes2["HardGrayStainedGlassPane"] = "minecraft:hard_gray_stained_glass_pane";
  MinecraftBlockTypes2["HardGreenStainedGlass"] = "minecraft:hard_green_stained_glass";
  MinecraftBlockTypes2["HardGreenStainedGlassPane"] = "minecraft:hard_green_stained_glass_pane";
  MinecraftBlockTypes2["HardLightBlueStainedGlass"] = "minecraft:hard_light_blue_stained_glass";
  MinecraftBlockTypes2["HardLightBlueStainedGlassPane"] = "minecraft:hard_light_blue_stained_glass_pane";
  MinecraftBlockTypes2["HardLightGrayStainedGlass"] = "minecraft:hard_light_gray_stained_glass";
  MinecraftBlockTypes2["HardLightGrayStainedGlassPane"] = "minecraft:hard_light_gray_stained_glass_pane";
  MinecraftBlockTypes2["HardLimeStainedGlass"] = "minecraft:hard_lime_stained_glass";
  MinecraftBlockTypes2["HardLimeStainedGlassPane"] = "minecraft:hard_lime_stained_glass_pane";
  MinecraftBlockTypes2["HardMagentaStainedGlass"] = "minecraft:hard_magenta_stained_glass";
  MinecraftBlockTypes2["HardMagentaStainedGlassPane"] = "minecraft:hard_magenta_stained_glass_pane";
  MinecraftBlockTypes2["HardOrangeStainedGlass"] = "minecraft:hard_orange_stained_glass";
  MinecraftBlockTypes2["HardOrangeStainedGlassPane"] = "minecraft:hard_orange_stained_glass_pane";
  MinecraftBlockTypes2["HardPinkStainedGlass"] = "minecraft:hard_pink_stained_glass";
  MinecraftBlockTypes2["HardPinkStainedGlassPane"] = "minecraft:hard_pink_stained_glass_pane";
  MinecraftBlockTypes2["HardPurpleStainedGlass"] = "minecraft:hard_purple_stained_glass";
  MinecraftBlockTypes2["HardPurpleStainedGlassPane"] = "minecraft:hard_purple_stained_glass_pane";
  MinecraftBlockTypes2["HardRedStainedGlass"] = "minecraft:hard_red_stained_glass";
  MinecraftBlockTypes2["HardRedStainedGlassPane"] = "minecraft:hard_red_stained_glass_pane";
  MinecraftBlockTypes2["HardWhiteStainedGlass"] = "minecraft:hard_white_stained_glass";
  MinecraftBlockTypes2["HardWhiteStainedGlassPane"] = "minecraft:hard_white_stained_glass_pane";
  MinecraftBlockTypes2["HardYellowStainedGlass"] = "minecraft:hard_yellow_stained_glass";
  MinecraftBlockTypes2["HardYellowStainedGlassPane"] = "minecraft:hard_yellow_stained_glass_pane";
  MinecraftBlockTypes2["HardenedClay"] = "minecraft:hardened_clay";
  MinecraftBlockTypes2["HayBlock"] = "minecraft:hay_block";
  MinecraftBlockTypes2["HeavyCore"] = "minecraft:heavy_core";
  MinecraftBlockTypes2["HeavyWeightedPressurePlate"] = "minecraft:heavy_weighted_pressure_plate";
  MinecraftBlockTypes2["HoneyBlock"] = "minecraft:honey_block";
  MinecraftBlockTypes2["HoneycombBlock"] = "minecraft:honeycomb_block";
  MinecraftBlockTypes2["Hopper"] = "minecraft:hopper";
  MinecraftBlockTypes2["HornCoral"] = "minecraft:horn_coral";
  MinecraftBlockTypes2["HornCoralBlock"] = "minecraft:horn_coral_block";
  MinecraftBlockTypes2["HornCoralFan"] = "minecraft:horn_coral_fan";
  MinecraftBlockTypes2["HornCoralWallFan"] = "minecraft:horn_coral_wall_fan";
  MinecraftBlockTypes2["Ice"] = "minecraft:ice";
  MinecraftBlockTypes2["InfestedChiseledStoneBricks"] = "minecraft:infested_chiseled_stone_bricks";
  MinecraftBlockTypes2["InfestedCobblestone"] = "minecraft:infested_cobblestone";
  MinecraftBlockTypes2["InfestedCrackedStoneBricks"] = "minecraft:infested_cracked_stone_bricks";
  MinecraftBlockTypes2["InfestedDeepslate"] = "minecraft:infested_deepslate";
  MinecraftBlockTypes2["InfestedMossyStoneBricks"] = "minecraft:infested_mossy_stone_bricks";
  MinecraftBlockTypes2["InfestedStone"] = "minecraft:infested_stone";
  MinecraftBlockTypes2["InfestedStoneBricks"] = "minecraft:infested_stone_bricks";
  MinecraftBlockTypes2["IronBars"] = "minecraft:iron_bars";
  MinecraftBlockTypes2["IronBlock"] = "minecraft:iron_block";
  MinecraftBlockTypes2["IronChain"] = "minecraft:iron_chain";
  MinecraftBlockTypes2["IronDoor"] = "minecraft:iron_door";
  MinecraftBlockTypes2["IronOre"] = "minecraft:iron_ore";
  MinecraftBlockTypes2["IronTrapdoor"] = "minecraft:iron_trapdoor";
  MinecraftBlockTypes2["Jigsaw"] = "minecraft:jigsaw";
  MinecraftBlockTypes2["Jukebox"] = "minecraft:jukebox";
  MinecraftBlockTypes2["JungleButton"] = "minecraft:jungle_button";
  MinecraftBlockTypes2["JungleDoor"] = "minecraft:jungle_door";
  MinecraftBlockTypes2["JungleDoubleSlab"] = "minecraft:jungle_double_slab";
  MinecraftBlockTypes2["JungleFence"] = "minecraft:jungle_fence";
  MinecraftBlockTypes2["JungleFenceGate"] = "minecraft:jungle_fence_gate";
  MinecraftBlockTypes2["JungleHangingSign"] = "minecraft:jungle_hanging_sign";
  MinecraftBlockTypes2["JungleLeaves"] = "minecraft:jungle_leaves";
  MinecraftBlockTypes2["JungleLog"] = "minecraft:jungle_log";
  MinecraftBlockTypes2["JunglePlanks"] = "minecraft:jungle_planks";
  MinecraftBlockTypes2["JunglePressurePlate"] = "minecraft:jungle_pressure_plate";
  MinecraftBlockTypes2["JungleSapling"] = "minecraft:jungle_sapling";
  MinecraftBlockTypes2["JungleShelf"] = "minecraft:jungle_shelf";
  MinecraftBlockTypes2["JungleSlab"] = "minecraft:jungle_slab";
  MinecraftBlockTypes2["JungleStairs"] = "minecraft:jungle_stairs";
  MinecraftBlockTypes2["JungleStandingSign"] = "minecraft:jungle_standing_sign";
  MinecraftBlockTypes2["JungleTrapdoor"] = "minecraft:jungle_trapdoor";
  MinecraftBlockTypes2["JungleWallSign"] = "minecraft:jungle_wall_sign";
  MinecraftBlockTypes2["JungleWood"] = "minecraft:jungle_wood";
  MinecraftBlockTypes2["Kelp"] = "minecraft:kelp";
  MinecraftBlockTypes2["LabTable"] = "minecraft:lab_table";
  MinecraftBlockTypes2["Ladder"] = "minecraft:ladder";
  MinecraftBlockTypes2["Lantern"] = "minecraft:lantern";
  MinecraftBlockTypes2["LapisBlock"] = "minecraft:lapis_block";
  MinecraftBlockTypes2["LapisOre"] = "minecraft:lapis_ore";
  MinecraftBlockTypes2["LargeAmethystBud"] = "minecraft:large_amethyst_bud";
  MinecraftBlockTypes2["LargeFern"] = "minecraft:large_fern";
  MinecraftBlockTypes2["Lava"] = "minecraft:lava";
  MinecraftBlockTypes2["LeafLitter"] = "minecraft:leaf_litter";
  MinecraftBlockTypes2["Lectern"] = "minecraft:lectern";
  MinecraftBlockTypes2["Lever"] = "minecraft:lever";
  MinecraftBlockTypes2["LightBlock0"] = "minecraft:light_block_0";
  MinecraftBlockTypes2["LightBlock1"] = "minecraft:light_block_1";
  MinecraftBlockTypes2["LightBlock10"] = "minecraft:light_block_10";
  MinecraftBlockTypes2["LightBlock11"] = "minecraft:light_block_11";
  MinecraftBlockTypes2["LightBlock12"] = "minecraft:light_block_12";
  MinecraftBlockTypes2["LightBlock13"] = "minecraft:light_block_13";
  MinecraftBlockTypes2["LightBlock14"] = "minecraft:light_block_14";
  MinecraftBlockTypes2["LightBlock15"] = "minecraft:light_block_15";
  MinecraftBlockTypes2["LightBlock2"] = "minecraft:light_block_2";
  MinecraftBlockTypes2["LightBlock3"] = "minecraft:light_block_3";
  MinecraftBlockTypes2["LightBlock4"] = "minecraft:light_block_4";
  MinecraftBlockTypes2["LightBlock5"] = "minecraft:light_block_5";
  MinecraftBlockTypes2["LightBlock6"] = "minecraft:light_block_6";
  MinecraftBlockTypes2["LightBlock7"] = "minecraft:light_block_7";
  MinecraftBlockTypes2["LightBlock8"] = "minecraft:light_block_8";
  MinecraftBlockTypes2["LightBlock9"] = "minecraft:light_block_9";
  MinecraftBlockTypes2["LightBlueCandle"] = "minecraft:light_blue_candle";
  MinecraftBlockTypes2["LightBlueCandleCake"] = "minecraft:light_blue_candle_cake";
  MinecraftBlockTypes2["LightBlueCarpet"] = "minecraft:light_blue_carpet";
  MinecraftBlockTypes2["LightBlueConcrete"] = "minecraft:light_blue_concrete";
  MinecraftBlockTypes2["LightBlueConcretePowder"] = "minecraft:light_blue_concrete_powder";
  MinecraftBlockTypes2["LightBlueGlazedTerracotta"] = "minecraft:light_blue_glazed_terracotta";
  MinecraftBlockTypes2["LightBlueShulkerBox"] = "minecraft:light_blue_shulker_box";
  MinecraftBlockTypes2["LightBlueStainedGlass"] = "minecraft:light_blue_stained_glass";
  MinecraftBlockTypes2["LightBlueStainedGlassPane"] = "minecraft:light_blue_stained_glass_pane";
  MinecraftBlockTypes2["LightBlueTerracotta"] = "minecraft:light_blue_terracotta";
  MinecraftBlockTypes2["LightBlueWool"] = "minecraft:light_blue_wool";
  MinecraftBlockTypes2["LightGrayCandle"] = "minecraft:light_gray_candle";
  MinecraftBlockTypes2["LightGrayCandleCake"] = "minecraft:light_gray_candle_cake";
  MinecraftBlockTypes2["LightGrayCarpet"] = "minecraft:light_gray_carpet";
  MinecraftBlockTypes2["LightGrayConcrete"] = "minecraft:light_gray_concrete";
  MinecraftBlockTypes2["LightGrayConcretePowder"] = "minecraft:light_gray_concrete_powder";
  MinecraftBlockTypes2["LightGrayShulkerBox"] = "minecraft:light_gray_shulker_box";
  MinecraftBlockTypes2["LightGrayStainedGlass"] = "minecraft:light_gray_stained_glass";
  MinecraftBlockTypes2["LightGrayStainedGlassPane"] = "minecraft:light_gray_stained_glass_pane";
  MinecraftBlockTypes2["LightGrayTerracotta"] = "minecraft:light_gray_terracotta";
  MinecraftBlockTypes2["LightGrayWool"] = "minecraft:light_gray_wool";
  MinecraftBlockTypes2["LightWeightedPressurePlate"] = "minecraft:light_weighted_pressure_plate";
  MinecraftBlockTypes2["LightningRod"] = "minecraft:lightning_rod";
  MinecraftBlockTypes2["Lilac"] = "minecraft:lilac";
  MinecraftBlockTypes2["LilyOfTheValley"] = "minecraft:lily_of_the_valley";
  MinecraftBlockTypes2["LimeCandle"] = "minecraft:lime_candle";
  MinecraftBlockTypes2["LimeCandleCake"] = "minecraft:lime_candle_cake";
  MinecraftBlockTypes2["LimeCarpet"] = "minecraft:lime_carpet";
  MinecraftBlockTypes2["LimeConcrete"] = "minecraft:lime_concrete";
  MinecraftBlockTypes2["LimeConcretePowder"] = "minecraft:lime_concrete_powder";
  MinecraftBlockTypes2["LimeGlazedTerracotta"] = "minecraft:lime_glazed_terracotta";
  MinecraftBlockTypes2["LimeShulkerBox"] = "minecraft:lime_shulker_box";
  MinecraftBlockTypes2["LimeStainedGlass"] = "minecraft:lime_stained_glass";
  MinecraftBlockTypes2["LimeStainedGlassPane"] = "minecraft:lime_stained_glass_pane";
  MinecraftBlockTypes2["LimeTerracotta"] = "minecraft:lime_terracotta";
  MinecraftBlockTypes2["LimeWool"] = "minecraft:lime_wool";
  MinecraftBlockTypes2["LitBlastFurnace"] = "minecraft:lit_blast_furnace";
  MinecraftBlockTypes2["LitDeepslateRedstoneOre"] = "minecraft:lit_deepslate_redstone_ore";
  MinecraftBlockTypes2["LitFurnace"] = "minecraft:lit_furnace";
  MinecraftBlockTypes2["LitPumpkin"] = "minecraft:lit_pumpkin";
  MinecraftBlockTypes2["LitRedstoneLamp"] = "minecraft:lit_redstone_lamp";
  MinecraftBlockTypes2["LitRedstoneOre"] = "minecraft:lit_redstone_ore";
  MinecraftBlockTypes2["LitSmoker"] = "minecraft:lit_smoker";
  MinecraftBlockTypes2["Lodestone"] = "minecraft:lodestone";
  MinecraftBlockTypes2["Loom"] = "minecraft:loom";
  MinecraftBlockTypes2["MagentaCandle"] = "minecraft:magenta_candle";
  MinecraftBlockTypes2["MagentaCandleCake"] = "minecraft:magenta_candle_cake";
  MinecraftBlockTypes2["MagentaCarpet"] = "minecraft:magenta_carpet";
  MinecraftBlockTypes2["MagentaConcrete"] = "minecraft:magenta_concrete";
  MinecraftBlockTypes2["MagentaConcretePowder"] = "minecraft:magenta_concrete_powder";
  MinecraftBlockTypes2["MagentaGlazedTerracotta"] = "minecraft:magenta_glazed_terracotta";
  MinecraftBlockTypes2["MagentaShulkerBox"] = "minecraft:magenta_shulker_box";
  MinecraftBlockTypes2["MagentaStainedGlass"] = "minecraft:magenta_stained_glass";
  MinecraftBlockTypes2["MagentaStainedGlassPane"] = "minecraft:magenta_stained_glass_pane";
  MinecraftBlockTypes2["MagentaTerracotta"] = "minecraft:magenta_terracotta";
  MinecraftBlockTypes2["MagentaWool"] = "minecraft:magenta_wool";
  MinecraftBlockTypes2["Magma"] = "minecraft:magma";
  MinecraftBlockTypes2["MangroveButton"] = "minecraft:mangrove_button";
  MinecraftBlockTypes2["MangroveDoor"] = "minecraft:mangrove_door";
  MinecraftBlockTypes2["MangroveDoubleSlab"] = "minecraft:mangrove_double_slab";
  MinecraftBlockTypes2["MangroveFence"] = "minecraft:mangrove_fence";
  MinecraftBlockTypes2["MangroveFenceGate"] = "minecraft:mangrove_fence_gate";
  MinecraftBlockTypes2["MangroveHangingSign"] = "minecraft:mangrove_hanging_sign";
  MinecraftBlockTypes2["MangroveLeaves"] = "minecraft:mangrove_leaves";
  MinecraftBlockTypes2["MangroveLog"] = "minecraft:mangrove_log";
  MinecraftBlockTypes2["MangrovePlanks"] = "minecraft:mangrove_planks";
  MinecraftBlockTypes2["MangrovePressurePlate"] = "minecraft:mangrove_pressure_plate";
  MinecraftBlockTypes2["MangrovePropagule"] = "minecraft:mangrove_propagule";
  MinecraftBlockTypes2["MangroveRoots"] = "minecraft:mangrove_roots";
  MinecraftBlockTypes2["MangroveShelf"] = "minecraft:mangrove_shelf";
  MinecraftBlockTypes2["MangroveSlab"] = "minecraft:mangrove_slab";
  MinecraftBlockTypes2["MangroveStairs"] = "minecraft:mangrove_stairs";
  MinecraftBlockTypes2["MangroveStandingSign"] = "minecraft:mangrove_standing_sign";
  MinecraftBlockTypes2["MangroveTrapdoor"] = "minecraft:mangrove_trapdoor";
  MinecraftBlockTypes2["MangroveWallSign"] = "minecraft:mangrove_wall_sign";
  MinecraftBlockTypes2["MangroveWood"] = "minecraft:mangrove_wood";
  MinecraftBlockTypes2["MaterialReducer"] = "minecraft:material_reducer";
  MinecraftBlockTypes2["MediumAmethystBud"] = "minecraft:medium_amethyst_bud";
  MinecraftBlockTypes2["MelonBlock"] = "minecraft:melon_block";
  MinecraftBlockTypes2["MelonStem"] = "minecraft:melon_stem";
  MinecraftBlockTypes2["MobSpawner"] = "minecraft:mob_spawner";
  MinecraftBlockTypes2["MossBlock"] = "minecraft:moss_block";
  MinecraftBlockTypes2["MossCarpet"] = "minecraft:moss_carpet";
  MinecraftBlockTypes2["MossyCobblestone"] = "minecraft:mossy_cobblestone";
  MinecraftBlockTypes2["MossyCobblestoneDoubleSlab"] = "minecraft:mossy_cobblestone_double_slab";
  MinecraftBlockTypes2["MossyCobblestoneSlab"] = "minecraft:mossy_cobblestone_slab";
  MinecraftBlockTypes2["MossyCobblestoneStairs"] = "minecraft:mossy_cobblestone_stairs";
  MinecraftBlockTypes2["MossyCobblestoneWall"] = "minecraft:mossy_cobblestone_wall";
  MinecraftBlockTypes2["MossyStoneBrickDoubleSlab"] = "minecraft:mossy_stone_brick_double_slab";
  MinecraftBlockTypes2["MossyStoneBrickSlab"] = "minecraft:mossy_stone_brick_slab";
  MinecraftBlockTypes2["MossyStoneBrickStairs"] = "minecraft:mossy_stone_brick_stairs";
  MinecraftBlockTypes2["MossyStoneBrickWall"] = "minecraft:mossy_stone_brick_wall";
  MinecraftBlockTypes2["MossyStoneBricks"] = "minecraft:mossy_stone_bricks";
  MinecraftBlockTypes2["Mud"] = "minecraft:mud";
  MinecraftBlockTypes2["MudBrickDoubleSlab"] = "minecraft:mud_brick_double_slab";
  MinecraftBlockTypes2["MudBrickSlab"] = "minecraft:mud_brick_slab";
  MinecraftBlockTypes2["MudBrickStairs"] = "minecraft:mud_brick_stairs";
  MinecraftBlockTypes2["MudBrickWall"] = "minecraft:mud_brick_wall";
  MinecraftBlockTypes2["MudBricks"] = "minecraft:mud_bricks";
  MinecraftBlockTypes2["MuddyMangroveRoots"] = "minecraft:muddy_mangrove_roots";
  MinecraftBlockTypes2["MushroomStem"] = "minecraft:mushroom_stem";
  MinecraftBlockTypes2["Mycelium"] = "minecraft:mycelium";
  MinecraftBlockTypes2["NetherBrick"] = "minecraft:nether_brick";
  MinecraftBlockTypes2["NetherBrickDoubleSlab"] = "minecraft:nether_brick_double_slab";
  MinecraftBlockTypes2["NetherBrickFence"] = "minecraft:nether_brick_fence";
  MinecraftBlockTypes2["NetherBrickSlab"] = "minecraft:nether_brick_slab";
  MinecraftBlockTypes2["NetherBrickStairs"] = "minecraft:nether_brick_stairs";
  MinecraftBlockTypes2["NetherBrickWall"] = "minecraft:nether_brick_wall";
  MinecraftBlockTypes2["NetherGoldOre"] = "minecraft:nether_gold_ore";
  MinecraftBlockTypes2["NetherSprouts"] = "minecraft:nether_sprouts";
  MinecraftBlockTypes2["NetherWart"] = "minecraft:nether_wart";
  MinecraftBlockTypes2["NetherWartBlock"] = "minecraft:nether_wart_block";
  MinecraftBlockTypes2["NetheriteBlock"] = "minecraft:netherite_block";
  MinecraftBlockTypes2["Netherrack"] = "minecraft:netherrack";
  MinecraftBlockTypes2["NormalStoneDoubleSlab"] = "minecraft:normal_stone_double_slab";
  MinecraftBlockTypes2["NormalStoneSlab"] = "minecraft:normal_stone_slab";
  MinecraftBlockTypes2["NormalStoneStairs"] = "minecraft:normal_stone_stairs";
  MinecraftBlockTypes2["Noteblock"] = "minecraft:noteblock";
  MinecraftBlockTypes2["OakDoubleSlab"] = "minecraft:oak_double_slab";
  MinecraftBlockTypes2["OakFence"] = "minecraft:oak_fence";
  MinecraftBlockTypes2["OakHangingSign"] = "minecraft:oak_hanging_sign";
  MinecraftBlockTypes2["OakLeaves"] = "minecraft:oak_leaves";
  MinecraftBlockTypes2["OakLog"] = "minecraft:oak_log";
  MinecraftBlockTypes2["OakPlanks"] = "minecraft:oak_planks";
  MinecraftBlockTypes2["OakSapling"] = "minecraft:oak_sapling";
  MinecraftBlockTypes2["OakShelf"] = "minecraft:oak_shelf";
  MinecraftBlockTypes2["OakSlab"] = "minecraft:oak_slab";
  MinecraftBlockTypes2["OakStairs"] = "minecraft:oak_stairs";
  MinecraftBlockTypes2["OakWood"] = "minecraft:oak_wood";
  MinecraftBlockTypes2["Observer"] = "minecraft:observer";
  MinecraftBlockTypes2["Obsidian"] = "minecraft:obsidian";
  MinecraftBlockTypes2["OchreFroglight"] = "minecraft:ochre_froglight";
  MinecraftBlockTypes2["OpenEyeblossom"] = "minecraft:open_eyeblossom";
  MinecraftBlockTypes2["OrangeCandle"] = "minecraft:orange_candle";
  MinecraftBlockTypes2["OrangeCandleCake"] = "minecraft:orange_candle_cake";
  MinecraftBlockTypes2["OrangeCarpet"] = "minecraft:orange_carpet";
  MinecraftBlockTypes2["OrangeConcrete"] = "minecraft:orange_concrete";
  MinecraftBlockTypes2["OrangeConcretePowder"] = "minecraft:orange_concrete_powder";
  MinecraftBlockTypes2["OrangeGlazedTerracotta"] = "minecraft:orange_glazed_terracotta";
  MinecraftBlockTypes2["OrangeShulkerBox"] = "minecraft:orange_shulker_box";
  MinecraftBlockTypes2["OrangeStainedGlass"] = "minecraft:orange_stained_glass";
  MinecraftBlockTypes2["OrangeStainedGlassPane"] = "minecraft:orange_stained_glass_pane";
  MinecraftBlockTypes2["OrangeTerracotta"] = "minecraft:orange_terracotta";
  MinecraftBlockTypes2["OrangeTulip"] = "minecraft:orange_tulip";
  MinecraftBlockTypes2["OrangeWool"] = "minecraft:orange_wool";
  MinecraftBlockTypes2["OxeyeDaisy"] = "minecraft:oxeye_daisy";
  MinecraftBlockTypes2["OxidizedChiseledCopper"] = "minecraft:oxidized_chiseled_copper";
  MinecraftBlockTypes2["OxidizedCopper"] = "minecraft:oxidized_copper";
  MinecraftBlockTypes2["OxidizedCopperBars"] = "minecraft:oxidized_copper_bars";
  MinecraftBlockTypes2["OxidizedCopperBulb"] = "minecraft:oxidized_copper_bulb";
  MinecraftBlockTypes2["OxidizedCopperChain"] = "minecraft:oxidized_copper_chain";
  MinecraftBlockTypes2["OxidizedCopperChest"] = "minecraft:oxidized_copper_chest";
  MinecraftBlockTypes2["OxidizedCopperDoor"] = "minecraft:oxidized_copper_door";
  MinecraftBlockTypes2["OxidizedCopperGolemStatue"] = "minecraft:oxidized_copper_golem_statue";
  MinecraftBlockTypes2["OxidizedCopperGrate"] = "minecraft:oxidized_copper_grate";
  MinecraftBlockTypes2["OxidizedCopperLantern"] = "minecraft:oxidized_copper_lantern";
  MinecraftBlockTypes2["OxidizedCopperTrapdoor"] = "minecraft:oxidized_copper_trapdoor";
  MinecraftBlockTypes2["OxidizedCutCopper"] = "minecraft:oxidized_cut_copper";
  MinecraftBlockTypes2["OxidizedCutCopperSlab"] = "minecraft:oxidized_cut_copper_slab";
  MinecraftBlockTypes2["OxidizedCutCopperStairs"] = "minecraft:oxidized_cut_copper_stairs";
  MinecraftBlockTypes2["OxidizedDoubleCutCopperSlab"] = "minecraft:oxidized_double_cut_copper_slab";
  MinecraftBlockTypes2["OxidizedLightningRod"] = "minecraft:oxidized_lightning_rod";
  MinecraftBlockTypes2["PackedIce"] = "minecraft:packed_ice";
  MinecraftBlockTypes2["PackedMud"] = "minecraft:packed_mud";
  MinecraftBlockTypes2["PaleHangingMoss"] = "minecraft:pale_hanging_moss";
  MinecraftBlockTypes2["PaleMossBlock"] = "minecraft:pale_moss_block";
  MinecraftBlockTypes2["PaleMossCarpet"] = "minecraft:pale_moss_carpet";
  MinecraftBlockTypes2["PaleOakButton"] = "minecraft:pale_oak_button";
  MinecraftBlockTypes2["PaleOakDoor"] = "minecraft:pale_oak_door";
  MinecraftBlockTypes2["PaleOakDoubleSlab"] = "minecraft:pale_oak_double_slab";
  MinecraftBlockTypes2["PaleOakFence"] = "minecraft:pale_oak_fence";
  MinecraftBlockTypes2["PaleOakFenceGate"] = "minecraft:pale_oak_fence_gate";
  MinecraftBlockTypes2["PaleOakHangingSign"] = "minecraft:pale_oak_hanging_sign";
  MinecraftBlockTypes2["PaleOakLeaves"] = "minecraft:pale_oak_leaves";
  MinecraftBlockTypes2["PaleOakLog"] = "minecraft:pale_oak_log";
  MinecraftBlockTypes2["PaleOakPlanks"] = "minecraft:pale_oak_planks";
  MinecraftBlockTypes2["PaleOakPressurePlate"] = "minecraft:pale_oak_pressure_plate";
  MinecraftBlockTypes2["PaleOakSapling"] = "minecraft:pale_oak_sapling";
  MinecraftBlockTypes2["PaleOakShelf"] = "minecraft:pale_oak_shelf";
  MinecraftBlockTypes2["PaleOakSlab"] = "minecraft:pale_oak_slab";
  MinecraftBlockTypes2["PaleOakStairs"] = "minecraft:pale_oak_stairs";
  MinecraftBlockTypes2["PaleOakStandingSign"] = "minecraft:pale_oak_standing_sign";
  MinecraftBlockTypes2["PaleOakTrapdoor"] = "minecraft:pale_oak_trapdoor";
  MinecraftBlockTypes2["PaleOakWallSign"] = "minecraft:pale_oak_wall_sign";
  MinecraftBlockTypes2["PaleOakWood"] = "minecraft:pale_oak_wood";
  MinecraftBlockTypes2["PearlescentFroglight"] = "minecraft:pearlescent_froglight";
  MinecraftBlockTypes2["Peony"] = "minecraft:peony";
  MinecraftBlockTypes2["PetrifiedOakDoubleSlab"] = "minecraft:petrified_oak_double_slab";
  MinecraftBlockTypes2["PetrifiedOakSlab"] = "minecraft:petrified_oak_slab";
  MinecraftBlockTypes2["PiglinHead"] = "minecraft:piglin_head";
  MinecraftBlockTypes2["PinkCandle"] = "minecraft:pink_candle";
  MinecraftBlockTypes2["PinkCandleCake"] = "minecraft:pink_candle_cake";
  MinecraftBlockTypes2["PinkCarpet"] = "minecraft:pink_carpet";
  MinecraftBlockTypes2["PinkConcrete"] = "minecraft:pink_concrete";
  MinecraftBlockTypes2["PinkConcretePowder"] = "minecraft:pink_concrete_powder";
  MinecraftBlockTypes2["PinkGlazedTerracotta"] = "minecraft:pink_glazed_terracotta";
  MinecraftBlockTypes2["PinkPetals"] = "minecraft:pink_petals";
  MinecraftBlockTypes2["PinkShulkerBox"] = "minecraft:pink_shulker_box";
  MinecraftBlockTypes2["PinkStainedGlass"] = "minecraft:pink_stained_glass";
  MinecraftBlockTypes2["PinkStainedGlassPane"] = "minecraft:pink_stained_glass_pane";
  MinecraftBlockTypes2["PinkTerracotta"] = "minecraft:pink_terracotta";
  MinecraftBlockTypes2["PinkTulip"] = "minecraft:pink_tulip";
  MinecraftBlockTypes2["PinkWool"] = "minecraft:pink_wool";
  MinecraftBlockTypes2["Piston"] = "minecraft:piston";
  MinecraftBlockTypes2["PistonArmCollision"] = "minecraft:piston_arm_collision";
  MinecraftBlockTypes2["PitcherCrop"] = "minecraft:pitcher_crop";
  MinecraftBlockTypes2["PitcherPlant"] = "minecraft:pitcher_plant";
  MinecraftBlockTypes2["PlayerHead"] = "minecraft:player_head";
  MinecraftBlockTypes2["Podzol"] = "minecraft:podzol";
  MinecraftBlockTypes2["PointedDripstone"] = "minecraft:pointed_dripstone";
  MinecraftBlockTypes2["PolishedAndesite"] = "minecraft:polished_andesite";
  MinecraftBlockTypes2["PolishedAndesiteDoubleSlab"] = "minecraft:polished_andesite_double_slab";
  MinecraftBlockTypes2["PolishedAndesiteSlab"] = "minecraft:polished_andesite_slab";
  MinecraftBlockTypes2["PolishedAndesiteStairs"] = "minecraft:polished_andesite_stairs";
  MinecraftBlockTypes2["PolishedBasalt"] = "minecraft:polished_basalt";
  MinecraftBlockTypes2["PolishedBlackstone"] = "minecraft:polished_blackstone";
  MinecraftBlockTypes2["PolishedBlackstoneBrickDoubleSlab"] = "minecraft:polished_blackstone_brick_double_slab";
  MinecraftBlockTypes2["PolishedBlackstoneBrickSlab"] = "minecraft:polished_blackstone_brick_slab";
  MinecraftBlockTypes2["PolishedBlackstoneBrickStairs"] = "minecraft:polished_blackstone_brick_stairs";
  MinecraftBlockTypes2["PolishedBlackstoneBrickWall"] = "minecraft:polished_blackstone_brick_wall";
  MinecraftBlockTypes2["PolishedBlackstoneBricks"] = "minecraft:polished_blackstone_bricks";
  MinecraftBlockTypes2["PolishedBlackstoneButton"] = "minecraft:polished_blackstone_button";
  MinecraftBlockTypes2["PolishedBlackstoneDoubleSlab"] = "minecraft:polished_blackstone_double_slab";
  MinecraftBlockTypes2["PolishedBlackstonePressurePlate"] = "minecraft:polished_blackstone_pressure_plate";
  MinecraftBlockTypes2["PolishedBlackstoneSlab"] = "minecraft:polished_blackstone_slab";
  MinecraftBlockTypes2["PolishedBlackstoneStairs"] = "minecraft:polished_blackstone_stairs";
  MinecraftBlockTypes2["PolishedBlackstoneWall"] = "minecraft:polished_blackstone_wall";
  MinecraftBlockTypes2["PolishedCinnabar"] = "minecraft:polished_cinnabar";
  MinecraftBlockTypes2["PolishedCinnabarDoubleSlab"] = "minecraft:polished_cinnabar_double_slab";
  MinecraftBlockTypes2["PolishedCinnabarSlab"] = "minecraft:polished_cinnabar_slab";
  MinecraftBlockTypes2["PolishedCinnabarStairs"] = "minecraft:polished_cinnabar_stairs";
  MinecraftBlockTypes2["PolishedCinnabarWall"] = "minecraft:polished_cinnabar_wall";
  MinecraftBlockTypes2["PolishedDeepslate"] = "minecraft:polished_deepslate";
  MinecraftBlockTypes2["PolishedDeepslateDoubleSlab"] = "minecraft:polished_deepslate_double_slab";
  MinecraftBlockTypes2["PolishedDeepslateSlab"] = "minecraft:polished_deepslate_slab";
  MinecraftBlockTypes2["PolishedDeepslateStairs"] = "minecraft:polished_deepslate_stairs";
  MinecraftBlockTypes2["PolishedDeepslateWall"] = "minecraft:polished_deepslate_wall";
  MinecraftBlockTypes2["PolishedDiorite"] = "minecraft:polished_diorite";
  MinecraftBlockTypes2["PolishedDioriteDoubleSlab"] = "minecraft:polished_diorite_double_slab";
  MinecraftBlockTypes2["PolishedDioriteSlab"] = "minecraft:polished_diorite_slab";
  MinecraftBlockTypes2["PolishedDioriteStairs"] = "minecraft:polished_diorite_stairs";
  MinecraftBlockTypes2["PolishedGranite"] = "minecraft:polished_granite";
  MinecraftBlockTypes2["PolishedGraniteDoubleSlab"] = "minecraft:polished_granite_double_slab";
  MinecraftBlockTypes2["PolishedGraniteSlab"] = "minecraft:polished_granite_slab";
  MinecraftBlockTypes2["PolishedGraniteStairs"] = "minecraft:polished_granite_stairs";
  MinecraftBlockTypes2["PolishedSulfur"] = "minecraft:polished_sulfur";
  MinecraftBlockTypes2["PolishedSulfurDoubleSlab"] = "minecraft:polished_sulfur_double_slab";
  MinecraftBlockTypes2["PolishedSulfurSlab"] = "minecraft:polished_sulfur_slab";
  MinecraftBlockTypes2["PolishedSulfurStairs"] = "minecraft:polished_sulfur_stairs";
  MinecraftBlockTypes2["PolishedSulfurWall"] = "minecraft:polished_sulfur_wall";
  MinecraftBlockTypes2["PolishedTuff"] = "minecraft:polished_tuff";
  MinecraftBlockTypes2["PolishedTuffDoubleSlab"] = "minecraft:polished_tuff_double_slab";
  MinecraftBlockTypes2["PolishedTuffSlab"] = "minecraft:polished_tuff_slab";
  MinecraftBlockTypes2["PolishedTuffStairs"] = "minecraft:polished_tuff_stairs";
  MinecraftBlockTypes2["PolishedTuffWall"] = "minecraft:polished_tuff_wall";
  MinecraftBlockTypes2["Poppy"] = "minecraft:poppy";
  MinecraftBlockTypes2["Portal"] = "minecraft:portal";
  MinecraftBlockTypes2["Potatoes"] = "minecraft:potatoes";
  MinecraftBlockTypes2["PotentSulfur"] = "minecraft:potent_sulfur";
  MinecraftBlockTypes2["PowderSnow"] = "minecraft:powder_snow";
  MinecraftBlockTypes2["PoweredComparator"] = "minecraft:powered_comparator";
  MinecraftBlockTypes2["PoweredRepeater"] = "minecraft:powered_repeater";
  MinecraftBlockTypes2["Prismarine"] = "minecraft:prismarine";
  MinecraftBlockTypes2["PrismarineBrickDoubleSlab"] = "minecraft:prismarine_brick_double_slab";
  MinecraftBlockTypes2["PrismarineBrickSlab"] = "minecraft:prismarine_brick_slab";
  MinecraftBlockTypes2["PrismarineBricks"] = "minecraft:prismarine_bricks";
  MinecraftBlockTypes2["PrismarineBricksStairs"] = "minecraft:prismarine_bricks_stairs";
  MinecraftBlockTypes2["PrismarineDoubleSlab"] = "minecraft:prismarine_double_slab";
  MinecraftBlockTypes2["PrismarineSlab"] = "minecraft:prismarine_slab";
  MinecraftBlockTypes2["PrismarineStairs"] = "minecraft:prismarine_stairs";
  MinecraftBlockTypes2["PrismarineWall"] = "minecraft:prismarine_wall";
  MinecraftBlockTypes2["Pumpkin"] = "minecraft:pumpkin";
  MinecraftBlockTypes2["PumpkinStem"] = "minecraft:pumpkin_stem";
  MinecraftBlockTypes2["PurpleCandle"] = "minecraft:purple_candle";
  MinecraftBlockTypes2["PurpleCandleCake"] = "minecraft:purple_candle_cake";
  MinecraftBlockTypes2["PurpleCarpet"] = "minecraft:purple_carpet";
  MinecraftBlockTypes2["PurpleConcrete"] = "minecraft:purple_concrete";
  MinecraftBlockTypes2["PurpleConcretePowder"] = "minecraft:purple_concrete_powder";
  MinecraftBlockTypes2["PurpleGlazedTerracotta"] = "minecraft:purple_glazed_terracotta";
  MinecraftBlockTypes2["PurpleShulkerBox"] = "minecraft:purple_shulker_box";
  MinecraftBlockTypes2["PurpleStainedGlass"] = "minecraft:purple_stained_glass";
  MinecraftBlockTypes2["PurpleStainedGlassPane"] = "minecraft:purple_stained_glass_pane";
  MinecraftBlockTypes2["PurpleTerracotta"] = "minecraft:purple_terracotta";
  MinecraftBlockTypes2["PurpleWool"] = "minecraft:purple_wool";
  MinecraftBlockTypes2["PurpurBlock"] = "minecraft:purpur_block";
  MinecraftBlockTypes2["PurpurDoubleSlab"] = "minecraft:purpur_double_slab";
  MinecraftBlockTypes2["PurpurPillar"] = "minecraft:purpur_pillar";
  MinecraftBlockTypes2["PurpurSlab"] = "minecraft:purpur_slab";
  MinecraftBlockTypes2["PurpurStairs"] = "minecraft:purpur_stairs";
  MinecraftBlockTypes2["QuartzBlock"] = "minecraft:quartz_block";
  MinecraftBlockTypes2["QuartzBricks"] = "minecraft:quartz_bricks";
  MinecraftBlockTypes2["QuartzDoubleSlab"] = "minecraft:quartz_double_slab";
  MinecraftBlockTypes2["QuartzOre"] = "minecraft:quartz_ore";
  MinecraftBlockTypes2["QuartzPillar"] = "minecraft:quartz_pillar";
  MinecraftBlockTypes2["QuartzSlab"] = "minecraft:quartz_slab";
  MinecraftBlockTypes2["QuartzStairs"] = "minecraft:quartz_stairs";
  MinecraftBlockTypes2["Rail"] = "minecraft:rail";
  MinecraftBlockTypes2["RawCopperBlock"] = "minecraft:raw_copper_block";
  MinecraftBlockTypes2["RawGoldBlock"] = "minecraft:raw_gold_block";
  MinecraftBlockTypes2["RawIronBlock"] = "minecraft:raw_iron_block";
  MinecraftBlockTypes2["RedCandle"] = "minecraft:red_candle";
  MinecraftBlockTypes2["RedCandleCake"] = "minecraft:red_candle_cake";
  MinecraftBlockTypes2["RedCarpet"] = "minecraft:red_carpet";
  MinecraftBlockTypes2["RedConcrete"] = "minecraft:red_concrete";
  MinecraftBlockTypes2["RedConcretePowder"] = "minecraft:red_concrete_powder";
  MinecraftBlockTypes2["RedGlazedTerracotta"] = "minecraft:red_glazed_terracotta";
  MinecraftBlockTypes2["RedMushroom"] = "minecraft:red_mushroom";
  MinecraftBlockTypes2["RedMushroomBlock"] = "minecraft:red_mushroom_block";
  MinecraftBlockTypes2["RedNetherBrick"] = "minecraft:red_nether_brick";
  MinecraftBlockTypes2["RedNetherBrickDoubleSlab"] = "minecraft:red_nether_brick_double_slab";
  MinecraftBlockTypes2["RedNetherBrickSlab"] = "minecraft:red_nether_brick_slab";
  MinecraftBlockTypes2["RedNetherBrickStairs"] = "minecraft:red_nether_brick_stairs";
  MinecraftBlockTypes2["RedNetherBrickWall"] = "minecraft:red_nether_brick_wall";
  MinecraftBlockTypes2["RedSand"] = "minecraft:red_sand";
  MinecraftBlockTypes2["RedSandstone"] = "minecraft:red_sandstone";
  MinecraftBlockTypes2["RedSandstoneDoubleSlab"] = "minecraft:red_sandstone_double_slab";
  MinecraftBlockTypes2["RedSandstoneSlab"] = "minecraft:red_sandstone_slab";
  MinecraftBlockTypes2["RedSandstoneStairs"] = "minecraft:red_sandstone_stairs";
  MinecraftBlockTypes2["RedSandstoneWall"] = "minecraft:red_sandstone_wall";
  MinecraftBlockTypes2["RedShulkerBox"] = "minecraft:red_shulker_box";
  MinecraftBlockTypes2["RedStainedGlass"] = "minecraft:red_stained_glass";
  MinecraftBlockTypes2["RedStainedGlassPane"] = "minecraft:red_stained_glass_pane";
  MinecraftBlockTypes2["RedTerracotta"] = "minecraft:red_terracotta";
  MinecraftBlockTypes2["RedTulip"] = "minecraft:red_tulip";
  MinecraftBlockTypes2["RedWool"] = "minecraft:red_wool";
  MinecraftBlockTypes2["RedstoneBlock"] = "minecraft:redstone_block";
  MinecraftBlockTypes2["RedstoneLamp"] = "minecraft:redstone_lamp";
  MinecraftBlockTypes2["RedstoneOre"] = "minecraft:redstone_ore";
  MinecraftBlockTypes2["RedstoneTorch"] = "minecraft:redstone_torch";
  MinecraftBlockTypes2["RedstoneWire"] = "minecraft:redstone_wire";
  MinecraftBlockTypes2["Reeds"] = "minecraft:reeds";
  MinecraftBlockTypes2["ReinforcedDeepslate"] = "minecraft:reinforced_deepslate";
  MinecraftBlockTypes2["RepeatingCommandBlock"] = "minecraft:repeating_command_block";
  MinecraftBlockTypes2["ResinBlock"] = "minecraft:resin_block";
  MinecraftBlockTypes2["ResinBrickDoubleSlab"] = "minecraft:resin_brick_double_slab";
  MinecraftBlockTypes2["ResinBrickSlab"] = "minecraft:resin_brick_slab";
  MinecraftBlockTypes2["ResinBrickStairs"] = "minecraft:resin_brick_stairs";
  MinecraftBlockTypes2["ResinBrickWall"] = "minecraft:resin_brick_wall";
  MinecraftBlockTypes2["ResinBricks"] = "minecraft:resin_bricks";
  MinecraftBlockTypes2["ResinClump"] = "minecraft:resin_clump";
  MinecraftBlockTypes2["RespawnAnchor"] = "minecraft:respawn_anchor";
  MinecraftBlockTypes2["RoseBush"] = "minecraft:rose_bush";
  MinecraftBlockTypes2["Sand"] = "minecraft:sand";
  MinecraftBlockTypes2["Sandstone"] = "minecraft:sandstone";
  MinecraftBlockTypes2["SandstoneDoubleSlab"] = "minecraft:sandstone_double_slab";
  MinecraftBlockTypes2["SandstoneSlab"] = "minecraft:sandstone_slab";
  MinecraftBlockTypes2["SandstoneStairs"] = "minecraft:sandstone_stairs";
  MinecraftBlockTypes2["SandstoneWall"] = "minecraft:sandstone_wall";
  MinecraftBlockTypes2["Scaffolding"] = "minecraft:scaffolding";
  MinecraftBlockTypes2["Sculk"] = "minecraft:sculk";
  MinecraftBlockTypes2["SculkCatalyst"] = "minecraft:sculk_catalyst";
  MinecraftBlockTypes2["SculkSensor"] = "minecraft:sculk_sensor";
  MinecraftBlockTypes2["SculkShrieker"] = "minecraft:sculk_shrieker";
  MinecraftBlockTypes2["SculkVein"] = "minecraft:sculk_vein";
  MinecraftBlockTypes2["SeaLantern"] = "minecraft:sea_lantern";
  MinecraftBlockTypes2["SeaPickle"] = "minecraft:sea_pickle";
  MinecraftBlockTypes2["Seagrass"] = "minecraft:seagrass";
  MinecraftBlockTypes2["ShortDryGrass"] = "minecraft:short_dry_grass";
  MinecraftBlockTypes2["ShortGrass"] = "minecraft:short_grass";
  MinecraftBlockTypes2["Shroomlight"] = "minecraft:shroomlight";
  MinecraftBlockTypes2["SilverGlazedTerracotta"] = "minecraft:silver_glazed_terracotta";
  MinecraftBlockTypes2["SkeletonSkull"] = "minecraft:skeleton_skull";
  MinecraftBlockTypes2["Slime"] = "minecraft:slime";
  MinecraftBlockTypes2["SmallAmethystBud"] = "minecraft:small_amethyst_bud";
  MinecraftBlockTypes2["SmallDripleafBlock"] = "minecraft:small_dripleaf_block";
  MinecraftBlockTypes2["SmithingTable"] = "minecraft:smithing_table";
  MinecraftBlockTypes2["Smoker"] = "minecraft:smoker";
  MinecraftBlockTypes2["SmoothBasalt"] = "minecraft:smooth_basalt";
  MinecraftBlockTypes2["SmoothQuartz"] = "minecraft:smooth_quartz";
  MinecraftBlockTypes2["SmoothQuartzDoubleSlab"] = "minecraft:smooth_quartz_double_slab";
  MinecraftBlockTypes2["SmoothQuartzSlab"] = "minecraft:smooth_quartz_slab";
  MinecraftBlockTypes2["SmoothQuartzStairs"] = "minecraft:smooth_quartz_stairs";
  MinecraftBlockTypes2["SmoothRedSandstone"] = "minecraft:smooth_red_sandstone";
  MinecraftBlockTypes2["SmoothRedSandstoneDoubleSlab"] = "minecraft:smooth_red_sandstone_double_slab";
  MinecraftBlockTypes2["SmoothRedSandstoneSlab"] = "minecraft:smooth_red_sandstone_slab";
  MinecraftBlockTypes2["SmoothRedSandstoneStairs"] = "minecraft:smooth_red_sandstone_stairs";
  MinecraftBlockTypes2["SmoothSandstone"] = "minecraft:smooth_sandstone";
  MinecraftBlockTypes2["SmoothSandstoneDoubleSlab"] = "minecraft:smooth_sandstone_double_slab";
  MinecraftBlockTypes2["SmoothSandstoneSlab"] = "minecraft:smooth_sandstone_slab";
  MinecraftBlockTypes2["SmoothSandstoneStairs"] = "minecraft:smooth_sandstone_stairs";
  MinecraftBlockTypes2["SmoothStone"] = "minecraft:smooth_stone";
  MinecraftBlockTypes2["SmoothStoneDoubleSlab"] = "minecraft:smooth_stone_double_slab";
  MinecraftBlockTypes2["SmoothStoneSlab"] = "minecraft:smooth_stone_slab";
  MinecraftBlockTypes2["SnifferEgg"] = "minecraft:sniffer_egg";
  MinecraftBlockTypes2["Snow"] = "minecraft:snow";
  MinecraftBlockTypes2["SnowLayer"] = "minecraft:snow_layer";
  MinecraftBlockTypes2["SoulCampfire"] = "minecraft:soul_campfire";
  MinecraftBlockTypes2["SoulFire"] = "minecraft:soul_fire";
  MinecraftBlockTypes2["SoulLantern"] = "minecraft:soul_lantern";
  MinecraftBlockTypes2["SoulSand"] = "minecraft:soul_sand";
  MinecraftBlockTypes2["SoulSoil"] = "minecraft:soul_soil";
  MinecraftBlockTypes2["SoulTorch"] = "minecraft:soul_torch";
  MinecraftBlockTypes2["Sponge"] = "minecraft:sponge";
  MinecraftBlockTypes2["SporeBlossom"] = "minecraft:spore_blossom";
  MinecraftBlockTypes2["SpruceButton"] = "minecraft:spruce_button";
  MinecraftBlockTypes2["SpruceDoor"] = "minecraft:spruce_door";
  MinecraftBlockTypes2["SpruceDoubleSlab"] = "minecraft:spruce_double_slab";
  MinecraftBlockTypes2["SpruceFence"] = "minecraft:spruce_fence";
  MinecraftBlockTypes2["SpruceFenceGate"] = "minecraft:spruce_fence_gate";
  MinecraftBlockTypes2["SpruceHangingSign"] = "minecraft:spruce_hanging_sign";
  MinecraftBlockTypes2["SpruceLeaves"] = "minecraft:spruce_leaves";
  MinecraftBlockTypes2["SpruceLog"] = "minecraft:spruce_log";
  MinecraftBlockTypes2["SprucePlanks"] = "minecraft:spruce_planks";
  MinecraftBlockTypes2["SprucePressurePlate"] = "minecraft:spruce_pressure_plate";
  MinecraftBlockTypes2["SpruceSapling"] = "minecraft:spruce_sapling";
  MinecraftBlockTypes2["SpruceShelf"] = "minecraft:spruce_shelf";
  MinecraftBlockTypes2["SpruceSlab"] = "minecraft:spruce_slab";
  MinecraftBlockTypes2["SpruceStairs"] = "minecraft:spruce_stairs";
  MinecraftBlockTypes2["SpruceStandingSign"] = "minecraft:spruce_standing_sign";
  MinecraftBlockTypes2["SpruceTrapdoor"] = "minecraft:spruce_trapdoor";
  MinecraftBlockTypes2["SpruceWallSign"] = "minecraft:spruce_wall_sign";
  MinecraftBlockTypes2["SpruceWood"] = "minecraft:spruce_wood";
  MinecraftBlockTypes2["StandingBanner"] = "minecraft:standing_banner";
  MinecraftBlockTypes2["StandingSign"] = "minecraft:standing_sign";
  MinecraftBlockTypes2["StickyPiston"] = "minecraft:sticky_piston";
  MinecraftBlockTypes2["StickyPistonArmCollision"] = "minecraft:sticky_piston_arm_collision";
  MinecraftBlockTypes2["Stone"] = "minecraft:stone";
  MinecraftBlockTypes2["StoneBrickDoubleSlab"] = "minecraft:stone_brick_double_slab";
  MinecraftBlockTypes2["StoneBrickSlab"] = "minecraft:stone_brick_slab";
  MinecraftBlockTypes2["StoneBrickStairs"] = "minecraft:stone_brick_stairs";
  MinecraftBlockTypes2["StoneBrickWall"] = "minecraft:stone_brick_wall";
  MinecraftBlockTypes2["StoneBricks"] = "minecraft:stone_bricks";
  MinecraftBlockTypes2["StoneButton"] = "minecraft:stone_button";
  MinecraftBlockTypes2["StonePressurePlate"] = "minecraft:stone_pressure_plate";
  MinecraftBlockTypes2["StoneStairs"] = "minecraft:stone_stairs";
  MinecraftBlockTypes2["StonecutterBlock"] = "minecraft:stonecutter_block";
  MinecraftBlockTypes2["StrippedAcaciaLog"] = "minecraft:stripped_acacia_log";
  MinecraftBlockTypes2["StrippedAcaciaWood"] = "minecraft:stripped_acacia_wood";
  MinecraftBlockTypes2["StrippedBambooBlock"] = "minecraft:stripped_bamboo_block";
  MinecraftBlockTypes2["StrippedBirchLog"] = "minecraft:stripped_birch_log";
  MinecraftBlockTypes2["StrippedBirchWood"] = "minecraft:stripped_birch_wood";
  MinecraftBlockTypes2["StrippedCherryLog"] = "minecraft:stripped_cherry_log";
  MinecraftBlockTypes2["StrippedCherryWood"] = "minecraft:stripped_cherry_wood";
  MinecraftBlockTypes2["StrippedCrimsonHyphae"] = "minecraft:stripped_crimson_hyphae";
  MinecraftBlockTypes2["StrippedCrimsonStem"] = "minecraft:stripped_crimson_stem";
  MinecraftBlockTypes2["StrippedDarkOakLog"] = "minecraft:stripped_dark_oak_log";
  MinecraftBlockTypes2["StrippedDarkOakWood"] = "minecraft:stripped_dark_oak_wood";
  MinecraftBlockTypes2["StrippedJungleLog"] = "minecraft:stripped_jungle_log";
  MinecraftBlockTypes2["StrippedJungleWood"] = "minecraft:stripped_jungle_wood";
  MinecraftBlockTypes2["StrippedMangroveLog"] = "minecraft:stripped_mangrove_log";
  MinecraftBlockTypes2["StrippedMangroveWood"] = "minecraft:stripped_mangrove_wood";
  MinecraftBlockTypes2["StrippedOakLog"] = "minecraft:stripped_oak_log";
  MinecraftBlockTypes2["StrippedOakWood"] = "minecraft:stripped_oak_wood";
  MinecraftBlockTypes2["StrippedPaleOakLog"] = "minecraft:stripped_pale_oak_log";
  MinecraftBlockTypes2["StrippedPaleOakWood"] = "minecraft:stripped_pale_oak_wood";
  MinecraftBlockTypes2["StrippedSpruceLog"] = "minecraft:stripped_spruce_log";
  MinecraftBlockTypes2["StrippedSpruceWood"] = "minecraft:stripped_spruce_wood";
  MinecraftBlockTypes2["StrippedWarpedHyphae"] = "minecraft:stripped_warped_hyphae";
  MinecraftBlockTypes2["StrippedWarpedStem"] = "minecraft:stripped_warped_stem";
  MinecraftBlockTypes2["StructureBlock"] = "minecraft:structure_block";
  MinecraftBlockTypes2["StructureVoid"] = "minecraft:structure_void";
  MinecraftBlockTypes2["Sulfur"] = "minecraft:sulfur";
  MinecraftBlockTypes2["SulfurBrickDoubleSlab"] = "minecraft:sulfur_brick_double_slab";
  MinecraftBlockTypes2["SulfurBrickSlab"] = "minecraft:sulfur_brick_slab";
  MinecraftBlockTypes2["SulfurBrickStairs"] = "minecraft:sulfur_brick_stairs";
  MinecraftBlockTypes2["SulfurBrickWall"] = "minecraft:sulfur_brick_wall";
  MinecraftBlockTypes2["SulfurBricks"] = "minecraft:sulfur_bricks";
  MinecraftBlockTypes2["SulfurDoubleSlab"] = "minecraft:sulfur_double_slab";
  MinecraftBlockTypes2["SulfurSlab"] = "minecraft:sulfur_slab";
  MinecraftBlockTypes2["SulfurStairs"] = "minecraft:sulfur_stairs";
  MinecraftBlockTypes2["SulfurWall"] = "minecraft:sulfur_wall";
  MinecraftBlockTypes2["Sunflower"] = "minecraft:sunflower";
  MinecraftBlockTypes2["SuspiciousGravel"] = "minecraft:suspicious_gravel";
  MinecraftBlockTypes2["SuspiciousSand"] = "minecraft:suspicious_sand";
  MinecraftBlockTypes2["SweetBerryBush"] = "minecraft:sweet_berry_bush";
  MinecraftBlockTypes2["TallDryGrass"] = "minecraft:tall_dry_grass";
  MinecraftBlockTypes2["TallGrass"] = "minecraft:tall_grass";
  MinecraftBlockTypes2["Target"] = "minecraft:target";
  MinecraftBlockTypes2["TintedGlass"] = "minecraft:tinted_glass";
  MinecraftBlockTypes2["Tnt"] = "minecraft:tnt";
  MinecraftBlockTypes2["Torch"] = "minecraft:torch";
  MinecraftBlockTypes2["Torchflower"] = "minecraft:torchflower";
  MinecraftBlockTypes2["TorchflowerCrop"] = "minecraft:torchflower_crop";
  MinecraftBlockTypes2["Trapdoor"] = "minecraft:trapdoor";
  MinecraftBlockTypes2["TrappedChest"] = "minecraft:trapped_chest";
  MinecraftBlockTypes2["TrialSpawner"] = "minecraft:trial_spawner";
  MinecraftBlockTypes2["TripWire"] = "minecraft:trip_wire";
  MinecraftBlockTypes2["TripwireHook"] = "minecraft:tripwire_hook";
  MinecraftBlockTypes2["TubeCoral"] = "minecraft:tube_coral";
  MinecraftBlockTypes2["TubeCoralBlock"] = "minecraft:tube_coral_block";
  MinecraftBlockTypes2["TubeCoralFan"] = "minecraft:tube_coral_fan";
  MinecraftBlockTypes2["TubeCoralWallFan"] = "minecraft:tube_coral_wall_fan";
  MinecraftBlockTypes2["Tuff"] = "minecraft:tuff";
  MinecraftBlockTypes2["TuffBrickDoubleSlab"] = "minecraft:tuff_brick_double_slab";
  MinecraftBlockTypes2["TuffBrickSlab"] = "minecraft:tuff_brick_slab";
  MinecraftBlockTypes2["TuffBrickStairs"] = "minecraft:tuff_brick_stairs";
  MinecraftBlockTypes2["TuffBrickWall"] = "minecraft:tuff_brick_wall";
  MinecraftBlockTypes2["TuffBricks"] = "minecraft:tuff_bricks";
  MinecraftBlockTypes2["TuffDoubleSlab"] = "minecraft:tuff_double_slab";
  MinecraftBlockTypes2["TuffSlab"] = "minecraft:tuff_slab";
  MinecraftBlockTypes2["TuffStairs"] = "minecraft:tuff_stairs";
  MinecraftBlockTypes2["TuffWall"] = "minecraft:tuff_wall";
  MinecraftBlockTypes2["TurtleEgg"] = "minecraft:turtle_egg";
  MinecraftBlockTypes2["TwistingVines"] = "minecraft:twisting_vines";
  MinecraftBlockTypes2["UnderwaterTnt"] = "minecraft:underwater_tnt";
  MinecraftBlockTypes2["UnderwaterTorch"] = "minecraft:underwater_torch";
  MinecraftBlockTypes2["UndyedShulkerBox"] = "minecraft:undyed_shulker_box";
  MinecraftBlockTypes2["Unknown"] = "minecraft:unknown";
  MinecraftBlockTypes2["UnlitRedstoneTorch"] = "minecraft:unlit_redstone_torch";
  MinecraftBlockTypes2["UnpoweredComparator"] = "minecraft:unpowered_comparator";
  MinecraftBlockTypes2["UnpoweredRepeater"] = "minecraft:unpowered_repeater";
  MinecraftBlockTypes2["Vault"] = "minecraft:vault";
  MinecraftBlockTypes2["VerdantFroglight"] = "minecraft:verdant_froglight";
  MinecraftBlockTypes2["Vine"] = "minecraft:vine";
  MinecraftBlockTypes2["WallBanner"] = "minecraft:wall_banner";
  MinecraftBlockTypes2["WallSign"] = "minecraft:wall_sign";
  MinecraftBlockTypes2["WarpedButton"] = "minecraft:warped_button";
  MinecraftBlockTypes2["WarpedDoor"] = "minecraft:warped_door";
  MinecraftBlockTypes2["WarpedDoubleSlab"] = "minecraft:warped_double_slab";
  MinecraftBlockTypes2["WarpedFence"] = "minecraft:warped_fence";
  MinecraftBlockTypes2["WarpedFenceGate"] = "minecraft:warped_fence_gate";
  MinecraftBlockTypes2["WarpedFungus"] = "minecraft:warped_fungus";
  MinecraftBlockTypes2["WarpedHangingSign"] = "minecraft:warped_hanging_sign";
  MinecraftBlockTypes2["WarpedHyphae"] = "minecraft:warped_hyphae";
  MinecraftBlockTypes2["WarpedNylium"] = "minecraft:warped_nylium";
  MinecraftBlockTypes2["WarpedPlanks"] = "minecraft:warped_planks";
  MinecraftBlockTypes2["WarpedPressurePlate"] = "minecraft:warped_pressure_plate";
  MinecraftBlockTypes2["WarpedRoots"] = "minecraft:warped_roots";
  MinecraftBlockTypes2["WarpedShelf"] = "minecraft:warped_shelf";
  MinecraftBlockTypes2["WarpedSlab"] = "minecraft:warped_slab";
  MinecraftBlockTypes2["WarpedStairs"] = "minecraft:warped_stairs";
  MinecraftBlockTypes2["WarpedStandingSign"] = "minecraft:warped_standing_sign";
  MinecraftBlockTypes2["WarpedStem"] = "minecraft:warped_stem";
  MinecraftBlockTypes2["WarpedTrapdoor"] = "minecraft:warped_trapdoor";
  MinecraftBlockTypes2["WarpedWallSign"] = "minecraft:warped_wall_sign";
  MinecraftBlockTypes2["WarpedWartBlock"] = "minecraft:warped_wart_block";
  MinecraftBlockTypes2["Water"] = "minecraft:water";
  MinecraftBlockTypes2["Waterlily"] = "minecraft:waterlily";
  MinecraftBlockTypes2["WaxedChiseledCopper"] = "minecraft:waxed_chiseled_copper";
  MinecraftBlockTypes2["WaxedCopper"] = "minecraft:waxed_copper";
  MinecraftBlockTypes2["WaxedCopperBars"] = "minecraft:waxed_copper_bars";
  MinecraftBlockTypes2["WaxedCopperBulb"] = "minecraft:waxed_copper_bulb";
  MinecraftBlockTypes2["WaxedCopperChain"] = "minecraft:waxed_copper_chain";
  MinecraftBlockTypes2["WaxedCopperChest"] = "minecraft:waxed_copper_chest";
  MinecraftBlockTypes2["WaxedCopperDoor"] = "minecraft:waxed_copper_door";
  MinecraftBlockTypes2["WaxedCopperGolemStatue"] = "minecraft:waxed_copper_golem_statue";
  MinecraftBlockTypes2["WaxedCopperGrate"] = "minecraft:waxed_copper_grate";
  MinecraftBlockTypes2["WaxedCopperLantern"] = "minecraft:waxed_copper_lantern";
  MinecraftBlockTypes2["WaxedCopperTrapdoor"] = "minecraft:waxed_copper_trapdoor";
  MinecraftBlockTypes2["WaxedCutCopper"] = "minecraft:waxed_cut_copper";
  MinecraftBlockTypes2["WaxedCutCopperSlab"] = "minecraft:waxed_cut_copper_slab";
  MinecraftBlockTypes2["WaxedCutCopperStairs"] = "minecraft:waxed_cut_copper_stairs";
  MinecraftBlockTypes2["WaxedDoubleCutCopperSlab"] = "minecraft:waxed_double_cut_copper_slab";
  MinecraftBlockTypes2["WaxedExposedChiseledCopper"] = "minecraft:waxed_exposed_chiseled_copper";
  MinecraftBlockTypes2["WaxedExposedCopper"] = "minecraft:waxed_exposed_copper";
  MinecraftBlockTypes2["WaxedExposedCopperBars"] = "minecraft:waxed_exposed_copper_bars";
  MinecraftBlockTypes2["WaxedExposedCopperBulb"] = "minecraft:waxed_exposed_copper_bulb";
  MinecraftBlockTypes2["WaxedExposedCopperChain"] = "minecraft:waxed_exposed_copper_chain";
  MinecraftBlockTypes2["WaxedExposedCopperChest"] = "minecraft:waxed_exposed_copper_chest";
  MinecraftBlockTypes2["WaxedExposedCopperDoor"] = "minecraft:waxed_exposed_copper_door";
  MinecraftBlockTypes2["WaxedExposedCopperGolemStatue"] = "minecraft:waxed_exposed_copper_golem_statue";
  MinecraftBlockTypes2["WaxedExposedCopperGrate"] = "minecraft:waxed_exposed_copper_grate";
  MinecraftBlockTypes2["WaxedExposedCopperLantern"] = "minecraft:waxed_exposed_copper_lantern";
  MinecraftBlockTypes2["WaxedExposedCopperTrapdoor"] = "minecraft:waxed_exposed_copper_trapdoor";
  MinecraftBlockTypes2["WaxedExposedCutCopper"] = "minecraft:waxed_exposed_cut_copper";
  MinecraftBlockTypes2["WaxedExposedCutCopperSlab"] = "minecraft:waxed_exposed_cut_copper_slab";
  MinecraftBlockTypes2["WaxedExposedCutCopperStairs"] = "minecraft:waxed_exposed_cut_copper_stairs";
  MinecraftBlockTypes2["WaxedExposedDoubleCutCopperSlab"] = "minecraft:waxed_exposed_double_cut_copper_slab";
  MinecraftBlockTypes2["WaxedExposedLightningRod"] = "minecraft:waxed_exposed_lightning_rod";
  MinecraftBlockTypes2["WaxedLightningRod"] = "minecraft:waxed_lightning_rod";
  MinecraftBlockTypes2["WaxedOxidizedChiseledCopper"] = "minecraft:waxed_oxidized_chiseled_copper";
  MinecraftBlockTypes2["WaxedOxidizedCopper"] = "minecraft:waxed_oxidized_copper";
  MinecraftBlockTypes2["WaxedOxidizedCopperBars"] = "minecraft:waxed_oxidized_copper_bars";
  MinecraftBlockTypes2["WaxedOxidizedCopperBulb"] = "minecraft:waxed_oxidized_copper_bulb";
  MinecraftBlockTypes2["WaxedOxidizedCopperChain"] = "minecraft:waxed_oxidized_copper_chain";
  MinecraftBlockTypes2["WaxedOxidizedCopperChest"] = "minecraft:waxed_oxidized_copper_chest";
  MinecraftBlockTypes2["WaxedOxidizedCopperDoor"] = "minecraft:waxed_oxidized_copper_door";
  MinecraftBlockTypes2["WaxedOxidizedCopperGolemStatue"] = "minecraft:waxed_oxidized_copper_golem_statue";
  MinecraftBlockTypes2["WaxedOxidizedCopperGrate"] = "minecraft:waxed_oxidized_copper_grate";
  MinecraftBlockTypes2["WaxedOxidizedCopperLantern"] = "minecraft:waxed_oxidized_copper_lantern";
  MinecraftBlockTypes2["WaxedOxidizedCopperTrapdoor"] = "minecraft:waxed_oxidized_copper_trapdoor";
  MinecraftBlockTypes2["WaxedOxidizedCutCopper"] = "minecraft:waxed_oxidized_cut_copper";
  MinecraftBlockTypes2["WaxedOxidizedCutCopperSlab"] = "minecraft:waxed_oxidized_cut_copper_slab";
  MinecraftBlockTypes2["WaxedOxidizedCutCopperStairs"] = "minecraft:waxed_oxidized_cut_copper_stairs";
  MinecraftBlockTypes2["WaxedOxidizedDoubleCutCopperSlab"] = "minecraft:waxed_oxidized_double_cut_copper_slab";
  MinecraftBlockTypes2["WaxedOxidizedLightningRod"] = "minecraft:waxed_oxidized_lightning_rod";
  MinecraftBlockTypes2["WaxedWeatheredChiseledCopper"] = "minecraft:waxed_weathered_chiseled_copper";
  MinecraftBlockTypes2["WaxedWeatheredCopper"] = "minecraft:waxed_weathered_copper";
  MinecraftBlockTypes2["WaxedWeatheredCopperBars"] = "minecraft:waxed_weathered_copper_bars";
  MinecraftBlockTypes2["WaxedWeatheredCopperBulb"] = "minecraft:waxed_weathered_copper_bulb";
  MinecraftBlockTypes2["WaxedWeatheredCopperChain"] = "minecraft:waxed_weathered_copper_chain";
  MinecraftBlockTypes2["WaxedWeatheredCopperChest"] = "minecraft:waxed_weathered_copper_chest";
  MinecraftBlockTypes2["WaxedWeatheredCopperDoor"] = "minecraft:waxed_weathered_copper_door";
  MinecraftBlockTypes2["WaxedWeatheredCopperGolemStatue"] = "minecraft:waxed_weathered_copper_golem_statue";
  MinecraftBlockTypes2["WaxedWeatheredCopperGrate"] = "minecraft:waxed_weathered_copper_grate";
  MinecraftBlockTypes2["WaxedWeatheredCopperLantern"] = "minecraft:waxed_weathered_copper_lantern";
  MinecraftBlockTypes2["WaxedWeatheredCopperTrapdoor"] = "minecraft:waxed_weathered_copper_trapdoor";
  MinecraftBlockTypes2["WaxedWeatheredCutCopper"] = "minecraft:waxed_weathered_cut_copper";
  MinecraftBlockTypes2["WaxedWeatheredCutCopperSlab"] = "minecraft:waxed_weathered_cut_copper_slab";
  MinecraftBlockTypes2["WaxedWeatheredCutCopperStairs"] = "minecraft:waxed_weathered_cut_copper_stairs";
  MinecraftBlockTypes2["WaxedWeatheredDoubleCutCopperSlab"] = "minecraft:waxed_weathered_double_cut_copper_slab";
  MinecraftBlockTypes2["WaxedWeatheredLightningRod"] = "minecraft:waxed_weathered_lightning_rod";
  MinecraftBlockTypes2["WeatheredChiseledCopper"] = "minecraft:weathered_chiseled_copper";
  MinecraftBlockTypes2["WeatheredCopper"] = "minecraft:weathered_copper";
  MinecraftBlockTypes2["WeatheredCopperBars"] = "minecraft:weathered_copper_bars";
  MinecraftBlockTypes2["WeatheredCopperBulb"] = "minecraft:weathered_copper_bulb";
  MinecraftBlockTypes2["WeatheredCopperChain"] = "minecraft:weathered_copper_chain";
  MinecraftBlockTypes2["WeatheredCopperChest"] = "minecraft:weathered_copper_chest";
  MinecraftBlockTypes2["WeatheredCopperDoor"] = "minecraft:weathered_copper_door";
  MinecraftBlockTypes2["WeatheredCopperGolemStatue"] = "minecraft:weathered_copper_golem_statue";
  MinecraftBlockTypes2["WeatheredCopperGrate"] = "minecraft:weathered_copper_grate";
  MinecraftBlockTypes2["WeatheredCopperLantern"] = "minecraft:weathered_copper_lantern";
  MinecraftBlockTypes2["WeatheredCopperTrapdoor"] = "minecraft:weathered_copper_trapdoor";
  MinecraftBlockTypes2["WeatheredCutCopper"] = "minecraft:weathered_cut_copper";
  MinecraftBlockTypes2["WeatheredCutCopperSlab"] = "minecraft:weathered_cut_copper_slab";
  MinecraftBlockTypes2["WeatheredCutCopperStairs"] = "minecraft:weathered_cut_copper_stairs";
  MinecraftBlockTypes2["WeatheredDoubleCutCopperSlab"] = "minecraft:weathered_double_cut_copper_slab";
  MinecraftBlockTypes2["WeatheredLightningRod"] = "minecraft:weathered_lightning_rod";
  MinecraftBlockTypes2["Web"] = "minecraft:web";
  MinecraftBlockTypes2["WeepingVines"] = "minecraft:weeping_vines";
  MinecraftBlockTypes2["WetSponge"] = "minecraft:wet_sponge";
  MinecraftBlockTypes2["Wheat"] = "minecraft:wheat";
  MinecraftBlockTypes2["WhiteCandle"] = "minecraft:white_candle";
  MinecraftBlockTypes2["WhiteCandleCake"] = "minecraft:white_candle_cake";
  MinecraftBlockTypes2["WhiteCarpet"] = "minecraft:white_carpet";
  MinecraftBlockTypes2["WhiteConcrete"] = "minecraft:white_concrete";
  MinecraftBlockTypes2["WhiteConcretePowder"] = "minecraft:white_concrete_powder";
  MinecraftBlockTypes2["WhiteGlazedTerracotta"] = "minecraft:white_glazed_terracotta";
  MinecraftBlockTypes2["WhiteShulkerBox"] = "minecraft:white_shulker_box";
  MinecraftBlockTypes2["WhiteStainedGlass"] = "minecraft:white_stained_glass";
  MinecraftBlockTypes2["WhiteStainedGlassPane"] = "minecraft:white_stained_glass_pane";
  MinecraftBlockTypes2["WhiteTerracotta"] = "minecraft:white_terracotta";
  MinecraftBlockTypes2["WhiteTulip"] = "minecraft:white_tulip";
  MinecraftBlockTypes2["WhiteWool"] = "minecraft:white_wool";
  MinecraftBlockTypes2["Wildflowers"] = "minecraft:wildflowers";
  MinecraftBlockTypes2["WitherRose"] = "minecraft:wither_rose";
  MinecraftBlockTypes2["WitherSkeletonSkull"] = "minecraft:wither_skeleton_skull";
  MinecraftBlockTypes2["WoodenButton"] = "minecraft:wooden_button";
  MinecraftBlockTypes2["WoodenDoor"] = "minecraft:wooden_door";
  MinecraftBlockTypes2["WoodenPressurePlate"] = "minecraft:wooden_pressure_plate";
  MinecraftBlockTypes2["YellowCandle"] = "minecraft:yellow_candle";
  MinecraftBlockTypes2["YellowCandleCake"] = "minecraft:yellow_candle_cake";
  MinecraftBlockTypes2["YellowCarpet"] = "minecraft:yellow_carpet";
  MinecraftBlockTypes2["YellowConcrete"] = "minecraft:yellow_concrete";
  MinecraftBlockTypes2["YellowConcretePowder"] = "minecraft:yellow_concrete_powder";
  MinecraftBlockTypes2["YellowGlazedTerracotta"] = "minecraft:yellow_glazed_terracotta";
  MinecraftBlockTypes2["YellowShulkerBox"] = "minecraft:yellow_shulker_box";
  MinecraftBlockTypes2["YellowStainedGlass"] = "minecraft:yellow_stained_glass";
  MinecraftBlockTypes2["YellowStainedGlassPane"] = "minecraft:yellow_stained_glass_pane";
  MinecraftBlockTypes2["YellowTerracotta"] = "minecraft:yellow_terracotta";
  MinecraftBlockTypes2["YellowWool"] = "minecraft:yellow_wool";
  MinecraftBlockTypes2["ZombieHead"] = "minecraft:zombie_head";
  return MinecraftBlockTypes2;
})(MinecraftBlockTypes || {});
var MinecraftCameraPresetsTypes = ((MinecraftCameraPresetsTypes2) => {
  MinecraftCameraPresetsTypes2["ControlSchemeCamera"] = "minecraft:control_scheme_camera";
  MinecraftCameraPresetsTypes2["FirstPerson"] = "minecraft:first_person";
  MinecraftCameraPresetsTypes2["FixedBoom"] = "minecraft:fixed_boom";
  MinecraftCameraPresetsTypes2["FollowOrbit"] = "minecraft:follow_orbit";
  MinecraftCameraPresetsTypes2["Free"] = "minecraft:free";
  MinecraftCameraPresetsTypes2["ThirdPerson"] = "minecraft:third_person";
  MinecraftCameraPresetsTypes2["ThirdPersonFront"] = "minecraft:third_person_front";
  return MinecraftCameraPresetsTypes2;
})(MinecraftCameraPresetsTypes || {});
var MinecraftCooldownCategoryTypes = ((MinecraftCooldownCategoryTypes2) => {
  MinecraftCooldownCategoryTypes2["Chorusfruit"] = "minecraft:chorusfruit";
  MinecraftCooldownCategoryTypes2["EnderPearl"] = "minecraft:ender_pearl";
  MinecraftCooldownCategoryTypes2["GoatHorn"] = "minecraft:goat_horn";
  MinecraftCooldownCategoryTypes2["Shield"] = "minecraft:shield";
  MinecraftCooldownCategoryTypes2["Spear"] = "minecraft:spear";
  MinecraftCooldownCategoryTypes2["WindCharge"] = "minecraft:wind_charge";
  return MinecraftCooldownCategoryTypes2;
})(MinecraftCooldownCategoryTypes || {});
var MinecraftDimensionTypes = ((MinecraftDimensionTypes2) => {
  MinecraftDimensionTypes2["Nether"] = "minecraft:nether";
  MinecraftDimensionTypes2["Overworld"] = "minecraft:overworld";
  MinecraftDimensionTypes2["TheEnd"] = "minecraft:the_end";
  return MinecraftDimensionTypes2;
})(MinecraftDimensionTypes || {});
var MinecraftEffectTypes = ((MinecraftEffectTypes2) => {
  MinecraftEffectTypes2["Absorption"] = "minecraft:absorption";
  MinecraftEffectTypes2["BadOmen"] = "minecraft:bad_omen";
  MinecraftEffectTypes2["Blindness"] = "minecraft:blindness";
  MinecraftEffectTypes2["BreathOfTheNautilus"] = "minecraft:breath_of_the_nautilus";
  MinecraftEffectTypes2["ConduitPower"] = "minecraft:conduit_power";
  MinecraftEffectTypes2["Darkness"] = "minecraft:darkness";
  MinecraftEffectTypes2["FatalPoison"] = "minecraft:fatal_poison";
  MinecraftEffectTypes2["FireResistance"] = "minecraft:fire_resistance";
  MinecraftEffectTypes2["Haste"] = "minecraft:haste";
  MinecraftEffectTypes2["HealthBoost"] = "minecraft:health_boost";
  MinecraftEffectTypes2["Hunger"] = "minecraft:hunger";
  MinecraftEffectTypes2["Infested"] = "minecraft:infested";
  MinecraftEffectTypes2["InstantDamage"] = "minecraft:instant_damage";
  MinecraftEffectTypes2["InstantHealth"] = "minecraft:instant_health";
  MinecraftEffectTypes2["Invisibility"] = "minecraft:invisibility";
  MinecraftEffectTypes2["JumpBoost"] = "minecraft:jump_boost";
  MinecraftEffectTypes2["Levitation"] = "minecraft:levitation";
  MinecraftEffectTypes2["MiningFatigue"] = "minecraft:mining_fatigue";
  MinecraftEffectTypes2["Nausea"] = "minecraft:nausea";
  MinecraftEffectTypes2["NightVision"] = "minecraft:night_vision";
  MinecraftEffectTypes2["Oozing"] = "minecraft:oozing";
  MinecraftEffectTypes2["Poison"] = "minecraft:poison";
  MinecraftEffectTypes2["RaidOmen"] = "minecraft:raid_omen";
  MinecraftEffectTypes2["Regeneration"] = "minecraft:regeneration";
  MinecraftEffectTypes2["Resistance"] = "minecraft:resistance";
  MinecraftEffectTypes2["Saturation"] = "minecraft:saturation";
  MinecraftEffectTypes2["SlowFalling"] = "minecraft:slow_falling";
  MinecraftEffectTypes2["Slowness"] = "minecraft:slowness";
  MinecraftEffectTypes2["Speed"] = "minecraft:speed";
  MinecraftEffectTypes2["Strength"] = "minecraft:strength";
  MinecraftEffectTypes2["TrialOmen"] = "minecraft:trial_omen";
  MinecraftEffectTypes2["VillageHero"] = "minecraft:village_hero";
  MinecraftEffectTypes2["WaterBreathing"] = "minecraft:water_breathing";
  MinecraftEffectTypes2["Weakness"] = "minecraft:weakness";
  MinecraftEffectTypes2["Weaving"] = "minecraft:weaving";
  MinecraftEffectTypes2["WindCharged"] = "minecraft:wind_charged";
  MinecraftEffectTypes2["Wither"] = "minecraft:wither";
  return MinecraftEffectTypes2;
})(MinecraftEffectTypes || {});
var MinecraftEnchantmentTypes = ((MinecraftEnchantmentTypes2) => {
  MinecraftEnchantmentTypes2["AquaAffinity"] = "minecraft:aqua_affinity";
  MinecraftEnchantmentTypes2["BaneOfArthropods"] = "minecraft:bane_of_arthropods";
  MinecraftEnchantmentTypes2["Binding"] = "minecraft:binding";
  MinecraftEnchantmentTypes2["BlastProtection"] = "minecraft:blast_protection";
  MinecraftEnchantmentTypes2["BowInfinity"] = "minecraft:infinity";
  MinecraftEnchantmentTypes2["Breach"] = "minecraft:breach";
  MinecraftEnchantmentTypes2["Channeling"] = "minecraft:channeling";
  MinecraftEnchantmentTypes2["Density"] = "minecraft:density";
  MinecraftEnchantmentTypes2["DepthStrider"] = "minecraft:depth_strider";
  MinecraftEnchantmentTypes2["Efficiency"] = "minecraft:efficiency";
  MinecraftEnchantmentTypes2["FeatherFalling"] = "minecraft:feather_falling";
  MinecraftEnchantmentTypes2["FireAspect"] = "minecraft:fire_aspect";
  MinecraftEnchantmentTypes2["FireProtection"] = "minecraft:fire_protection";
  MinecraftEnchantmentTypes2["Flame"] = "minecraft:flame";
  MinecraftEnchantmentTypes2["Fortune"] = "minecraft:fortune";
  MinecraftEnchantmentTypes2["FrostWalker"] = "minecraft:frost_walker";
  MinecraftEnchantmentTypes2["Impaling"] = "minecraft:impaling";
  MinecraftEnchantmentTypes2["Knockback"] = "minecraft:knockback";
  MinecraftEnchantmentTypes2["Looting"] = "minecraft:looting";
  MinecraftEnchantmentTypes2["Loyalty"] = "minecraft:loyalty";
  MinecraftEnchantmentTypes2["LuckOfTheSea"] = "minecraft:luck_of_the_sea";
  MinecraftEnchantmentTypes2["Lunge"] = "minecraft:lunge";
  MinecraftEnchantmentTypes2["Lure"] = "minecraft:lure";
  MinecraftEnchantmentTypes2["Mending"] = "minecraft:mending";
  MinecraftEnchantmentTypes2["Multishot"] = "minecraft:multishot";
  MinecraftEnchantmentTypes2["Piercing"] = "minecraft:piercing";
  MinecraftEnchantmentTypes2["Power"] = "minecraft:power";
  MinecraftEnchantmentTypes2["ProjectileProtection"] = "minecraft:projectile_protection";
  MinecraftEnchantmentTypes2["Protection"] = "minecraft:protection";
  MinecraftEnchantmentTypes2["Punch"] = "minecraft:punch";
  MinecraftEnchantmentTypes2["QuickCharge"] = "minecraft:quick_charge";
  MinecraftEnchantmentTypes2["Respiration"] = "minecraft:respiration";
  MinecraftEnchantmentTypes2["Riptide"] = "minecraft:riptide";
  MinecraftEnchantmentTypes2["Sharpness"] = "minecraft:sharpness";
  MinecraftEnchantmentTypes2["SilkTouch"] = "minecraft:silk_touch";
  MinecraftEnchantmentTypes2["Smite"] = "minecraft:smite";
  MinecraftEnchantmentTypes2["SoulSpeed"] = "minecraft:soul_speed";
  MinecraftEnchantmentTypes2["SwiftSneak"] = "minecraft:swift_sneak";
  MinecraftEnchantmentTypes2["Thorns"] = "minecraft:thorns";
  MinecraftEnchantmentTypes2["Unbreaking"] = "minecraft:unbreaking";
  MinecraftEnchantmentTypes2["Vanishing"] = "minecraft:vanishing";
  MinecraftEnchantmentTypes2["WindBurst"] = "minecraft:wind_burst";
  return MinecraftEnchantmentTypes2;
})(MinecraftEnchantmentTypes || {});
var MinecraftEntityTypes = ((MinecraftEntityTypes2) => {
  MinecraftEntityTypes2["Agent"] = "minecraft:agent";
  MinecraftEntityTypes2["Allay"] = "minecraft:allay";
  MinecraftEntityTypes2["AreaEffectCloud"] = "minecraft:area_effect_cloud";
  MinecraftEntityTypes2["Armadillo"] = "minecraft:armadillo";
  MinecraftEntityTypes2["ArmorStand"] = "minecraft:armor_stand";
  MinecraftEntityTypes2["Arrow"] = "minecraft:arrow";
  MinecraftEntityTypes2["Axolotl"] = "minecraft:axolotl";
  MinecraftEntityTypes2["Bat"] = "minecraft:bat";
  MinecraftEntityTypes2["Bee"] = "minecraft:bee";
  MinecraftEntityTypes2["Blaze"] = "minecraft:blaze";
  MinecraftEntityTypes2["Boat"] = "minecraft:boat";
  MinecraftEntityTypes2["Bogged"] = "minecraft:bogged";
  MinecraftEntityTypes2["Breeze"] = "minecraft:breeze";
  MinecraftEntityTypes2["BreezeWindChargeProjectile"] = "minecraft:breeze_wind_charge_projectile";
  MinecraftEntityTypes2["Camel"] = "minecraft:camel";
  MinecraftEntityTypes2["CamelHusk"] = "minecraft:camel_husk";
  MinecraftEntityTypes2["Cat"] = "minecraft:cat";
  MinecraftEntityTypes2["CaveSpider"] = "minecraft:cave_spider";
  MinecraftEntityTypes2["ChestBoat"] = "minecraft:chest_boat";
  MinecraftEntityTypes2["ChestMinecart"] = "minecraft:chest_minecart";
  MinecraftEntityTypes2["Chicken"] = "minecraft:chicken";
  MinecraftEntityTypes2["Cod"] = "minecraft:cod";
  MinecraftEntityTypes2["CommandBlockMinecart"] = "minecraft:command_block_minecart";
  MinecraftEntityTypes2["CopperGolem"] = "minecraft:copper_golem";
  MinecraftEntityTypes2["Cow"] = "minecraft:cow";
  MinecraftEntityTypes2["Creaking"] = "minecraft:creaking";
  MinecraftEntityTypes2["Creeper"] = "minecraft:creeper";
  MinecraftEntityTypes2["Dolphin"] = "minecraft:dolphin";
  MinecraftEntityTypes2["Donkey"] = "minecraft:donkey";
  MinecraftEntityTypes2["DragonFireball"] = "minecraft:dragon_fireball";
  MinecraftEntityTypes2["Drowned"] = "minecraft:drowned";
  MinecraftEntityTypes2["Egg"] = "minecraft:egg";
  MinecraftEntityTypes2["ElderGuardian"] = "minecraft:elder_guardian";
  MinecraftEntityTypes2["EnderCrystal"] = "minecraft:ender_crystal";
  MinecraftEntityTypes2["EnderDragon"] = "minecraft:ender_dragon";
  MinecraftEntityTypes2["EnderPearl"] = "minecraft:ender_pearl";
  MinecraftEntityTypes2["Enderman"] = "minecraft:enderman";
  MinecraftEntityTypes2["Endermite"] = "minecraft:endermite";
  MinecraftEntityTypes2["EvocationIllager"] = "minecraft:evocation_illager";
  MinecraftEntityTypes2["EyeOfEnderSignal"] = "minecraft:eye_of_ender_signal";
  MinecraftEntityTypes2["Fireball"] = "minecraft:fireball";
  MinecraftEntityTypes2["FireworksRocket"] = "minecraft:fireworks_rocket";
  MinecraftEntityTypes2["FishingHook"] = "minecraft:fishing_hook";
  MinecraftEntityTypes2["Fox"] = "minecraft:fox";
  MinecraftEntityTypes2["Frog"] = "minecraft:frog";
  MinecraftEntityTypes2["Ghast"] = "minecraft:ghast";
  MinecraftEntityTypes2["GlowSquid"] = "minecraft:glow_squid";
  MinecraftEntityTypes2["Goat"] = "minecraft:goat";
  MinecraftEntityTypes2["Guardian"] = "minecraft:guardian";
  MinecraftEntityTypes2["HappyGhast"] = "minecraft:happy_ghast";
  MinecraftEntityTypes2["Hoglin"] = "minecraft:hoglin";
  MinecraftEntityTypes2["HopperMinecart"] = "minecraft:hopper_minecart";
  MinecraftEntityTypes2["Horse"] = "minecraft:horse";
  MinecraftEntityTypes2["Husk"] = "minecraft:husk";
  MinecraftEntityTypes2["IronGolem"] = "minecraft:iron_golem";
  MinecraftEntityTypes2["LightningBolt"] = "minecraft:lightning_bolt";
  MinecraftEntityTypes2["LingeringPotion"] = "minecraft:lingering_potion";
  MinecraftEntityTypes2["Llama"] = "minecraft:llama";
  MinecraftEntityTypes2["LlamaSpit"] = "minecraft:llama_spit";
  MinecraftEntityTypes2["MagmaCube"] = "minecraft:magma_cube";
  MinecraftEntityTypes2["Minecart"] = "minecraft:minecart";
  MinecraftEntityTypes2["Mooshroom"] = "minecraft:mooshroom";
  MinecraftEntityTypes2["Mule"] = "minecraft:mule";
  MinecraftEntityTypes2["Nautilus"] = "minecraft:nautilus";
  MinecraftEntityTypes2["Npc"] = "minecraft:npc";
  MinecraftEntityTypes2["Ocelot"] = "minecraft:ocelot";
  MinecraftEntityTypes2["OminousItemSpawner"] = "minecraft:ominous_item_spawner";
  MinecraftEntityTypes2["Panda"] = "minecraft:panda";
  MinecraftEntityTypes2["Parched"] = "minecraft:parched";
  MinecraftEntityTypes2["Parrot"] = "minecraft:parrot";
  MinecraftEntityTypes2["Phantom"] = "minecraft:phantom";
  MinecraftEntityTypes2["Pig"] = "minecraft:pig";
  MinecraftEntityTypes2["Piglin"] = "minecraft:piglin";
  MinecraftEntityTypes2["PiglinBrute"] = "minecraft:piglin_brute";
  MinecraftEntityTypes2["Pillager"] = "minecraft:pillager";
  MinecraftEntityTypes2["Player"] = "minecraft:player";
  MinecraftEntityTypes2["PolarBear"] = "minecraft:polar_bear";
  MinecraftEntityTypes2["Pufferfish"] = "minecraft:pufferfish";
  MinecraftEntityTypes2["Rabbit"] = "minecraft:rabbit";
  MinecraftEntityTypes2["Ravager"] = "minecraft:ravager";
  MinecraftEntityTypes2["Salmon"] = "minecraft:salmon";
  MinecraftEntityTypes2["Sheep"] = "minecraft:sheep";
  MinecraftEntityTypes2["Shulker"] = "minecraft:shulker";
  MinecraftEntityTypes2["ShulkerBullet"] = "minecraft:shulker_bullet";
  MinecraftEntityTypes2["Silverfish"] = "minecraft:silverfish";
  MinecraftEntityTypes2["Skeleton"] = "minecraft:skeleton";
  MinecraftEntityTypes2["SkeletonHorse"] = "minecraft:skeleton_horse";
  MinecraftEntityTypes2["Slime"] = "minecraft:slime";
  MinecraftEntityTypes2["SmallFireball"] = "minecraft:small_fireball";
  MinecraftEntityTypes2["Sniffer"] = "minecraft:sniffer";
  MinecraftEntityTypes2["SnowGolem"] = "minecraft:snow_golem";
  MinecraftEntityTypes2["Snowball"] = "minecraft:snowball";
  MinecraftEntityTypes2["Spider"] = "minecraft:spider";
  MinecraftEntityTypes2["SplashPotion"] = "minecraft:splash_potion";
  MinecraftEntityTypes2["Squid"] = "minecraft:squid";
  MinecraftEntityTypes2["Stray"] = "minecraft:stray";
  MinecraftEntityTypes2["Strider"] = "minecraft:strider";
  MinecraftEntityTypes2["SulfurCube"] = "minecraft:sulfur_cube";
  MinecraftEntityTypes2["Tadpole"] = "minecraft:tadpole";
  MinecraftEntityTypes2["ThrownTrident"] = "minecraft:thrown_trident";
  MinecraftEntityTypes2["Tnt"] = "minecraft:tnt";
  MinecraftEntityTypes2["TntMinecart"] = "minecraft:tnt_minecart";
  MinecraftEntityTypes2["TraderLlama"] = "minecraft:trader_llama";
  MinecraftEntityTypes2["TripodCamera"] = "minecraft:tripod_camera";
  MinecraftEntityTypes2["Tropicalfish"] = "minecraft:tropicalfish";
  MinecraftEntityTypes2["Turtle"] = "minecraft:turtle";
  MinecraftEntityTypes2["Vex"] = "minecraft:vex";
  MinecraftEntityTypes2["Villager"] = "minecraft:villager";
  MinecraftEntityTypes2["VillagerV2"] = "minecraft:villager_v2";
  MinecraftEntityTypes2["Vindicator"] = "minecraft:vindicator";
  MinecraftEntityTypes2["WanderingTrader"] = "minecraft:wandering_trader";
  MinecraftEntityTypes2["Warden"] = "minecraft:warden";
  MinecraftEntityTypes2["WindChargeProjectile"] = "minecraft:wind_charge_projectile";
  MinecraftEntityTypes2["Witch"] = "minecraft:witch";
  MinecraftEntityTypes2["Wither"] = "minecraft:wither";
  MinecraftEntityTypes2["WitherSkeleton"] = "minecraft:wither_skeleton";
  MinecraftEntityTypes2["WitherSkull"] = "minecraft:wither_skull";
  MinecraftEntityTypes2["WitherSkullDangerous"] = "minecraft:wither_skull_dangerous";
  MinecraftEntityTypes2["Wolf"] = "minecraft:wolf";
  MinecraftEntityTypes2["XpBottle"] = "minecraft:xp_bottle";
  MinecraftEntityTypes2["XpOrb"] = "minecraft:xp_orb";
  MinecraftEntityTypes2["Zoglin"] = "minecraft:zoglin";
  MinecraftEntityTypes2["Zombie"] = "minecraft:zombie";
  MinecraftEntityTypes2["ZombieHorse"] = "minecraft:zombie_horse";
  MinecraftEntityTypes2["ZombieNautilus"] = "minecraft:zombie_nautilus";
  MinecraftEntityTypes2["ZombiePigman"] = "minecraft:zombie_pigman";
  MinecraftEntityTypes2["ZombieVillager"] = "minecraft:zombie_villager";
  MinecraftEntityTypes2["ZombieVillagerV2"] = "minecraft:zombie_villager_v2";
  return MinecraftEntityTypes2;
})(MinecraftEntityTypes || {});
var MinecraftFeatureTypes = ((MinecraftFeatureTypes2) => {
  MinecraftFeatureTypes2["AncientCity"] = "minecraft:ancient_city";
  MinecraftFeatureTypes2["BastionRemnant"] = "minecraft:bastion_remnant";
  MinecraftFeatureTypes2["BuriedTreasure"] = "minecraft:buried_treasure";
  MinecraftFeatureTypes2["EndCity"] = "minecraft:end_city";
  MinecraftFeatureTypes2["Fortress"] = "minecraft:fortress";
  MinecraftFeatureTypes2["Mansion"] = "minecraft:mansion";
  MinecraftFeatureTypes2["Mineshaft"] = "minecraft:mineshaft";
  MinecraftFeatureTypes2["Monument"] = "minecraft:monument";
  MinecraftFeatureTypes2["PillagerOutpost"] = "minecraft:pillager_outpost";
  MinecraftFeatureTypes2["RuinedPortal"] = "minecraft:ruined_portal";
  MinecraftFeatureTypes2["Ruins"] = "minecraft:ruins";
  MinecraftFeatureTypes2["Shipwreck"] = "minecraft:shipwreck";
  MinecraftFeatureTypes2["Stronghold"] = "minecraft:stronghold";
  MinecraftFeatureTypes2["Temple"] = "minecraft:temple";
  MinecraftFeatureTypes2["TrailRuins"] = "minecraft:trail_ruins";
  MinecraftFeatureTypes2["TrialChambers"] = "minecraft:trial_chambers";
  MinecraftFeatureTypes2["Village"] = "minecraft:village";
  return MinecraftFeatureTypes2;
})(MinecraftFeatureTypes || {});
var MinecraftItemTypes = ((MinecraftItemTypes2) => {
  MinecraftItemTypes2["AcaciaBoat"] = "minecraft:acacia_boat";
  MinecraftItemTypes2["AcaciaButton"] = "minecraft:acacia_button";
  MinecraftItemTypes2["AcaciaChestBoat"] = "minecraft:acacia_chest_boat";
  MinecraftItemTypes2["AcaciaDoor"] = "minecraft:acacia_door";
  MinecraftItemTypes2["AcaciaFence"] = "minecraft:acacia_fence";
  MinecraftItemTypes2["AcaciaFenceGate"] = "minecraft:acacia_fence_gate";
  MinecraftItemTypes2["AcaciaHangingSign"] = "minecraft:acacia_hanging_sign";
  MinecraftItemTypes2["AcaciaLeaves"] = "minecraft:acacia_leaves";
  MinecraftItemTypes2["AcaciaLog"] = "minecraft:acacia_log";
  MinecraftItemTypes2["AcaciaPlanks"] = "minecraft:acacia_planks";
  MinecraftItemTypes2["AcaciaPressurePlate"] = "minecraft:acacia_pressure_plate";
  MinecraftItemTypes2["AcaciaSapling"] = "minecraft:acacia_sapling";
  MinecraftItemTypes2["AcaciaShelf"] = "minecraft:acacia_shelf";
  MinecraftItemTypes2["AcaciaSign"] = "minecraft:acacia_sign";
  MinecraftItemTypes2["AcaciaSlab"] = "minecraft:acacia_slab";
  MinecraftItemTypes2["AcaciaStairs"] = "minecraft:acacia_stairs";
  MinecraftItemTypes2["AcaciaTrapdoor"] = "minecraft:acacia_trapdoor";
  MinecraftItemTypes2["AcaciaWood"] = "minecraft:acacia_wood";
  MinecraftItemTypes2["ActivatorRail"] = "minecraft:activator_rail";
  MinecraftItemTypes2["AllaySpawnEgg"] = "minecraft:allay_spawn_egg";
  MinecraftItemTypes2["Allium"] = "minecraft:allium";
  MinecraftItemTypes2["Allow"] = "minecraft:allow";
  MinecraftItemTypes2["AmethystBlock"] = "minecraft:amethyst_block";
  MinecraftItemTypes2["AmethystCluster"] = "minecraft:amethyst_cluster";
  MinecraftItemTypes2["AmethystShard"] = "minecraft:amethyst_shard";
  MinecraftItemTypes2["AncientDebris"] = "minecraft:ancient_debris";
  MinecraftItemTypes2["Andesite"] = "minecraft:andesite";
  MinecraftItemTypes2["AndesiteSlab"] = "minecraft:andesite_slab";
  MinecraftItemTypes2["AndesiteStairs"] = "minecraft:andesite_stairs";
  MinecraftItemTypes2["AndesiteWall"] = "minecraft:andesite_wall";
  MinecraftItemTypes2["AnglerPotterySherd"] = "minecraft:angler_pottery_sherd";
  MinecraftItemTypes2["Anvil"] = "minecraft:anvil";
  MinecraftItemTypes2["Apple"] = "minecraft:apple";
  MinecraftItemTypes2["ArcherPotterySherd"] = "minecraft:archer_pottery_sherd";
  MinecraftItemTypes2["ArmadilloScute"] = "minecraft:armadillo_scute";
  MinecraftItemTypes2["ArmadilloSpawnEgg"] = "minecraft:armadillo_spawn_egg";
  MinecraftItemTypes2["ArmorStand"] = "minecraft:armor_stand";
  MinecraftItemTypes2["ArmsUpPotterySherd"] = "minecraft:arms_up_pottery_sherd";
  MinecraftItemTypes2["Arrow"] = "minecraft:arrow";
  MinecraftItemTypes2["AxolotlBucket"] = "minecraft:axolotl_bucket";
  MinecraftItemTypes2["AxolotlSpawnEgg"] = "minecraft:axolotl_spawn_egg";
  MinecraftItemTypes2["Azalea"] = "minecraft:azalea";
  MinecraftItemTypes2["AzaleaLeaves"] = "minecraft:azalea_leaves";
  MinecraftItemTypes2["AzaleaLeavesFlowered"] = "minecraft:azalea_leaves_flowered";
  MinecraftItemTypes2["AzureBluet"] = "minecraft:azure_bluet";
  MinecraftItemTypes2["BakedPotato"] = "minecraft:baked_potato";
  MinecraftItemTypes2["Bamboo"] = "minecraft:bamboo";
  MinecraftItemTypes2["BambooBlock"] = "minecraft:bamboo_block";
  MinecraftItemTypes2["BambooButton"] = "minecraft:bamboo_button";
  MinecraftItemTypes2["BambooChestRaft"] = "minecraft:bamboo_chest_raft";
  MinecraftItemTypes2["BambooDoor"] = "minecraft:bamboo_door";
  MinecraftItemTypes2["BambooFence"] = "minecraft:bamboo_fence";
  MinecraftItemTypes2["BambooFenceGate"] = "minecraft:bamboo_fence_gate";
  MinecraftItemTypes2["BambooHangingSign"] = "minecraft:bamboo_hanging_sign";
  MinecraftItemTypes2["BambooMosaic"] = "minecraft:bamboo_mosaic";
  MinecraftItemTypes2["BambooMosaicSlab"] = "minecraft:bamboo_mosaic_slab";
  MinecraftItemTypes2["BambooMosaicStairs"] = "minecraft:bamboo_mosaic_stairs";
  MinecraftItemTypes2["BambooPlanks"] = "minecraft:bamboo_planks";
  MinecraftItemTypes2["BambooPressurePlate"] = "minecraft:bamboo_pressure_plate";
  MinecraftItemTypes2["BambooRaft"] = "minecraft:bamboo_raft";
  MinecraftItemTypes2["BambooShelf"] = "minecraft:bamboo_shelf";
  MinecraftItemTypes2["BambooSign"] = "minecraft:bamboo_sign";
  MinecraftItemTypes2["BambooSlab"] = "minecraft:bamboo_slab";
  MinecraftItemTypes2["BambooStairs"] = "minecraft:bamboo_stairs";
  MinecraftItemTypes2["BambooTrapdoor"] = "minecraft:bamboo_trapdoor";
  MinecraftItemTypes2["Banner"] = "minecraft:banner";
  MinecraftItemTypes2["Barrel"] = "minecraft:barrel";
  MinecraftItemTypes2["Barrier"] = "minecraft:barrier";
  MinecraftItemTypes2["Basalt"] = "minecraft:basalt";
  MinecraftItemTypes2["BatSpawnEgg"] = "minecraft:bat_spawn_egg";
  MinecraftItemTypes2["Beacon"] = "minecraft:beacon";
  MinecraftItemTypes2["Bed"] = "minecraft:bed";
  MinecraftItemTypes2["Bedrock"] = "minecraft:bedrock";
  MinecraftItemTypes2["BeeNest"] = "minecraft:bee_nest";
  MinecraftItemTypes2["BeeSpawnEgg"] = "minecraft:bee_spawn_egg";
  MinecraftItemTypes2["Beef"] = "minecraft:beef";
  MinecraftItemTypes2["Beehive"] = "minecraft:beehive";
  MinecraftItemTypes2["Beetroot"] = "minecraft:beetroot";
  MinecraftItemTypes2["BeetrootSeeds"] = "minecraft:beetroot_seeds";
  MinecraftItemTypes2["BeetrootSoup"] = "minecraft:beetroot_soup";
  MinecraftItemTypes2["Bell"] = "minecraft:bell";
  MinecraftItemTypes2["BigDripleaf"] = "minecraft:big_dripleaf";
  MinecraftItemTypes2["BirchBoat"] = "minecraft:birch_boat";
  MinecraftItemTypes2["BirchButton"] = "minecraft:birch_button";
  MinecraftItemTypes2["BirchChestBoat"] = "minecraft:birch_chest_boat";
  MinecraftItemTypes2["BirchDoor"] = "minecraft:birch_door";
  MinecraftItemTypes2["BirchFence"] = "minecraft:birch_fence";
  MinecraftItemTypes2["BirchFenceGate"] = "minecraft:birch_fence_gate";
  MinecraftItemTypes2["BirchHangingSign"] = "minecraft:birch_hanging_sign";
  MinecraftItemTypes2["BirchLeaves"] = "minecraft:birch_leaves";
  MinecraftItemTypes2["BirchLog"] = "minecraft:birch_log";
  MinecraftItemTypes2["BirchPlanks"] = "minecraft:birch_planks";
  MinecraftItemTypes2["BirchPressurePlate"] = "minecraft:birch_pressure_plate";
  MinecraftItemTypes2["BirchSapling"] = "minecraft:birch_sapling";
  MinecraftItemTypes2["BirchShelf"] = "minecraft:birch_shelf";
  MinecraftItemTypes2["BirchSign"] = "minecraft:birch_sign";
  MinecraftItemTypes2["BirchSlab"] = "minecraft:birch_slab";
  MinecraftItemTypes2["BirchStairs"] = "minecraft:birch_stairs";
  MinecraftItemTypes2["BirchTrapdoor"] = "minecraft:birch_trapdoor";
  MinecraftItemTypes2["BirchWood"] = "minecraft:birch_wood";
  MinecraftItemTypes2["BlackBundle"] = "minecraft:black_bundle";
  MinecraftItemTypes2["BlackCandle"] = "minecraft:black_candle";
  MinecraftItemTypes2["BlackCarpet"] = "minecraft:black_carpet";
  MinecraftItemTypes2["BlackConcrete"] = "minecraft:black_concrete";
  MinecraftItemTypes2["BlackConcretePowder"] = "minecraft:black_concrete_powder";
  MinecraftItemTypes2["BlackDye"] = "minecraft:black_dye";
  MinecraftItemTypes2["BlackGlazedTerracotta"] = "minecraft:black_glazed_terracotta";
  MinecraftItemTypes2["BlackHarness"] = "minecraft:black_harness";
  MinecraftItemTypes2["BlackShulkerBox"] = "minecraft:black_shulker_box";
  MinecraftItemTypes2["BlackStainedGlass"] = "minecraft:black_stained_glass";
  MinecraftItemTypes2["BlackStainedGlassPane"] = "minecraft:black_stained_glass_pane";
  MinecraftItemTypes2["BlackTerracotta"] = "minecraft:black_terracotta";
  MinecraftItemTypes2["BlackWool"] = "minecraft:black_wool";
  MinecraftItemTypes2["Blackstone"] = "minecraft:blackstone";
  MinecraftItemTypes2["BlackstoneSlab"] = "minecraft:blackstone_slab";
  MinecraftItemTypes2["BlackstoneStairs"] = "minecraft:blackstone_stairs";
  MinecraftItemTypes2["BlackstoneWall"] = "minecraft:blackstone_wall";
  MinecraftItemTypes2["BladePotterySherd"] = "minecraft:blade_pottery_sherd";
  MinecraftItemTypes2["BlastFurnace"] = "minecraft:blast_furnace";
  MinecraftItemTypes2["BlazePowder"] = "minecraft:blaze_powder";
  MinecraftItemTypes2["BlazeRod"] = "minecraft:blaze_rod";
  MinecraftItemTypes2["BlazeSpawnEgg"] = "minecraft:blaze_spawn_egg";
  MinecraftItemTypes2["BlueBundle"] = "minecraft:blue_bundle";
  MinecraftItemTypes2["BlueCandle"] = "minecraft:blue_candle";
  MinecraftItemTypes2["BlueCarpet"] = "minecraft:blue_carpet";
  MinecraftItemTypes2["BlueConcrete"] = "minecraft:blue_concrete";
  MinecraftItemTypes2["BlueConcretePowder"] = "minecraft:blue_concrete_powder";
  MinecraftItemTypes2["BlueDye"] = "minecraft:blue_dye";
  MinecraftItemTypes2["BlueEgg"] = "minecraft:blue_egg";
  MinecraftItemTypes2["BlueGlazedTerracotta"] = "minecraft:blue_glazed_terracotta";
  MinecraftItemTypes2["BlueHarness"] = "minecraft:blue_harness";
  MinecraftItemTypes2["BlueIce"] = "minecraft:blue_ice";
  MinecraftItemTypes2["BlueOrchid"] = "minecraft:blue_orchid";
  MinecraftItemTypes2["BlueShulkerBox"] = "minecraft:blue_shulker_box";
  MinecraftItemTypes2["BlueStainedGlass"] = "minecraft:blue_stained_glass";
  MinecraftItemTypes2["BlueStainedGlassPane"] = "minecraft:blue_stained_glass_pane";
  MinecraftItemTypes2["BlueTerracotta"] = "minecraft:blue_terracotta";
  MinecraftItemTypes2["BlueWool"] = "minecraft:blue_wool";
  MinecraftItemTypes2["BoggedSpawnEgg"] = "minecraft:bogged_spawn_egg";
  MinecraftItemTypes2["BoltArmorTrimSmithingTemplate"] = "minecraft:bolt_armor_trim_smithing_template";
  MinecraftItemTypes2["Bone"] = "minecraft:bone";
  MinecraftItemTypes2["BoneBlock"] = "minecraft:bone_block";
  MinecraftItemTypes2["BoneMeal"] = "minecraft:bone_meal";
  MinecraftItemTypes2["Book"] = "minecraft:book";
  MinecraftItemTypes2["Bookshelf"] = "minecraft:bookshelf";
  MinecraftItemTypes2["BorderBlock"] = "minecraft:border_block";
  MinecraftItemTypes2["BordureIndentedBannerPattern"] = "minecraft:bordure_indented_banner_pattern";
  MinecraftItemTypes2["Bow"] = "minecraft:bow";
  MinecraftItemTypes2["Bowl"] = "minecraft:bowl";
  MinecraftItemTypes2["BrainCoral"] = "minecraft:brain_coral";
  MinecraftItemTypes2["BrainCoralBlock"] = "minecraft:brain_coral_block";
  MinecraftItemTypes2["BrainCoralFan"] = "minecraft:brain_coral_fan";
  MinecraftItemTypes2["Bread"] = "minecraft:bread";
  MinecraftItemTypes2["BreezeRod"] = "minecraft:breeze_rod";
  MinecraftItemTypes2["BreezeSpawnEgg"] = "minecraft:breeze_spawn_egg";
  MinecraftItemTypes2["BrewerPotterySherd"] = "minecraft:brewer_pottery_sherd";
  MinecraftItemTypes2["BrewingStand"] = "minecraft:brewing_stand";
  MinecraftItemTypes2["Brick"] = "minecraft:brick";
  MinecraftItemTypes2["BrickBlock"] = "minecraft:brick_block";
  MinecraftItemTypes2["BrickSlab"] = "minecraft:brick_slab";
  MinecraftItemTypes2["BrickStairs"] = "minecraft:brick_stairs";
  MinecraftItemTypes2["BrickWall"] = "minecraft:brick_wall";
  MinecraftItemTypes2["BrownBundle"] = "minecraft:brown_bundle";
  MinecraftItemTypes2["BrownCandle"] = "minecraft:brown_candle";
  MinecraftItemTypes2["BrownCarpet"] = "minecraft:brown_carpet";
  MinecraftItemTypes2["BrownConcrete"] = "minecraft:brown_concrete";
  MinecraftItemTypes2["BrownConcretePowder"] = "minecraft:brown_concrete_powder";
  MinecraftItemTypes2["BrownDye"] = "minecraft:brown_dye";
  MinecraftItemTypes2["BrownEgg"] = "minecraft:brown_egg";
  MinecraftItemTypes2["BrownGlazedTerracotta"] = "minecraft:brown_glazed_terracotta";
  MinecraftItemTypes2["BrownHarness"] = "minecraft:brown_harness";
  MinecraftItemTypes2["BrownMushroom"] = "minecraft:brown_mushroom";
  MinecraftItemTypes2["BrownMushroomBlock"] = "minecraft:brown_mushroom_block";
  MinecraftItemTypes2["BrownShulkerBox"] = "minecraft:brown_shulker_box";
  MinecraftItemTypes2["BrownStainedGlass"] = "minecraft:brown_stained_glass";
  MinecraftItemTypes2["BrownStainedGlassPane"] = "minecraft:brown_stained_glass_pane";
  MinecraftItemTypes2["BrownTerracotta"] = "minecraft:brown_terracotta";
  MinecraftItemTypes2["BrownWool"] = "minecraft:brown_wool";
  MinecraftItemTypes2["Brush"] = "minecraft:brush";
  MinecraftItemTypes2["BubbleCoral"] = "minecraft:bubble_coral";
  MinecraftItemTypes2["BubbleCoralBlock"] = "minecraft:bubble_coral_block";
  MinecraftItemTypes2["BubbleCoralFan"] = "minecraft:bubble_coral_fan";
  MinecraftItemTypes2["Bucket"] = "minecraft:bucket";
  MinecraftItemTypes2["BuddingAmethyst"] = "minecraft:budding_amethyst";
  MinecraftItemTypes2["Bundle"] = "minecraft:bundle";
  MinecraftItemTypes2["BurnPotterySherd"] = "minecraft:burn_pottery_sherd";
  MinecraftItemTypes2["Bush"] = "minecraft:bush";
  MinecraftItemTypes2["Cactus"] = "minecraft:cactus";
  MinecraftItemTypes2["CactusFlower"] = "minecraft:cactus_flower";
  MinecraftItemTypes2["Cake"] = "minecraft:cake";
  MinecraftItemTypes2["Calcite"] = "minecraft:calcite";
  MinecraftItemTypes2["CalibratedSculkSensor"] = "minecraft:calibrated_sculk_sensor";
  MinecraftItemTypes2["CamelHuskSpawnEgg"] = "minecraft:camel_husk_spawn_egg";
  MinecraftItemTypes2["CamelSpawnEgg"] = "minecraft:camel_spawn_egg";
  MinecraftItemTypes2["Campfire"] = "minecraft:campfire";
  MinecraftItemTypes2["Candle"] = "minecraft:candle";
  MinecraftItemTypes2["Carrot"] = "minecraft:carrot";
  MinecraftItemTypes2["CarrotOnAStick"] = "minecraft:carrot_on_a_stick";
  MinecraftItemTypes2["CartographyTable"] = "minecraft:cartography_table";
  MinecraftItemTypes2["CarvedPumpkin"] = "minecraft:carved_pumpkin";
  MinecraftItemTypes2["CatSpawnEgg"] = "minecraft:cat_spawn_egg";
  MinecraftItemTypes2["Cauldron"] = "minecraft:cauldron";
  MinecraftItemTypes2["CaveSpiderSpawnEgg"] = "minecraft:cave_spider_spawn_egg";
  MinecraftItemTypes2["ChainCommandBlock"] = "minecraft:chain_command_block";
  MinecraftItemTypes2["ChainmailBoots"] = "minecraft:chainmail_boots";
  MinecraftItemTypes2["ChainmailChestplate"] = "minecraft:chainmail_chestplate";
  MinecraftItemTypes2["ChainmailHelmet"] = "minecraft:chainmail_helmet";
  MinecraftItemTypes2["ChainmailLeggings"] = "minecraft:chainmail_leggings";
  MinecraftItemTypes2["Charcoal"] = "minecraft:charcoal";
  MinecraftItemTypes2["CherryBoat"] = "minecraft:cherry_boat";
  MinecraftItemTypes2["CherryButton"] = "minecraft:cherry_button";
  MinecraftItemTypes2["CherryChestBoat"] = "minecraft:cherry_chest_boat";
  MinecraftItemTypes2["CherryDoor"] = "minecraft:cherry_door";
  MinecraftItemTypes2["CherryFence"] = "minecraft:cherry_fence";
  MinecraftItemTypes2["CherryFenceGate"] = "minecraft:cherry_fence_gate";
  MinecraftItemTypes2["CherryHangingSign"] = "minecraft:cherry_hanging_sign";
  MinecraftItemTypes2["CherryLeaves"] = "minecraft:cherry_leaves";
  MinecraftItemTypes2["CherryLog"] = "minecraft:cherry_log";
  MinecraftItemTypes2["CherryPlanks"] = "minecraft:cherry_planks";
  MinecraftItemTypes2["CherryPressurePlate"] = "minecraft:cherry_pressure_plate";
  MinecraftItemTypes2["CherrySapling"] = "minecraft:cherry_sapling";
  MinecraftItemTypes2["CherryShelf"] = "minecraft:cherry_shelf";
  MinecraftItemTypes2["CherrySign"] = "minecraft:cherry_sign";
  MinecraftItemTypes2["CherrySlab"] = "minecraft:cherry_slab";
  MinecraftItemTypes2["CherryStairs"] = "minecraft:cherry_stairs";
  MinecraftItemTypes2["CherryTrapdoor"] = "minecraft:cherry_trapdoor";
  MinecraftItemTypes2["CherryWood"] = "minecraft:cherry_wood";
  MinecraftItemTypes2["Chest"] = "minecraft:chest";
  MinecraftItemTypes2["ChestMinecart"] = "minecraft:chest_minecart";
  MinecraftItemTypes2["Chicken"] = "minecraft:chicken";
  MinecraftItemTypes2["ChickenSpawnEgg"] = "minecraft:chicken_spawn_egg";
  MinecraftItemTypes2["ChippedAnvil"] = "minecraft:chipped_anvil";
  MinecraftItemTypes2["ChiseledBookshelf"] = "minecraft:chiseled_bookshelf";
  MinecraftItemTypes2["ChiseledCinnabar"] = "minecraft:chiseled_cinnabar";
  MinecraftItemTypes2["ChiseledCopper"] = "minecraft:chiseled_copper";
  MinecraftItemTypes2["ChiseledDeepslate"] = "minecraft:chiseled_deepslate";
  MinecraftItemTypes2["ChiseledNetherBricks"] = "minecraft:chiseled_nether_bricks";
  MinecraftItemTypes2["ChiseledPolishedBlackstone"] = "minecraft:chiseled_polished_blackstone";
  MinecraftItemTypes2["ChiseledQuartzBlock"] = "minecraft:chiseled_quartz_block";
  MinecraftItemTypes2["ChiseledRedSandstone"] = "minecraft:chiseled_red_sandstone";
  MinecraftItemTypes2["ChiseledResinBricks"] = "minecraft:chiseled_resin_bricks";
  MinecraftItemTypes2["ChiseledSandstone"] = "minecraft:chiseled_sandstone";
  MinecraftItemTypes2["ChiseledStoneBricks"] = "minecraft:chiseled_stone_bricks";
  MinecraftItemTypes2["ChiseledSulfur"] = "minecraft:chiseled_sulfur";
  MinecraftItemTypes2["ChiseledTuff"] = "minecraft:chiseled_tuff";
  MinecraftItemTypes2["ChiseledTuffBricks"] = "minecraft:chiseled_tuff_bricks";
  MinecraftItemTypes2["ChorusFlower"] = "minecraft:chorus_flower";
  MinecraftItemTypes2["ChorusFruit"] = "minecraft:chorus_fruit";
  MinecraftItemTypes2["ChorusPlant"] = "minecraft:chorus_plant";
  MinecraftItemTypes2["Cinnabar"] = "minecraft:cinnabar";
  MinecraftItemTypes2["CinnabarBrickSlab"] = "minecraft:cinnabar_brick_slab";
  MinecraftItemTypes2["CinnabarBrickStairs"] = "minecraft:cinnabar_brick_stairs";
  MinecraftItemTypes2["CinnabarBrickWall"] = "minecraft:cinnabar_brick_wall";
  MinecraftItemTypes2["CinnabarBricks"] = "minecraft:cinnabar_bricks";
  MinecraftItemTypes2["CinnabarSlab"] = "minecraft:cinnabar_slab";
  MinecraftItemTypes2["CinnabarStairs"] = "minecraft:cinnabar_stairs";
  MinecraftItemTypes2["CinnabarWall"] = "minecraft:cinnabar_wall";
  MinecraftItemTypes2["Clay"] = "minecraft:clay";
  MinecraftItemTypes2["ClayBall"] = "minecraft:clay_ball";
  MinecraftItemTypes2["Clock"] = "minecraft:clock";
  MinecraftItemTypes2["ClosedEyeblossom"] = "minecraft:closed_eyeblossom";
  MinecraftItemTypes2["Coal"] = "minecraft:coal";
  MinecraftItemTypes2["CoalBlock"] = "minecraft:coal_block";
  MinecraftItemTypes2["CoalOre"] = "minecraft:coal_ore";
  MinecraftItemTypes2["CoarseDirt"] = "minecraft:coarse_dirt";
  MinecraftItemTypes2["CoastArmorTrimSmithingTemplate"] = "minecraft:coast_armor_trim_smithing_template";
  MinecraftItemTypes2["CobbledDeepslate"] = "minecraft:cobbled_deepslate";
  MinecraftItemTypes2["CobbledDeepslateSlab"] = "minecraft:cobbled_deepslate_slab";
  MinecraftItemTypes2["CobbledDeepslateStairs"] = "minecraft:cobbled_deepslate_stairs";
  MinecraftItemTypes2["CobbledDeepslateWall"] = "minecraft:cobbled_deepslate_wall";
  MinecraftItemTypes2["Cobblestone"] = "minecraft:cobblestone";
  MinecraftItemTypes2["CobblestoneSlab"] = "minecraft:cobblestone_slab";
  MinecraftItemTypes2["CobblestoneWall"] = "minecraft:cobblestone_wall";
  MinecraftItemTypes2["CocoaBeans"] = "minecraft:cocoa_beans";
  MinecraftItemTypes2["Cod"] = "minecraft:cod";
  MinecraftItemTypes2["CodBucket"] = "minecraft:cod_bucket";
  MinecraftItemTypes2["CodSpawnEgg"] = "minecraft:cod_spawn_egg";
  MinecraftItemTypes2["CommandBlock"] = "minecraft:command_block";
  MinecraftItemTypes2["CommandBlockMinecart"] = "minecraft:command_block_minecart";
  MinecraftItemTypes2["Comparator"] = "minecraft:comparator";
  MinecraftItemTypes2["Compass"] = "minecraft:compass";
  MinecraftItemTypes2["Composter"] = "minecraft:composter";
  MinecraftItemTypes2["Conduit"] = "minecraft:conduit";
  MinecraftItemTypes2["CookedBeef"] = "minecraft:cooked_beef";
  MinecraftItemTypes2["CookedChicken"] = "minecraft:cooked_chicken";
  MinecraftItemTypes2["CookedCod"] = "minecraft:cooked_cod";
  MinecraftItemTypes2["CookedMutton"] = "minecraft:cooked_mutton";
  MinecraftItemTypes2["CookedPorkchop"] = "minecraft:cooked_porkchop";
  MinecraftItemTypes2["CookedRabbit"] = "minecraft:cooked_rabbit";
  MinecraftItemTypes2["CookedSalmon"] = "minecraft:cooked_salmon";
  MinecraftItemTypes2["Cookie"] = "minecraft:cookie";
  MinecraftItemTypes2["CopperAxe"] = "minecraft:copper_axe";
  MinecraftItemTypes2["CopperBars"] = "minecraft:copper_bars";
  MinecraftItemTypes2["CopperBlock"] = "minecraft:copper_block";
  MinecraftItemTypes2["CopperBoots"] = "minecraft:copper_boots";
  MinecraftItemTypes2["CopperBulb"] = "minecraft:copper_bulb";
  MinecraftItemTypes2["CopperChain"] = "minecraft:copper_chain";
  MinecraftItemTypes2["CopperChest"] = "minecraft:copper_chest";
  MinecraftItemTypes2["CopperChestplate"] = "minecraft:copper_chestplate";
  MinecraftItemTypes2["CopperDoor"] = "minecraft:copper_door";
  MinecraftItemTypes2["CopperGolemSpawnEgg"] = "minecraft:copper_golem_spawn_egg";
  MinecraftItemTypes2["CopperGolemStatue"] = "minecraft:copper_golem_statue";
  MinecraftItemTypes2["CopperGrate"] = "minecraft:copper_grate";
  MinecraftItemTypes2["CopperHelmet"] = "minecraft:copper_helmet";
  MinecraftItemTypes2["CopperHoe"] = "minecraft:copper_hoe";
  MinecraftItemTypes2["CopperHorseArmor"] = "minecraft:copper_horse_armor";
  MinecraftItemTypes2["CopperIngot"] = "minecraft:copper_ingot";
  MinecraftItemTypes2["CopperLantern"] = "minecraft:copper_lantern";
  MinecraftItemTypes2["CopperLeggings"] = "minecraft:copper_leggings";
  MinecraftItemTypes2["CopperNautilusArmor"] = "minecraft:copper_nautilus_armor";
  MinecraftItemTypes2["CopperNugget"] = "minecraft:copper_nugget";
  MinecraftItemTypes2["CopperOre"] = "minecraft:copper_ore";
  MinecraftItemTypes2["CopperPickaxe"] = "minecraft:copper_pickaxe";
  MinecraftItemTypes2["CopperShovel"] = "minecraft:copper_shovel";
  MinecraftItemTypes2["CopperSpear"] = "minecraft:copper_spear";
  MinecraftItemTypes2["CopperSword"] = "minecraft:copper_sword";
  MinecraftItemTypes2["CopperTorch"] = "minecraft:copper_torch";
  MinecraftItemTypes2["CopperTrapdoor"] = "minecraft:copper_trapdoor";
  MinecraftItemTypes2["Cornflower"] = "minecraft:cornflower";
  MinecraftItemTypes2["CowSpawnEgg"] = "minecraft:cow_spawn_egg";
  MinecraftItemTypes2["CrackedDeepslateBricks"] = "minecraft:cracked_deepslate_bricks";
  MinecraftItemTypes2["CrackedDeepslateTiles"] = "minecraft:cracked_deepslate_tiles";
  MinecraftItemTypes2["CrackedNetherBricks"] = "minecraft:cracked_nether_bricks";
  MinecraftItemTypes2["CrackedPolishedBlackstoneBricks"] = "minecraft:cracked_polished_blackstone_bricks";
  MinecraftItemTypes2["CrackedStoneBricks"] = "minecraft:cracked_stone_bricks";
  MinecraftItemTypes2["Crafter"] = "minecraft:crafter";
  MinecraftItemTypes2["CraftingTable"] = "minecraft:crafting_table";
  MinecraftItemTypes2["CreakingHeart"] = "minecraft:creaking_heart";
  MinecraftItemTypes2["CreakingSpawnEgg"] = "minecraft:creaking_spawn_egg";
  MinecraftItemTypes2["CreeperBannerPattern"] = "minecraft:creeper_banner_pattern";
  MinecraftItemTypes2["CreeperHead"] = "minecraft:creeper_head";
  MinecraftItemTypes2["CreeperSpawnEgg"] = "minecraft:creeper_spawn_egg";
  MinecraftItemTypes2["CrimsonButton"] = "minecraft:crimson_button";
  MinecraftItemTypes2["CrimsonDoor"] = "minecraft:crimson_door";
  MinecraftItemTypes2["CrimsonFence"] = "minecraft:crimson_fence";
  MinecraftItemTypes2["CrimsonFenceGate"] = "minecraft:crimson_fence_gate";
  MinecraftItemTypes2["CrimsonFungus"] = "minecraft:crimson_fungus";
  MinecraftItemTypes2["CrimsonHangingSign"] = "minecraft:crimson_hanging_sign";
  MinecraftItemTypes2["CrimsonHyphae"] = "minecraft:crimson_hyphae";
  MinecraftItemTypes2["CrimsonNylium"] = "minecraft:crimson_nylium";
  MinecraftItemTypes2["CrimsonPlanks"] = "minecraft:crimson_planks";
  MinecraftItemTypes2["CrimsonPressurePlate"] = "minecraft:crimson_pressure_plate";
  MinecraftItemTypes2["CrimsonRoots"] = "minecraft:crimson_roots";
  MinecraftItemTypes2["CrimsonShelf"] = "minecraft:crimson_shelf";
  MinecraftItemTypes2["CrimsonSign"] = "minecraft:crimson_sign";
  MinecraftItemTypes2["CrimsonSlab"] = "minecraft:crimson_slab";
  MinecraftItemTypes2["CrimsonStairs"] = "minecraft:crimson_stairs";
  MinecraftItemTypes2["CrimsonStem"] = "minecraft:crimson_stem";
  MinecraftItemTypes2["CrimsonTrapdoor"] = "minecraft:crimson_trapdoor";
  MinecraftItemTypes2["Crossbow"] = "minecraft:crossbow";
  MinecraftItemTypes2["CryingObsidian"] = "minecraft:crying_obsidian";
  MinecraftItemTypes2["CutCopper"] = "minecraft:cut_copper";
  MinecraftItemTypes2["CutCopperSlab"] = "minecraft:cut_copper_slab";
  MinecraftItemTypes2["CutCopperStairs"] = "minecraft:cut_copper_stairs";
  MinecraftItemTypes2["CutRedSandstone"] = "minecraft:cut_red_sandstone";
  MinecraftItemTypes2["CutRedSandstoneSlab"] = "minecraft:cut_red_sandstone_slab";
  MinecraftItemTypes2["CutSandstone"] = "minecraft:cut_sandstone";
  MinecraftItemTypes2["CutSandstoneSlab"] = "minecraft:cut_sandstone_slab";
  MinecraftItemTypes2["CyanBundle"] = "minecraft:cyan_bundle";
  MinecraftItemTypes2["CyanCandle"] = "minecraft:cyan_candle";
  MinecraftItemTypes2["CyanCarpet"] = "minecraft:cyan_carpet";
  MinecraftItemTypes2["CyanConcrete"] = "minecraft:cyan_concrete";
  MinecraftItemTypes2["CyanConcretePowder"] = "minecraft:cyan_concrete_powder";
  MinecraftItemTypes2["CyanDye"] = "minecraft:cyan_dye";
  MinecraftItemTypes2["CyanGlazedTerracotta"] = "minecraft:cyan_glazed_terracotta";
  MinecraftItemTypes2["CyanHarness"] = "minecraft:cyan_harness";
  MinecraftItemTypes2["CyanShulkerBox"] = "minecraft:cyan_shulker_box";
  MinecraftItemTypes2["CyanStainedGlass"] = "minecraft:cyan_stained_glass";
  MinecraftItemTypes2["CyanStainedGlassPane"] = "minecraft:cyan_stained_glass_pane";
  MinecraftItemTypes2["CyanTerracotta"] = "minecraft:cyan_terracotta";
  MinecraftItemTypes2["CyanWool"] = "minecraft:cyan_wool";
  MinecraftItemTypes2["DamagedAnvil"] = "minecraft:damaged_anvil";
  MinecraftItemTypes2["Dandelion"] = "minecraft:dandelion";
  MinecraftItemTypes2["DangerPotterySherd"] = "minecraft:danger_pottery_sherd";
  MinecraftItemTypes2["DarkOakBoat"] = "minecraft:dark_oak_boat";
  MinecraftItemTypes2["DarkOakButton"] = "minecraft:dark_oak_button";
  MinecraftItemTypes2["DarkOakChestBoat"] = "minecraft:dark_oak_chest_boat";
  MinecraftItemTypes2["DarkOakDoor"] = "minecraft:dark_oak_door";
  MinecraftItemTypes2["DarkOakFence"] = "minecraft:dark_oak_fence";
  MinecraftItemTypes2["DarkOakFenceGate"] = "minecraft:dark_oak_fence_gate";
  MinecraftItemTypes2["DarkOakHangingSign"] = "minecraft:dark_oak_hanging_sign";
  MinecraftItemTypes2["DarkOakLeaves"] = "minecraft:dark_oak_leaves";
  MinecraftItemTypes2["DarkOakLog"] = "minecraft:dark_oak_log";
  MinecraftItemTypes2["DarkOakPlanks"] = "minecraft:dark_oak_planks";
  MinecraftItemTypes2["DarkOakPressurePlate"] = "minecraft:dark_oak_pressure_plate";
  MinecraftItemTypes2["DarkOakSapling"] = "minecraft:dark_oak_sapling";
  MinecraftItemTypes2["DarkOakShelf"] = "minecraft:dark_oak_shelf";
  MinecraftItemTypes2["DarkOakSign"] = "minecraft:dark_oak_sign";
  MinecraftItemTypes2["DarkOakSlab"] = "minecraft:dark_oak_slab";
  MinecraftItemTypes2["DarkOakStairs"] = "minecraft:dark_oak_stairs";
  MinecraftItemTypes2["DarkOakTrapdoor"] = "minecraft:dark_oak_trapdoor";
  MinecraftItemTypes2["DarkOakWood"] = "minecraft:dark_oak_wood";
  MinecraftItemTypes2["DarkPrismarine"] = "minecraft:dark_prismarine";
  MinecraftItemTypes2["DarkPrismarineSlab"] = "minecraft:dark_prismarine_slab";
  MinecraftItemTypes2["DarkPrismarineStairs"] = "minecraft:dark_prismarine_stairs";
  MinecraftItemTypes2["DaylightDetector"] = "minecraft:daylight_detector";
  MinecraftItemTypes2["DeadBrainCoral"] = "minecraft:dead_brain_coral";
  MinecraftItemTypes2["DeadBrainCoralBlock"] = "minecraft:dead_brain_coral_block";
  MinecraftItemTypes2["DeadBrainCoralFan"] = "minecraft:dead_brain_coral_fan";
  MinecraftItemTypes2["DeadBubbleCoral"] = "minecraft:dead_bubble_coral";
  MinecraftItemTypes2["DeadBubbleCoralBlock"] = "minecraft:dead_bubble_coral_block";
  MinecraftItemTypes2["DeadBubbleCoralFan"] = "minecraft:dead_bubble_coral_fan";
  MinecraftItemTypes2["DeadFireCoral"] = "minecraft:dead_fire_coral";
  MinecraftItemTypes2["DeadFireCoralBlock"] = "minecraft:dead_fire_coral_block";
  MinecraftItemTypes2["DeadFireCoralFan"] = "minecraft:dead_fire_coral_fan";
  MinecraftItemTypes2["DeadHornCoral"] = "minecraft:dead_horn_coral";
  MinecraftItemTypes2["DeadHornCoralBlock"] = "minecraft:dead_horn_coral_block";
  MinecraftItemTypes2["DeadHornCoralFan"] = "minecraft:dead_horn_coral_fan";
  MinecraftItemTypes2["DeadTubeCoral"] = "minecraft:dead_tube_coral";
  MinecraftItemTypes2["DeadTubeCoralBlock"] = "minecraft:dead_tube_coral_block";
  MinecraftItemTypes2["DeadTubeCoralFan"] = "minecraft:dead_tube_coral_fan";
  MinecraftItemTypes2["Deadbush"] = "minecraft:deadbush";
  MinecraftItemTypes2["DecoratedPot"] = "minecraft:decorated_pot";
  MinecraftItemTypes2["Deepslate"] = "minecraft:deepslate";
  MinecraftItemTypes2["DeepslateBrickSlab"] = "minecraft:deepslate_brick_slab";
  MinecraftItemTypes2["DeepslateBrickStairs"] = "minecraft:deepslate_brick_stairs";
  MinecraftItemTypes2["DeepslateBrickWall"] = "minecraft:deepslate_brick_wall";
  MinecraftItemTypes2["DeepslateBricks"] = "minecraft:deepslate_bricks";
  MinecraftItemTypes2["DeepslateCoalOre"] = "minecraft:deepslate_coal_ore";
  MinecraftItemTypes2["DeepslateCopperOre"] = "minecraft:deepslate_copper_ore";
  MinecraftItemTypes2["DeepslateDiamondOre"] = "minecraft:deepslate_diamond_ore";
  MinecraftItemTypes2["DeepslateEmeraldOre"] = "minecraft:deepslate_emerald_ore";
  MinecraftItemTypes2["DeepslateGoldOre"] = "minecraft:deepslate_gold_ore";
  MinecraftItemTypes2["DeepslateIronOre"] = "minecraft:deepslate_iron_ore";
  MinecraftItemTypes2["DeepslateLapisOre"] = "minecraft:deepslate_lapis_ore";
  MinecraftItemTypes2["DeepslateRedstoneOre"] = "minecraft:deepslate_redstone_ore";
  MinecraftItemTypes2["DeepslateTileSlab"] = "minecraft:deepslate_tile_slab";
  MinecraftItemTypes2["DeepslateTileStairs"] = "minecraft:deepslate_tile_stairs";
  MinecraftItemTypes2["DeepslateTileWall"] = "minecraft:deepslate_tile_wall";
  MinecraftItemTypes2["DeepslateTiles"] = "minecraft:deepslate_tiles";
  MinecraftItemTypes2["Deny"] = "minecraft:deny";
  MinecraftItemTypes2["DetectorRail"] = "minecraft:detector_rail";
  MinecraftItemTypes2["Diamond"] = "minecraft:diamond";
  MinecraftItemTypes2["DiamondAxe"] = "minecraft:diamond_axe";
  MinecraftItemTypes2["DiamondBlock"] = "minecraft:diamond_block";
  MinecraftItemTypes2["DiamondBoots"] = "minecraft:diamond_boots";
  MinecraftItemTypes2["DiamondChestplate"] = "minecraft:diamond_chestplate";
  MinecraftItemTypes2["DiamondHelmet"] = "minecraft:diamond_helmet";
  MinecraftItemTypes2["DiamondHoe"] = "minecraft:diamond_hoe";
  MinecraftItemTypes2["DiamondHorseArmor"] = "minecraft:diamond_horse_armor";
  MinecraftItemTypes2["DiamondLeggings"] = "minecraft:diamond_leggings";
  MinecraftItemTypes2["DiamondNautilusArmor"] = "minecraft:diamond_nautilus_armor";
  MinecraftItemTypes2["DiamondOre"] = "minecraft:diamond_ore";
  MinecraftItemTypes2["DiamondPickaxe"] = "minecraft:diamond_pickaxe";
  MinecraftItemTypes2["DiamondShovel"] = "minecraft:diamond_shovel";
  MinecraftItemTypes2["DiamondSpear"] = "minecraft:diamond_spear";
  MinecraftItemTypes2["DiamondSword"] = "minecraft:diamond_sword";
  MinecraftItemTypes2["Diorite"] = "minecraft:diorite";
  MinecraftItemTypes2["DioriteSlab"] = "minecraft:diorite_slab";
  MinecraftItemTypes2["DioriteStairs"] = "minecraft:diorite_stairs";
  MinecraftItemTypes2["DioriteWall"] = "minecraft:diorite_wall";
  MinecraftItemTypes2["Dirt"] = "minecraft:dirt";
  MinecraftItemTypes2["DirtWithRoots"] = "minecraft:dirt_with_roots";
  MinecraftItemTypes2["DiscFragment5"] = "minecraft:disc_fragment_5";
  MinecraftItemTypes2["Dispenser"] = "minecraft:dispenser";
  MinecraftItemTypes2["DolphinSpawnEgg"] = "minecraft:dolphin_spawn_egg";
  MinecraftItemTypes2["DonkeySpawnEgg"] = "minecraft:donkey_spawn_egg";
  MinecraftItemTypes2["DragonBreath"] = "minecraft:dragon_breath";
  MinecraftItemTypes2["DragonEgg"] = "minecraft:dragon_egg";
  MinecraftItemTypes2["DragonHead"] = "minecraft:dragon_head";
  MinecraftItemTypes2["DriedGhast"] = "minecraft:dried_ghast";
  MinecraftItemTypes2["DriedKelp"] = "minecraft:dried_kelp";
  MinecraftItemTypes2["DriedKelpBlock"] = "minecraft:dried_kelp_block";
  MinecraftItemTypes2["DripstoneBlock"] = "minecraft:dripstone_block";
  MinecraftItemTypes2["Dropper"] = "minecraft:dropper";
  MinecraftItemTypes2["DrownedSpawnEgg"] = "minecraft:drowned_spawn_egg";
  MinecraftItemTypes2["DuneArmorTrimSmithingTemplate"] = "minecraft:dune_armor_trim_smithing_template";
  MinecraftItemTypes2["EchoShard"] = "minecraft:echo_shard";
  MinecraftItemTypes2["Egg"] = "minecraft:egg";
  MinecraftItemTypes2["ElderGuardianSpawnEgg"] = "minecraft:elder_guardian_spawn_egg";
  MinecraftItemTypes2["Elytra"] = "minecraft:elytra";
  MinecraftItemTypes2["Emerald"] = "minecraft:emerald";
  MinecraftItemTypes2["EmeraldBlock"] = "minecraft:emerald_block";
  MinecraftItemTypes2["EmeraldOre"] = "minecraft:emerald_ore";
  MinecraftItemTypes2["EmptyMap"] = "minecraft:empty_map";
  MinecraftItemTypes2["EnchantedBook"] = "minecraft:enchanted_book";
  MinecraftItemTypes2["EnchantedGoldenApple"] = "minecraft:enchanted_golden_apple";
  MinecraftItemTypes2["EnchantingTable"] = "minecraft:enchanting_table";
  MinecraftItemTypes2["EndBrickStairs"] = "minecraft:end_brick_stairs";
  MinecraftItemTypes2["EndBricks"] = "minecraft:end_bricks";
  MinecraftItemTypes2["EndCrystal"] = "minecraft:end_crystal";
  MinecraftItemTypes2["EndPortalFrame"] = "minecraft:end_portal_frame";
  MinecraftItemTypes2["EndRod"] = "minecraft:end_rod";
  MinecraftItemTypes2["EndStone"] = "minecraft:end_stone";
  MinecraftItemTypes2["EndStoneBrickSlab"] = "minecraft:end_stone_brick_slab";
  MinecraftItemTypes2["EndStoneBrickWall"] = "minecraft:end_stone_brick_wall";
  MinecraftItemTypes2["EnderChest"] = "minecraft:ender_chest";
  MinecraftItemTypes2["EnderDragonSpawnEgg"] = "minecraft:ender_dragon_spawn_egg";
  MinecraftItemTypes2["EnderEye"] = "minecraft:ender_eye";
  MinecraftItemTypes2["EnderPearl"] = "minecraft:ender_pearl";
  MinecraftItemTypes2["EndermanSpawnEgg"] = "minecraft:enderman_spawn_egg";
  MinecraftItemTypes2["EndermiteSpawnEgg"] = "minecraft:endermite_spawn_egg";
  MinecraftItemTypes2["EvokerSpawnEgg"] = "minecraft:evoker_spawn_egg";
  MinecraftItemTypes2["ExperienceBottle"] = "minecraft:experience_bottle";
  MinecraftItemTypes2["ExplorerPotterySherd"] = "minecraft:explorer_pottery_sherd";
  MinecraftItemTypes2["ExposedChiseledCopper"] = "minecraft:exposed_chiseled_copper";
  MinecraftItemTypes2["ExposedCopper"] = "minecraft:exposed_copper";
  MinecraftItemTypes2["ExposedCopperBars"] = "minecraft:exposed_copper_bars";
  MinecraftItemTypes2["ExposedCopperBulb"] = "minecraft:exposed_copper_bulb";
  MinecraftItemTypes2["ExposedCopperChain"] = "minecraft:exposed_copper_chain";
  MinecraftItemTypes2["ExposedCopperChest"] = "minecraft:exposed_copper_chest";
  MinecraftItemTypes2["ExposedCopperDoor"] = "minecraft:exposed_copper_door";
  MinecraftItemTypes2["ExposedCopperGolemStatue"] = "minecraft:exposed_copper_golem_statue";
  MinecraftItemTypes2["ExposedCopperGrate"] = "minecraft:exposed_copper_grate";
  MinecraftItemTypes2["ExposedCopperLantern"] = "minecraft:exposed_copper_lantern";
  MinecraftItemTypes2["ExposedCopperTrapdoor"] = "minecraft:exposed_copper_trapdoor";
  MinecraftItemTypes2["ExposedCutCopper"] = "minecraft:exposed_cut_copper";
  MinecraftItemTypes2["ExposedCutCopperSlab"] = "minecraft:exposed_cut_copper_slab";
  MinecraftItemTypes2["ExposedCutCopperStairs"] = "minecraft:exposed_cut_copper_stairs";
  MinecraftItemTypes2["ExposedLightningRod"] = "minecraft:exposed_lightning_rod";
  MinecraftItemTypes2["EyeArmorTrimSmithingTemplate"] = "minecraft:eye_armor_trim_smithing_template";
  MinecraftItemTypes2["Farmland"] = "minecraft:farmland";
  MinecraftItemTypes2["Feather"] = "minecraft:feather";
  MinecraftItemTypes2["FenceGate"] = "minecraft:fence_gate";
  MinecraftItemTypes2["FermentedSpiderEye"] = "minecraft:fermented_spider_eye";
  MinecraftItemTypes2["Fern"] = "minecraft:fern";
  MinecraftItemTypes2["FieldMasonedBannerPattern"] = "minecraft:field_masoned_banner_pattern";
  MinecraftItemTypes2["FilledMap"] = "minecraft:filled_map";
  MinecraftItemTypes2["FireCharge"] = "minecraft:fire_charge";
  MinecraftItemTypes2["FireCoral"] = "minecraft:fire_coral";
  MinecraftItemTypes2["FireCoralBlock"] = "minecraft:fire_coral_block";
  MinecraftItemTypes2["FireCoralFan"] = "minecraft:fire_coral_fan";
  MinecraftItemTypes2["FireflyBush"] = "minecraft:firefly_bush";
  MinecraftItemTypes2["FireworkRocket"] = "minecraft:firework_rocket";
  MinecraftItemTypes2["FireworkStar"] = "minecraft:firework_star";
  MinecraftItemTypes2["FishingRod"] = "minecraft:fishing_rod";
  MinecraftItemTypes2["FletchingTable"] = "minecraft:fletching_table";
  MinecraftItemTypes2["Flint"] = "minecraft:flint";
  MinecraftItemTypes2["FlintAndSteel"] = "minecraft:flint_and_steel";
  MinecraftItemTypes2["FlowArmorTrimSmithingTemplate"] = "minecraft:flow_armor_trim_smithing_template";
  MinecraftItemTypes2["FlowBannerPattern"] = "minecraft:flow_banner_pattern";
  MinecraftItemTypes2["FlowPotterySherd"] = "minecraft:flow_pottery_sherd";
  MinecraftItemTypes2["FlowerBannerPattern"] = "minecraft:flower_banner_pattern";
  MinecraftItemTypes2["FlowerPot"] = "minecraft:flower_pot";
  MinecraftItemTypes2["FloweringAzalea"] = "minecraft:flowering_azalea";
  MinecraftItemTypes2["FoxSpawnEgg"] = "minecraft:fox_spawn_egg";
  MinecraftItemTypes2["Frame"] = "minecraft:frame";
  MinecraftItemTypes2["FriendPotterySherd"] = "minecraft:friend_pottery_sherd";
  MinecraftItemTypes2["FrogSpawn"] = "minecraft:frog_spawn";
  MinecraftItemTypes2["FrogSpawnEgg"] = "minecraft:frog_spawn_egg";
  MinecraftItemTypes2["FrostedIce"] = "minecraft:frosted_ice";
  MinecraftItemTypes2["Furnace"] = "minecraft:furnace";
  MinecraftItemTypes2["GhastSpawnEgg"] = "minecraft:ghast_spawn_egg";
  MinecraftItemTypes2["GhastTear"] = "minecraft:ghast_tear";
  MinecraftItemTypes2["GildedBlackstone"] = "minecraft:gilded_blackstone";
  MinecraftItemTypes2["Glass"] = "minecraft:glass";
  MinecraftItemTypes2["GlassBottle"] = "minecraft:glass_bottle";
  MinecraftItemTypes2["GlassPane"] = "minecraft:glass_pane";
  MinecraftItemTypes2["GlisteringMelonSlice"] = "minecraft:glistering_melon_slice";
  MinecraftItemTypes2["GlobeBannerPattern"] = "minecraft:globe_banner_pattern";
  MinecraftItemTypes2["GlowBerries"] = "minecraft:glow_berries";
  MinecraftItemTypes2["GlowFrame"] = "minecraft:glow_frame";
  MinecraftItemTypes2["GlowInkSac"] = "minecraft:glow_ink_sac";
  MinecraftItemTypes2["GlowLichen"] = "minecraft:glow_lichen";
  MinecraftItemTypes2["GlowSquidSpawnEgg"] = "minecraft:glow_squid_spawn_egg";
  MinecraftItemTypes2["Glowstone"] = "minecraft:glowstone";
  MinecraftItemTypes2["GlowstoneDust"] = "minecraft:glowstone_dust";
  MinecraftItemTypes2["GoatHorn"] = "minecraft:goat_horn";
  MinecraftItemTypes2["GoatSpawnEgg"] = "minecraft:goat_spawn_egg";
  MinecraftItemTypes2["GoldBlock"] = "minecraft:gold_block";
  MinecraftItemTypes2["GoldIngot"] = "minecraft:gold_ingot";
  MinecraftItemTypes2["GoldNugget"] = "minecraft:gold_nugget";
  MinecraftItemTypes2["GoldOre"] = "minecraft:gold_ore";
  MinecraftItemTypes2["GoldenApple"] = "minecraft:golden_apple";
  MinecraftItemTypes2["GoldenAxe"] = "minecraft:golden_axe";
  MinecraftItemTypes2["GoldenBoots"] = "minecraft:golden_boots";
  MinecraftItemTypes2["GoldenCarrot"] = "minecraft:golden_carrot";
  MinecraftItemTypes2["GoldenChestplate"] = "minecraft:golden_chestplate";
  MinecraftItemTypes2["GoldenDandelion"] = "minecraft:golden_dandelion";
  MinecraftItemTypes2["GoldenHelmet"] = "minecraft:golden_helmet";
  MinecraftItemTypes2["GoldenHoe"] = "minecraft:golden_hoe";
  MinecraftItemTypes2["GoldenHorseArmor"] = "minecraft:golden_horse_armor";
  MinecraftItemTypes2["GoldenLeggings"] = "minecraft:golden_leggings";
  MinecraftItemTypes2["GoldenNautilusArmor"] = "minecraft:golden_nautilus_armor";
  MinecraftItemTypes2["GoldenPickaxe"] = "minecraft:golden_pickaxe";
  MinecraftItemTypes2["GoldenRail"] = "minecraft:golden_rail";
  MinecraftItemTypes2["GoldenShovel"] = "minecraft:golden_shovel";
  MinecraftItemTypes2["GoldenSpear"] = "minecraft:golden_spear";
  MinecraftItemTypes2["GoldenSword"] = "minecraft:golden_sword";
  MinecraftItemTypes2["Granite"] = "minecraft:granite";
  MinecraftItemTypes2["GraniteSlab"] = "minecraft:granite_slab";
  MinecraftItemTypes2["GraniteStairs"] = "minecraft:granite_stairs";
  MinecraftItemTypes2["GraniteWall"] = "minecraft:granite_wall";
  MinecraftItemTypes2["GrassBlock"] = "minecraft:grass_block";
  MinecraftItemTypes2["GrassPath"] = "minecraft:grass_path";
  MinecraftItemTypes2["Gravel"] = "minecraft:gravel";
  MinecraftItemTypes2["GrayBundle"] = "minecraft:gray_bundle";
  MinecraftItemTypes2["GrayCandle"] = "minecraft:gray_candle";
  MinecraftItemTypes2["GrayCarpet"] = "minecraft:gray_carpet";
  MinecraftItemTypes2["GrayConcrete"] = "minecraft:gray_concrete";
  MinecraftItemTypes2["GrayConcretePowder"] = "minecraft:gray_concrete_powder";
  MinecraftItemTypes2["GrayDye"] = "minecraft:gray_dye";
  MinecraftItemTypes2["GrayGlazedTerracotta"] = "minecraft:gray_glazed_terracotta";
  MinecraftItemTypes2["GrayHarness"] = "minecraft:gray_harness";
  MinecraftItemTypes2["GrayShulkerBox"] = "minecraft:gray_shulker_box";
  MinecraftItemTypes2["GrayStainedGlass"] = "minecraft:gray_stained_glass";
  MinecraftItemTypes2["GrayStainedGlassPane"] = "minecraft:gray_stained_glass_pane";
  MinecraftItemTypes2["GrayTerracotta"] = "minecraft:gray_terracotta";
  MinecraftItemTypes2["GrayWool"] = "minecraft:gray_wool";
  MinecraftItemTypes2["GreenBundle"] = "minecraft:green_bundle";
  MinecraftItemTypes2["GreenCandle"] = "minecraft:green_candle";
  MinecraftItemTypes2["GreenCarpet"] = "minecraft:green_carpet";
  MinecraftItemTypes2["GreenConcrete"] = "minecraft:green_concrete";
  MinecraftItemTypes2["GreenConcretePowder"] = "minecraft:green_concrete_powder";
  MinecraftItemTypes2["GreenDye"] = "minecraft:green_dye";
  MinecraftItemTypes2["GreenGlazedTerracotta"] = "minecraft:green_glazed_terracotta";
  MinecraftItemTypes2["GreenHarness"] = "minecraft:green_harness";
  MinecraftItemTypes2["GreenShulkerBox"] = "minecraft:green_shulker_box";
  MinecraftItemTypes2["GreenStainedGlass"] = "minecraft:green_stained_glass";
  MinecraftItemTypes2["GreenStainedGlassPane"] = "minecraft:green_stained_glass_pane";
  MinecraftItemTypes2["GreenTerracotta"] = "minecraft:green_terracotta";
  MinecraftItemTypes2["GreenWool"] = "minecraft:green_wool";
  MinecraftItemTypes2["Grindstone"] = "minecraft:grindstone";
  MinecraftItemTypes2["GuardianSpawnEgg"] = "minecraft:guardian_spawn_egg";
  MinecraftItemTypes2["Gunpowder"] = "minecraft:gunpowder";
  MinecraftItemTypes2["GusterBannerPattern"] = "minecraft:guster_banner_pattern";
  MinecraftItemTypes2["GusterPotterySherd"] = "minecraft:guster_pottery_sherd";
  MinecraftItemTypes2["HangingRoots"] = "minecraft:hanging_roots";
  MinecraftItemTypes2["HappyGhastSpawnEgg"] = "minecraft:happy_ghast_spawn_egg";
  MinecraftItemTypes2["HardenedClay"] = "minecraft:hardened_clay";
  MinecraftItemTypes2["HayBlock"] = "minecraft:hay_block";
  MinecraftItemTypes2["HeartOfTheSea"] = "minecraft:heart_of_the_sea";
  MinecraftItemTypes2["HeartPotterySherd"] = "minecraft:heart_pottery_sherd";
  MinecraftItemTypes2["HeartbreakPotterySherd"] = "minecraft:heartbreak_pottery_sherd";
  MinecraftItemTypes2["HeavyCore"] = "minecraft:heavy_core";
  MinecraftItemTypes2["HeavyWeightedPressurePlate"] = "minecraft:heavy_weighted_pressure_plate";
  MinecraftItemTypes2["HoglinSpawnEgg"] = "minecraft:hoglin_spawn_egg";
  MinecraftItemTypes2["HoneyBlock"] = "minecraft:honey_block";
  MinecraftItemTypes2["HoneyBottle"] = "minecraft:honey_bottle";
  MinecraftItemTypes2["Honeycomb"] = "minecraft:honeycomb";
  MinecraftItemTypes2["HoneycombBlock"] = "minecraft:honeycomb_block";
  MinecraftItemTypes2["Hopper"] = "minecraft:hopper";
  MinecraftItemTypes2["HopperMinecart"] = "minecraft:hopper_minecart";
  MinecraftItemTypes2["HornCoral"] = "minecraft:horn_coral";
  MinecraftItemTypes2["HornCoralBlock"] = "minecraft:horn_coral_block";
  MinecraftItemTypes2["HornCoralFan"] = "minecraft:horn_coral_fan";
  MinecraftItemTypes2["HorseSpawnEgg"] = "minecraft:horse_spawn_egg";
  MinecraftItemTypes2["HostArmorTrimSmithingTemplate"] = "minecraft:host_armor_trim_smithing_template";
  MinecraftItemTypes2["HowlPotterySherd"] = "minecraft:howl_pottery_sherd";
  MinecraftItemTypes2["HuskSpawnEgg"] = "minecraft:husk_spawn_egg";
  MinecraftItemTypes2["Ice"] = "minecraft:ice";
  MinecraftItemTypes2["InfestedChiseledStoneBricks"] = "minecraft:infested_chiseled_stone_bricks";
  MinecraftItemTypes2["InfestedCobblestone"] = "minecraft:infested_cobblestone";
  MinecraftItemTypes2["InfestedCrackedStoneBricks"] = "minecraft:infested_cracked_stone_bricks";
  MinecraftItemTypes2["InfestedDeepslate"] = "minecraft:infested_deepslate";
  MinecraftItemTypes2["InfestedMossyStoneBricks"] = "minecraft:infested_mossy_stone_bricks";
  MinecraftItemTypes2["InfestedStone"] = "minecraft:infested_stone";
  MinecraftItemTypes2["InfestedStoneBricks"] = "minecraft:infested_stone_bricks";
  MinecraftItemTypes2["InkSac"] = "minecraft:ink_sac";
  MinecraftItemTypes2["IronAxe"] = "minecraft:iron_axe";
  MinecraftItemTypes2["IronBars"] = "minecraft:iron_bars";
  MinecraftItemTypes2["IronBlock"] = "minecraft:iron_block";
  MinecraftItemTypes2["IronBoots"] = "minecraft:iron_boots";
  MinecraftItemTypes2["IronChain"] = "minecraft:iron_chain";
  MinecraftItemTypes2["IronChestplate"] = "minecraft:iron_chestplate";
  MinecraftItemTypes2["IronDoor"] = "minecraft:iron_door";
  MinecraftItemTypes2["IronGolemSpawnEgg"] = "minecraft:iron_golem_spawn_egg";
  MinecraftItemTypes2["IronHelmet"] = "minecraft:iron_helmet";
  MinecraftItemTypes2["IronHoe"] = "minecraft:iron_hoe";
  MinecraftItemTypes2["IronHorseArmor"] = "minecraft:iron_horse_armor";
  MinecraftItemTypes2["IronIngot"] = "minecraft:iron_ingot";
  MinecraftItemTypes2["IronLeggings"] = "minecraft:iron_leggings";
  MinecraftItemTypes2["IronNautilusArmor"] = "minecraft:iron_nautilus_armor";
  MinecraftItemTypes2["IronNugget"] = "minecraft:iron_nugget";
  MinecraftItemTypes2["IronOre"] = "minecraft:iron_ore";
  MinecraftItemTypes2["IronPickaxe"] = "minecraft:iron_pickaxe";
  MinecraftItemTypes2["IronShovel"] = "minecraft:iron_shovel";
  MinecraftItemTypes2["IronSpear"] = "minecraft:iron_spear";
  MinecraftItemTypes2["IronSword"] = "minecraft:iron_sword";
  MinecraftItemTypes2["IronTrapdoor"] = "minecraft:iron_trapdoor";
  MinecraftItemTypes2["Jigsaw"] = "minecraft:jigsaw";
  MinecraftItemTypes2["Jukebox"] = "minecraft:jukebox";
  MinecraftItemTypes2["JungleBoat"] = "minecraft:jungle_boat";
  MinecraftItemTypes2["JungleButton"] = "minecraft:jungle_button";
  MinecraftItemTypes2["JungleChestBoat"] = "minecraft:jungle_chest_boat";
  MinecraftItemTypes2["JungleDoor"] = "minecraft:jungle_door";
  MinecraftItemTypes2["JungleFence"] = "minecraft:jungle_fence";
  MinecraftItemTypes2["JungleFenceGate"] = "minecraft:jungle_fence_gate";
  MinecraftItemTypes2["JungleHangingSign"] = "minecraft:jungle_hanging_sign";
  MinecraftItemTypes2["JungleLeaves"] = "minecraft:jungle_leaves";
  MinecraftItemTypes2["JungleLog"] = "minecraft:jungle_log";
  MinecraftItemTypes2["JunglePlanks"] = "minecraft:jungle_planks";
  MinecraftItemTypes2["JunglePressurePlate"] = "minecraft:jungle_pressure_plate";
  MinecraftItemTypes2["JungleSapling"] = "minecraft:jungle_sapling";
  MinecraftItemTypes2["JungleShelf"] = "minecraft:jungle_shelf";
  MinecraftItemTypes2["JungleSign"] = "minecraft:jungle_sign";
  MinecraftItemTypes2["JungleSlab"] = "minecraft:jungle_slab";
  MinecraftItemTypes2["JungleStairs"] = "minecraft:jungle_stairs";
  MinecraftItemTypes2["JungleTrapdoor"] = "minecraft:jungle_trapdoor";
  MinecraftItemTypes2["JungleWood"] = "minecraft:jungle_wood";
  MinecraftItemTypes2["Kelp"] = "minecraft:kelp";
  MinecraftItemTypes2["Ladder"] = "minecraft:ladder";
  MinecraftItemTypes2["Lantern"] = "minecraft:lantern";
  MinecraftItemTypes2["LapisBlock"] = "minecraft:lapis_block";
  MinecraftItemTypes2["LapisLazuli"] = "minecraft:lapis_lazuli";
  MinecraftItemTypes2["LapisOre"] = "minecraft:lapis_ore";
  MinecraftItemTypes2["LargeAmethystBud"] = "minecraft:large_amethyst_bud";
  MinecraftItemTypes2["LargeFern"] = "minecraft:large_fern";
  MinecraftItemTypes2["LavaBucket"] = "minecraft:lava_bucket";
  MinecraftItemTypes2["Lead"] = "minecraft:lead";
  MinecraftItemTypes2["LeafLitter"] = "minecraft:leaf_litter";
  MinecraftItemTypes2["Leather"] = "minecraft:leather";
  MinecraftItemTypes2["LeatherBoots"] = "minecraft:leather_boots";
  MinecraftItemTypes2["LeatherChestplate"] = "minecraft:leather_chestplate";
  MinecraftItemTypes2["LeatherHelmet"] = "minecraft:leather_helmet";
  MinecraftItemTypes2["LeatherHorseArmor"] = "minecraft:leather_horse_armor";
  MinecraftItemTypes2["LeatherLeggings"] = "minecraft:leather_leggings";
  MinecraftItemTypes2["Lectern"] = "minecraft:lectern";
  MinecraftItemTypes2["Lever"] = "minecraft:lever";
  MinecraftItemTypes2["LightBlock0"] = "minecraft:light_block_0";
  MinecraftItemTypes2["LightBlock1"] = "minecraft:light_block_1";
  MinecraftItemTypes2["LightBlock10"] = "minecraft:light_block_10";
  MinecraftItemTypes2["LightBlock11"] = "minecraft:light_block_11";
  MinecraftItemTypes2["LightBlock12"] = "minecraft:light_block_12";
  MinecraftItemTypes2["LightBlock13"] = "minecraft:light_block_13";
  MinecraftItemTypes2["LightBlock14"] = "minecraft:light_block_14";
  MinecraftItemTypes2["LightBlock15"] = "minecraft:light_block_15";
  MinecraftItemTypes2["LightBlock2"] = "minecraft:light_block_2";
  MinecraftItemTypes2["LightBlock3"] = "minecraft:light_block_3";
  MinecraftItemTypes2["LightBlock4"] = "minecraft:light_block_4";
  MinecraftItemTypes2["LightBlock5"] = "minecraft:light_block_5";
  MinecraftItemTypes2["LightBlock6"] = "minecraft:light_block_6";
  MinecraftItemTypes2["LightBlock7"] = "minecraft:light_block_7";
  MinecraftItemTypes2["LightBlock8"] = "minecraft:light_block_8";
  MinecraftItemTypes2["LightBlock9"] = "minecraft:light_block_9";
  MinecraftItemTypes2["LightBlueBundle"] = "minecraft:light_blue_bundle";
  MinecraftItemTypes2["LightBlueCandle"] = "minecraft:light_blue_candle";
  MinecraftItemTypes2["LightBlueCarpet"] = "minecraft:light_blue_carpet";
  MinecraftItemTypes2["LightBlueConcrete"] = "minecraft:light_blue_concrete";
  MinecraftItemTypes2["LightBlueConcretePowder"] = "minecraft:light_blue_concrete_powder";
  MinecraftItemTypes2["LightBlueDye"] = "minecraft:light_blue_dye";
  MinecraftItemTypes2["LightBlueGlazedTerracotta"] = "minecraft:light_blue_glazed_terracotta";
  MinecraftItemTypes2["LightBlueHarness"] = "minecraft:light_blue_harness";
  MinecraftItemTypes2["LightBlueShulkerBox"] = "minecraft:light_blue_shulker_box";
  MinecraftItemTypes2["LightBlueStainedGlass"] = "minecraft:light_blue_stained_glass";
  MinecraftItemTypes2["LightBlueStainedGlassPane"] = "minecraft:light_blue_stained_glass_pane";
  MinecraftItemTypes2["LightBlueTerracotta"] = "minecraft:light_blue_terracotta";
  MinecraftItemTypes2["LightBlueWool"] = "minecraft:light_blue_wool";
  MinecraftItemTypes2["LightGrayBundle"] = "minecraft:light_gray_bundle";
  MinecraftItemTypes2["LightGrayCandle"] = "minecraft:light_gray_candle";
  MinecraftItemTypes2["LightGrayCarpet"] = "minecraft:light_gray_carpet";
  MinecraftItemTypes2["LightGrayConcrete"] = "minecraft:light_gray_concrete";
  MinecraftItemTypes2["LightGrayConcretePowder"] = "minecraft:light_gray_concrete_powder";
  MinecraftItemTypes2["LightGrayDye"] = "minecraft:light_gray_dye";
  MinecraftItemTypes2["LightGrayHarness"] = "minecraft:light_gray_harness";
  MinecraftItemTypes2["LightGrayShulkerBox"] = "minecraft:light_gray_shulker_box";
  MinecraftItemTypes2["LightGrayStainedGlass"] = "minecraft:light_gray_stained_glass";
  MinecraftItemTypes2["LightGrayStainedGlassPane"] = "minecraft:light_gray_stained_glass_pane";
  MinecraftItemTypes2["LightGrayTerracotta"] = "minecraft:light_gray_terracotta";
  MinecraftItemTypes2["LightGrayWool"] = "minecraft:light_gray_wool";
  MinecraftItemTypes2["LightWeightedPressurePlate"] = "minecraft:light_weighted_pressure_plate";
  MinecraftItemTypes2["LightningRod"] = "minecraft:lightning_rod";
  MinecraftItemTypes2["Lilac"] = "minecraft:lilac";
  MinecraftItemTypes2["LilyOfTheValley"] = "minecraft:lily_of_the_valley";
  MinecraftItemTypes2["LimeBundle"] = "minecraft:lime_bundle";
  MinecraftItemTypes2["LimeCandle"] = "minecraft:lime_candle";
  MinecraftItemTypes2["LimeCarpet"] = "minecraft:lime_carpet";
  MinecraftItemTypes2["LimeConcrete"] = "minecraft:lime_concrete";
  MinecraftItemTypes2["LimeConcretePowder"] = "minecraft:lime_concrete_powder";
  MinecraftItemTypes2["LimeDye"] = "minecraft:lime_dye";
  MinecraftItemTypes2["LimeGlazedTerracotta"] = "minecraft:lime_glazed_terracotta";
  MinecraftItemTypes2["LimeHarness"] = "minecraft:lime_harness";
  MinecraftItemTypes2["LimeShulkerBox"] = "minecraft:lime_shulker_box";
  MinecraftItemTypes2["LimeStainedGlass"] = "minecraft:lime_stained_glass";
  MinecraftItemTypes2["LimeStainedGlassPane"] = "minecraft:lime_stained_glass_pane";
  MinecraftItemTypes2["LimeTerracotta"] = "minecraft:lime_terracotta";
  MinecraftItemTypes2["LimeWool"] = "minecraft:lime_wool";
  MinecraftItemTypes2["LingeringPotion"] = "minecraft:lingering_potion";
  MinecraftItemTypes2["LitPumpkin"] = "minecraft:lit_pumpkin";
  MinecraftItemTypes2["LlamaSpawnEgg"] = "minecraft:llama_spawn_egg";
  MinecraftItemTypes2["Lodestone"] = "minecraft:lodestone";
  MinecraftItemTypes2["LodestoneCompass"] = "minecraft:lodestone_compass";
  MinecraftItemTypes2["Loom"] = "minecraft:loom";
  MinecraftItemTypes2["Mace"] = "minecraft:mace";
  MinecraftItemTypes2["MagentaBundle"] = "minecraft:magenta_bundle";
  MinecraftItemTypes2["MagentaCandle"] = "minecraft:magenta_candle";
  MinecraftItemTypes2["MagentaCarpet"] = "minecraft:magenta_carpet";
  MinecraftItemTypes2["MagentaConcrete"] = "minecraft:magenta_concrete";
  MinecraftItemTypes2["MagentaConcretePowder"] = "minecraft:magenta_concrete_powder";
  MinecraftItemTypes2["MagentaDye"] = "minecraft:magenta_dye";
  MinecraftItemTypes2["MagentaGlazedTerracotta"] = "minecraft:magenta_glazed_terracotta";
  MinecraftItemTypes2["MagentaHarness"] = "minecraft:magenta_harness";
  MinecraftItemTypes2["MagentaShulkerBox"] = "minecraft:magenta_shulker_box";
  MinecraftItemTypes2["MagentaStainedGlass"] = "minecraft:magenta_stained_glass";
  MinecraftItemTypes2["MagentaStainedGlassPane"] = "minecraft:magenta_stained_glass_pane";
  MinecraftItemTypes2["MagentaTerracotta"] = "minecraft:magenta_terracotta";
  MinecraftItemTypes2["MagentaWool"] = "minecraft:magenta_wool";
  MinecraftItemTypes2["Magma"] = "minecraft:magma";
  MinecraftItemTypes2["MagmaCream"] = "minecraft:magma_cream";
  MinecraftItemTypes2["MagmaCubeSpawnEgg"] = "minecraft:magma_cube_spawn_egg";
  MinecraftItemTypes2["MangroveBoat"] = "minecraft:mangrove_boat";
  MinecraftItemTypes2["MangroveButton"] = "minecraft:mangrove_button";
  MinecraftItemTypes2["MangroveChestBoat"] = "minecraft:mangrove_chest_boat";
  MinecraftItemTypes2["MangroveDoor"] = "minecraft:mangrove_door";
  MinecraftItemTypes2["MangroveFence"] = "minecraft:mangrove_fence";
  MinecraftItemTypes2["MangroveFenceGate"] = "minecraft:mangrove_fence_gate";
  MinecraftItemTypes2["MangroveHangingSign"] = "minecraft:mangrove_hanging_sign";
  MinecraftItemTypes2["MangroveLeaves"] = "minecraft:mangrove_leaves";
  MinecraftItemTypes2["MangroveLog"] = "minecraft:mangrove_log";
  MinecraftItemTypes2["MangrovePlanks"] = "minecraft:mangrove_planks";
  MinecraftItemTypes2["MangrovePressurePlate"] = "minecraft:mangrove_pressure_plate";
  MinecraftItemTypes2["MangrovePropagule"] = "minecraft:mangrove_propagule";
  MinecraftItemTypes2["MangroveRoots"] = "minecraft:mangrove_roots";
  MinecraftItemTypes2["MangroveShelf"] = "minecraft:mangrove_shelf";
  MinecraftItemTypes2["MangroveSign"] = "minecraft:mangrove_sign";
  MinecraftItemTypes2["MangroveSlab"] = "minecraft:mangrove_slab";
  MinecraftItemTypes2["MangroveStairs"] = "minecraft:mangrove_stairs";
  MinecraftItemTypes2["MangroveTrapdoor"] = "minecraft:mangrove_trapdoor";
  MinecraftItemTypes2["MangroveWood"] = "minecraft:mangrove_wood";
  MinecraftItemTypes2["MediumAmethystBud"] = "minecraft:medium_amethyst_bud";
  MinecraftItemTypes2["MelonBlock"] = "minecraft:melon_block";
  MinecraftItemTypes2["MelonSeeds"] = "minecraft:melon_seeds";
  MinecraftItemTypes2["MelonSlice"] = "minecraft:melon_slice";
  MinecraftItemTypes2["MilkBucket"] = "minecraft:milk_bucket";
  MinecraftItemTypes2["Minecart"] = "minecraft:minecart";
  MinecraftItemTypes2["MinerPotterySherd"] = "minecraft:miner_pottery_sherd";
  MinecraftItemTypes2["MobSpawner"] = "minecraft:mob_spawner";
  MinecraftItemTypes2["MojangBannerPattern"] = "minecraft:mojang_banner_pattern";
  MinecraftItemTypes2["MooshroomSpawnEgg"] = "minecraft:mooshroom_spawn_egg";
  MinecraftItemTypes2["MossBlock"] = "minecraft:moss_block";
  MinecraftItemTypes2["MossCarpet"] = "minecraft:moss_carpet";
  MinecraftItemTypes2["MossyCobblestone"] = "minecraft:mossy_cobblestone";
  MinecraftItemTypes2["MossyCobblestoneSlab"] = "minecraft:mossy_cobblestone_slab";
  MinecraftItemTypes2["MossyCobblestoneStairs"] = "minecraft:mossy_cobblestone_stairs";
  MinecraftItemTypes2["MossyCobblestoneWall"] = "minecraft:mossy_cobblestone_wall";
  MinecraftItemTypes2["MossyStoneBrickSlab"] = "minecraft:mossy_stone_brick_slab";
  MinecraftItemTypes2["MossyStoneBrickStairs"] = "minecraft:mossy_stone_brick_stairs";
  MinecraftItemTypes2["MossyStoneBrickWall"] = "minecraft:mossy_stone_brick_wall";
  MinecraftItemTypes2["MossyStoneBricks"] = "minecraft:mossy_stone_bricks";
  MinecraftItemTypes2["MournerPotterySherd"] = "minecraft:mourner_pottery_sherd";
  MinecraftItemTypes2["Mud"] = "minecraft:mud";
  MinecraftItemTypes2["MudBrickSlab"] = "minecraft:mud_brick_slab";
  MinecraftItemTypes2["MudBrickStairs"] = "minecraft:mud_brick_stairs";
  MinecraftItemTypes2["MudBrickWall"] = "minecraft:mud_brick_wall";
  MinecraftItemTypes2["MudBricks"] = "minecraft:mud_bricks";
  MinecraftItemTypes2["MuddyMangroveRoots"] = "minecraft:muddy_mangrove_roots";
  MinecraftItemTypes2["MuleSpawnEgg"] = "minecraft:mule_spawn_egg";
  MinecraftItemTypes2["MushroomStem"] = "minecraft:mushroom_stem";
  MinecraftItemTypes2["MushroomStew"] = "minecraft:mushroom_stew";
  MinecraftItemTypes2["MusicDisc11"] = "minecraft:music_disc_11";
  MinecraftItemTypes2["MusicDisc13"] = "minecraft:music_disc_13";
  MinecraftItemTypes2["MusicDisc5"] = "minecraft:music_disc_5";
  MinecraftItemTypes2["MusicDiscBlocks"] = "minecraft:music_disc_blocks";
  MinecraftItemTypes2["MusicDiscCat"] = "minecraft:music_disc_cat";
  MinecraftItemTypes2["MusicDiscChirp"] = "minecraft:music_disc_chirp";
  MinecraftItemTypes2["MusicDiscCreator"] = "minecraft:music_disc_creator";
  MinecraftItemTypes2["MusicDiscCreatorMusicBox"] = "minecraft:music_disc_creator_music_box";
  MinecraftItemTypes2["MusicDiscFar"] = "minecraft:music_disc_far";
  MinecraftItemTypes2["MusicDiscLavaChicken"] = "minecraft:music_disc_lava_chicken";
  MinecraftItemTypes2["MusicDiscMall"] = "minecraft:music_disc_mall";
  MinecraftItemTypes2["MusicDiscMellohi"] = "minecraft:music_disc_mellohi";
  MinecraftItemTypes2["MusicDiscOtherside"] = "minecraft:music_disc_otherside";
  MinecraftItemTypes2["MusicDiscPigstep"] = "minecraft:music_disc_pigstep";
  MinecraftItemTypes2["MusicDiscPrecipice"] = "minecraft:music_disc_precipice";
  MinecraftItemTypes2["MusicDiscRelic"] = "minecraft:music_disc_relic";
  MinecraftItemTypes2["MusicDiscStal"] = "minecraft:music_disc_stal";
  MinecraftItemTypes2["MusicDiscStrad"] = "minecraft:music_disc_strad";
  MinecraftItemTypes2["MusicDiscTears"] = "minecraft:music_disc_tears";
  MinecraftItemTypes2["MusicDiscWait"] = "minecraft:music_disc_wait";
  MinecraftItemTypes2["MusicDiscWard"] = "minecraft:music_disc_ward";
  MinecraftItemTypes2["Mutton"] = "minecraft:mutton";
  MinecraftItemTypes2["Mycelium"] = "minecraft:mycelium";
  MinecraftItemTypes2["NameTag"] = "minecraft:name_tag";
  MinecraftItemTypes2["NautilusShell"] = "minecraft:nautilus_shell";
  MinecraftItemTypes2["NautilusSpawnEgg"] = "minecraft:nautilus_spawn_egg";
  MinecraftItemTypes2["NetherBrick"] = "minecraft:nether_brick";
  MinecraftItemTypes2["NetherBrickFence"] = "minecraft:nether_brick_fence";
  MinecraftItemTypes2["NetherBrickSlab"] = "minecraft:nether_brick_slab";
  MinecraftItemTypes2["NetherBrickStairs"] = "minecraft:nether_brick_stairs";
  MinecraftItemTypes2["NetherBrickWall"] = "minecraft:nether_brick_wall";
  MinecraftItemTypes2["NetherGoldOre"] = "minecraft:nether_gold_ore";
  MinecraftItemTypes2["NetherSprouts"] = "minecraft:nether_sprouts";
  MinecraftItemTypes2["NetherStar"] = "minecraft:nether_star";
  MinecraftItemTypes2["NetherWart"] = "minecraft:nether_wart";
  MinecraftItemTypes2["NetherWartBlock"] = "minecraft:nether_wart_block";
  MinecraftItemTypes2["Netherbrick"] = "minecraft:netherbrick";
  MinecraftItemTypes2["NetheriteAxe"] = "minecraft:netherite_axe";
  MinecraftItemTypes2["NetheriteBlock"] = "minecraft:netherite_block";
  MinecraftItemTypes2["NetheriteBoots"] = "minecraft:netherite_boots";
  MinecraftItemTypes2["NetheriteChestplate"] = "minecraft:netherite_chestplate";
  MinecraftItemTypes2["NetheriteHelmet"] = "minecraft:netherite_helmet";
  MinecraftItemTypes2["NetheriteHoe"] = "minecraft:netherite_hoe";
  MinecraftItemTypes2["NetheriteHorseArmor"] = "minecraft:netherite_horse_armor";
  MinecraftItemTypes2["NetheriteIngot"] = "minecraft:netherite_ingot";
  MinecraftItemTypes2["NetheriteLeggings"] = "minecraft:netherite_leggings";
  MinecraftItemTypes2["NetheriteNautilusArmor"] = "minecraft:netherite_nautilus_armor";
  MinecraftItemTypes2["NetheritePickaxe"] = "minecraft:netherite_pickaxe";
  MinecraftItemTypes2["NetheriteScrap"] = "minecraft:netherite_scrap";
  MinecraftItemTypes2["NetheriteShovel"] = "minecraft:netherite_shovel";
  MinecraftItemTypes2["NetheriteSpear"] = "minecraft:netherite_spear";
  MinecraftItemTypes2["NetheriteSword"] = "minecraft:netherite_sword";
  MinecraftItemTypes2["NetheriteUpgradeSmithingTemplate"] = "minecraft:netherite_upgrade_smithing_template";
  MinecraftItemTypes2["Netherrack"] = "minecraft:netherrack";
  MinecraftItemTypes2["NormalStoneSlab"] = "minecraft:normal_stone_slab";
  MinecraftItemTypes2["NormalStoneStairs"] = "minecraft:normal_stone_stairs";
  MinecraftItemTypes2["Noteblock"] = "minecraft:noteblock";
  MinecraftItemTypes2["OakBoat"] = "minecraft:oak_boat";
  MinecraftItemTypes2["OakChestBoat"] = "minecraft:oak_chest_boat";
  MinecraftItemTypes2["OakFence"] = "minecraft:oak_fence";
  MinecraftItemTypes2["OakHangingSign"] = "minecraft:oak_hanging_sign";
  MinecraftItemTypes2["OakLeaves"] = "minecraft:oak_leaves";
  MinecraftItemTypes2["OakLog"] = "minecraft:oak_log";
  MinecraftItemTypes2["OakPlanks"] = "minecraft:oak_planks";
  MinecraftItemTypes2["OakSapling"] = "minecraft:oak_sapling";
  MinecraftItemTypes2["OakShelf"] = "minecraft:oak_shelf";
  MinecraftItemTypes2["OakSign"] = "minecraft:oak_sign";
  MinecraftItemTypes2["OakSlab"] = "minecraft:oak_slab";
  MinecraftItemTypes2["OakStairs"] = "minecraft:oak_stairs";
  MinecraftItemTypes2["OakWood"] = "minecraft:oak_wood";
  MinecraftItemTypes2["Observer"] = "minecraft:observer";
  MinecraftItemTypes2["Obsidian"] = "minecraft:obsidian";
  MinecraftItemTypes2["OcelotSpawnEgg"] = "minecraft:ocelot_spawn_egg";
  MinecraftItemTypes2["OchreFroglight"] = "minecraft:ochre_froglight";
  MinecraftItemTypes2["OminousBottle"] = "minecraft:ominous_bottle";
  MinecraftItemTypes2["OminousTrialKey"] = "minecraft:ominous_trial_key";
  MinecraftItemTypes2["OpenEyeblossom"] = "minecraft:open_eyeblossom";
  MinecraftItemTypes2["OrangeBundle"] = "minecraft:orange_bundle";
  MinecraftItemTypes2["OrangeCandle"] = "minecraft:orange_candle";
  MinecraftItemTypes2["OrangeCarpet"] = "minecraft:orange_carpet";
  MinecraftItemTypes2["OrangeConcrete"] = "minecraft:orange_concrete";
  MinecraftItemTypes2["OrangeConcretePowder"] = "minecraft:orange_concrete_powder";
  MinecraftItemTypes2["OrangeDye"] = "minecraft:orange_dye";
  MinecraftItemTypes2["OrangeGlazedTerracotta"] = "minecraft:orange_glazed_terracotta";
  MinecraftItemTypes2["OrangeHarness"] = "minecraft:orange_harness";
  MinecraftItemTypes2["OrangeShulkerBox"] = "minecraft:orange_shulker_box";
  MinecraftItemTypes2["OrangeStainedGlass"] = "minecraft:orange_stained_glass";
  MinecraftItemTypes2["OrangeStainedGlassPane"] = "minecraft:orange_stained_glass_pane";
  MinecraftItemTypes2["OrangeTerracotta"] = "minecraft:orange_terracotta";
  MinecraftItemTypes2["OrangeTulip"] = "minecraft:orange_tulip";
  MinecraftItemTypes2["OrangeWool"] = "minecraft:orange_wool";
  MinecraftItemTypes2["OxeyeDaisy"] = "minecraft:oxeye_daisy";
  MinecraftItemTypes2["OxidizedChiseledCopper"] = "minecraft:oxidized_chiseled_copper";
  MinecraftItemTypes2["OxidizedCopper"] = "minecraft:oxidized_copper";
  MinecraftItemTypes2["OxidizedCopperBars"] = "minecraft:oxidized_copper_bars";
  MinecraftItemTypes2["OxidizedCopperBulb"] = "minecraft:oxidized_copper_bulb";
  MinecraftItemTypes2["OxidizedCopperChain"] = "minecraft:oxidized_copper_chain";
  MinecraftItemTypes2["OxidizedCopperChest"] = "minecraft:oxidized_copper_chest";
  MinecraftItemTypes2["OxidizedCopperDoor"] = "minecraft:oxidized_copper_door";
  MinecraftItemTypes2["OxidizedCopperGolemStatue"] = "minecraft:oxidized_copper_golem_statue";
  MinecraftItemTypes2["OxidizedCopperGrate"] = "minecraft:oxidized_copper_grate";
  MinecraftItemTypes2["OxidizedCopperLantern"] = "minecraft:oxidized_copper_lantern";
  MinecraftItemTypes2["OxidizedCopperTrapdoor"] = "minecraft:oxidized_copper_trapdoor";
  MinecraftItemTypes2["OxidizedCutCopper"] = "minecraft:oxidized_cut_copper";
  MinecraftItemTypes2["OxidizedCutCopperSlab"] = "minecraft:oxidized_cut_copper_slab";
  MinecraftItemTypes2["OxidizedCutCopperStairs"] = "minecraft:oxidized_cut_copper_stairs";
  MinecraftItemTypes2["OxidizedLightningRod"] = "minecraft:oxidized_lightning_rod";
  MinecraftItemTypes2["PackedIce"] = "minecraft:packed_ice";
  MinecraftItemTypes2["PackedMud"] = "minecraft:packed_mud";
  MinecraftItemTypes2["Painting"] = "minecraft:painting";
  MinecraftItemTypes2["PaleHangingMoss"] = "minecraft:pale_hanging_moss";
  MinecraftItemTypes2["PaleMossBlock"] = "minecraft:pale_moss_block";
  MinecraftItemTypes2["PaleMossCarpet"] = "minecraft:pale_moss_carpet";
  MinecraftItemTypes2["PaleOakBoat"] = "minecraft:pale_oak_boat";
  MinecraftItemTypes2["PaleOakButton"] = "minecraft:pale_oak_button";
  MinecraftItemTypes2["PaleOakChestBoat"] = "minecraft:pale_oak_chest_boat";
  MinecraftItemTypes2["PaleOakDoor"] = "minecraft:pale_oak_door";
  MinecraftItemTypes2["PaleOakFence"] = "minecraft:pale_oak_fence";
  MinecraftItemTypes2["PaleOakFenceGate"] = "minecraft:pale_oak_fence_gate";
  MinecraftItemTypes2["PaleOakHangingSign"] = "minecraft:pale_oak_hanging_sign";
  MinecraftItemTypes2["PaleOakLeaves"] = "minecraft:pale_oak_leaves";
  MinecraftItemTypes2["PaleOakLog"] = "minecraft:pale_oak_log";
  MinecraftItemTypes2["PaleOakPlanks"] = "minecraft:pale_oak_planks";
  MinecraftItemTypes2["PaleOakPressurePlate"] = "minecraft:pale_oak_pressure_plate";
  MinecraftItemTypes2["PaleOakSapling"] = "minecraft:pale_oak_sapling";
  MinecraftItemTypes2["PaleOakShelf"] = "minecraft:pale_oak_shelf";
  MinecraftItemTypes2["PaleOakSign"] = "minecraft:pale_oak_sign";
  MinecraftItemTypes2["PaleOakSlab"] = "minecraft:pale_oak_slab";
  MinecraftItemTypes2["PaleOakStairs"] = "minecraft:pale_oak_stairs";
  MinecraftItemTypes2["PaleOakTrapdoor"] = "minecraft:pale_oak_trapdoor";
  MinecraftItemTypes2["PaleOakWood"] = "minecraft:pale_oak_wood";
  MinecraftItemTypes2["PandaSpawnEgg"] = "minecraft:panda_spawn_egg";
  MinecraftItemTypes2["Paper"] = "minecraft:paper";
  MinecraftItemTypes2["ParchedSpawnEgg"] = "minecraft:parched_spawn_egg";
  MinecraftItemTypes2["ParrotSpawnEgg"] = "minecraft:parrot_spawn_egg";
  MinecraftItemTypes2["PearlescentFroglight"] = "minecraft:pearlescent_froglight";
  MinecraftItemTypes2["Peony"] = "minecraft:peony";
  MinecraftItemTypes2["PetrifiedOakSlab"] = "minecraft:petrified_oak_slab";
  MinecraftItemTypes2["PhantomMembrane"] = "minecraft:phantom_membrane";
  MinecraftItemTypes2["PhantomSpawnEgg"] = "minecraft:phantom_spawn_egg";
  MinecraftItemTypes2["PigSpawnEgg"] = "minecraft:pig_spawn_egg";
  MinecraftItemTypes2["PiglinBannerPattern"] = "minecraft:piglin_banner_pattern";
  MinecraftItemTypes2["PiglinBruteSpawnEgg"] = "minecraft:piglin_brute_spawn_egg";
  MinecraftItemTypes2["PiglinHead"] = "minecraft:piglin_head";
  MinecraftItemTypes2["PiglinSpawnEgg"] = "minecraft:piglin_spawn_egg";
  MinecraftItemTypes2["PillagerSpawnEgg"] = "minecraft:pillager_spawn_egg";
  MinecraftItemTypes2["PinkBundle"] = "minecraft:pink_bundle";
  MinecraftItemTypes2["PinkCandle"] = "minecraft:pink_candle";
  MinecraftItemTypes2["PinkCarpet"] = "minecraft:pink_carpet";
  MinecraftItemTypes2["PinkConcrete"] = "minecraft:pink_concrete";
  MinecraftItemTypes2["PinkConcretePowder"] = "minecraft:pink_concrete_powder";
  MinecraftItemTypes2["PinkDye"] = "minecraft:pink_dye";
  MinecraftItemTypes2["PinkGlazedTerracotta"] = "minecraft:pink_glazed_terracotta";
  MinecraftItemTypes2["PinkHarness"] = "minecraft:pink_harness";
  MinecraftItemTypes2["PinkPetals"] = "minecraft:pink_petals";
  MinecraftItemTypes2["PinkShulkerBox"] = "minecraft:pink_shulker_box";
  MinecraftItemTypes2["PinkStainedGlass"] = "minecraft:pink_stained_glass";
  MinecraftItemTypes2["PinkStainedGlassPane"] = "minecraft:pink_stained_glass_pane";
  MinecraftItemTypes2["PinkTerracotta"] = "minecraft:pink_terracotta";
  MinecraftItemTypes2["PinkTulip"] = "minecraft:pink_tulip";
  MinecraftItemTypes2["PinkWool"] = "minecraft:pink_wool";
  MinecraftItemTypes2["Piston"] = "minecraft:piston";
  MinecraftItemTypes2["PitcherPlant"] = "minecraft:pitcher_plant";
  MinecraftItemTypes2["PitcherPod"] = "minecraft:pitcher_pod";
  MinecraftItemTypes2["PlayerHead"] = "minecraft:player_head";
  MinecraftItemTypes2["PlentyPotterySherd"] = "minecraft:plenty_pottery_sherd";
  MinecraftItemTypes2["Podzol"] = "minecraft:podzol";
  MinecraftItemTypes2["PointedDripstone"] = "minecraft:pointed_dripstone";
  MinecraftItemTypes2["PoisonousPotato"] = "minecraft:poisonous_potato";
  MinecraftItemTypes2["PolarBearSpawnEgg"] = "minecraft:polar_bear_spawn_egg";
  MinecraftItemTypes2["PolishedAndesite"] = "minecraft:polished_andesite";
  MinecraftItemTypes2["PolishedAndesiteSlab"] = "minecraft:polished_andesite_slab";
  MinecraftItemTypes2["PolishedAndesiteStairs"] = "minecraft:polished_andesite_stairs";
  MinecraftItemTypes2["PolishedBasalt"] = "minecraft:polished_basalt";
  MinecraftItemTypes2["PolishedBlackstone"] = "minecraft:polished_blackstone";
  MinecraftItemTypes2["PolishedBlackstoneBrickSlab"] = "minecraft:polished_blackstone_brick_slab";
  MinecraftItemTypes2["PolishedBlackstoneBrickStairs"] = "minecraft:polished_blackstone_brick_stairs";
  MinecraftItemTypes2["PolishedBlackstoneBrickWall"] = "minecraft:polished_blackstone_brick_wall";
  MinecraftItemTypes2["PolishedBlackstoneBricks"] = "minecraft:polished_blackstone_bricks";
  MinecraftItemTypes2["PolishedBlackstoneButton"] = "minecraft:polished_blackstone_button";
  MinecraftItemTypes2["PolishedBlackstonePressurePlate"] = "minecraft:polished_blackstone_pressure_plate";
  MinecraftItemTypes2["PolishedBlackstoneSlab"] = "minecraft:polished_blackstone_slab";
  MinecraftItemTypes2["PolishedBlackstoneStairs"] = "minecraft:polished_blackstone_stairs";
  MinecraftItemTypes2["PolishedBlackstoneWall"] = "minecraft:polished_blackstone_wall";
  MinecraftItemTypes2["PolishedCinnabar"] = "minecraft:polished_cinnabar";
  MinecraftItemTypes2["PolishedCinnabarSlab"] = "minecraft:polished_cinnabar_slab";
  MinecraftItemTypes2["PolishedCinnabarStairs"] = "minecraft:polished_cinnabar_stairs";
  MinecraftItemTypes2["PolishedCinnabarWall"] = "minecraft:polished_cinnabar_wall";
  MinecraftItemTypes2["PolishedDeepslate"] = "minecraft:polished_deepslate";
  MinecraftItemTypes2["PolishedDeepslateSlab"] = "minecraft:polished_deepslate_slab";
  MinecraftItemTypes2["PolishedDeepslateStairs"] = "minecraft:polished_deepslate_stairs";
  MinecraftItemTypes2["PolishedDeepslateWall"] = "minecraft:polished_deepslate_wall";
  MinecraftItemTypes2["PolishedDiorite"] = "minecraft:polished_diorite";
  MinecraftItemTypes2["PolishedDioriteSlab"] = "minecraft:polished_diorite_slab";
  MinecraftItemTypes2["PolishedDioriteStairs"] = "minecraft:polished_diorite_stairs";
  MinecraftItemTypes2["PolishedGranite"] = "minecraft:polished_granite";
  MinecraftItemTypes2["PolishedGraniteSlab"] = "minecraft:polished_granite_slab";
  MinecraftItemTypes2["PolishedGraniteStairs"] = "minecraft:polished_granite_stairs";
  MinecraftItemTypes2["PolishedSulfur"] = "minecraft:polished_sulfur";
  MinecraftItemTypes2["PolishedSulfurSlab"] = "minecraft:polished_sulfur_slab";
  MinecraftItemTypes2["PolishedSulfurStairs"] = "minecraft:polished_sulfur_stairs";
  MinecraftItemTypes2["PolishedSulfurWall"] = "minecraft:polished_sulfur_wall";
  MinecraftItemTypes2["PolishedTuff"] = "minecraft:polished_tuff";
  MinecraftItemTypes2["PolishedTuffSlab"] = "minecraft:polished_tuff_slab";
  MinecraftItemTypes2["PolishedTuffStairs"] = "minecraft:polished_tuff_stairs";
  MinecraftItemTypes2["PolishedTuffWall"] = "minecraft:polished_tuff_wall";
  MinecraftItemTypes2["PoppedChorusFruit"] = "minecraft:popped_chorus_fruit";
  MinecraftItemTypes2["Poppy"] = "minecraft:poppy";
  MinecraftItemTypes2["Porkchop"] = "minecraft:porkchop";
  MinecraftItemTypes2["Potato"] = "minecraft:potato";
  MinecraftItemTypes2["PotentSulfur"] = "minecraft:potent_sulfur";
  MinecraftItemTypes2["Potion"] = "minecraft:potion";
  MinecraftItemTypes2["PowderSnowBucket"] = "minecraft:powder_snow_bucket";
  MinecraftItemTypes2["Prismarine"] = "minecraft:prismarine";
  MinecraftItemTypes2["PrismarineBrickSlab"] = "minecraft:prismarine_brick_slab";
  MinecraftItemTypes2["PrismarineBricks"] = "minecraft:prismarine_bricks";
  MinecraftItemTypes2["PrismarineBricksStairs"] = "minecraft:prismarine_bricks_stairs";
  MinecraftItemTypes2["PrismarineCrystals"] = "minecraft:prismarine_crystals";
  MinecraftItemTypes2["PrismarineShard"] = "minecraft:prismarine_shard";
  MinecraftItemTypes2["PrismarineSlab"] = "minecraft:prismarine_slab";
  MinecraftItemTypes2["PrismarineStairs"] = "minecraft:prismarine_stairs";
  MinecraftItemTypes2["PrismarineWall"] = "minecraft:prismarine_wall";
  MinecraftItemTypes2["PrizePotterySherd"] = "minecraft:prize_pottery_sherd";
  MinecraftItemTypes2["Pufferfish"] = "minecraft:pufferfish";
  MinecraftItemTypes2["PufferfishBucket"] = "minecraft:pufferfish_bucket";
  MinecraftItemTypes2["PufferfishSpawnEgg"] = "minecraft:pufferfish_spawn_egg";
  MinecraftItemTypes2["Pumpkin"] = "minecraft:pumpkin";
  MinecraftItemTypes2["PumpkinPie"] = "minecraft:pumpkin_pie";
  MinecraftItemTypes2["PumpkinSeeds"] = "minecraft:pumpkin_seeds";
  MinecraftItemTypes2["PurpleBundle"] = "minecraft:purple_bundle";
  MinecraftItemTypes2["PurpleCandle"] = "minecraft:purple_candle";
  MinecraftItemTypes2["PurpleCarpet"] = "minecraft:purple_carpet";
  MinecraftItemTypes2["PurpleConcrete"] = "minecraft:purple_concrete";
  MinecraftItemTypes2["PurpleConcretePowder"] = "minecraft:purple_concrete_powder";
  MinecraftItemTypes2["PurpleDye"] = "minecraft:purple_dye";
  MinecraftItemTypes2["PurpleGlazedTerracotta"] = "minecraft:purple_glazed_terracotta";
  MinecraftItemTypes2["PurpleHarness"] = "minecraft:purple_harness";
  MinecraftItemTypes2["PurpleShulkerBox"] = "minecraft:purple_shulker_box";
  MinecraftItemTypes2["PurpleStainedGlass"] = "minecraft:purple_stained_glass";
  MinecraftItemTypes2["PurpleStainedGlassPane"] = "minecraft:purple_stained_glass_pane";
  MinecraftItemTypes2["PurpleTerracotta"] = "minecraft:purple_terracotta";
  MinecraftItemTypes2["PurpleWool"] = "minecraft:purple_wool";
  MinecraftItemTypes2["PurpurBlock"] = "minecraft:purpur_block";
  MinecraftItemTypes2["PurpurPillar"] = "minecraft:purpur_pillar";
  MinecraftItemTypes2["PurpurSlab"] = "minecraft:purpur_slab";
  MinecraftItemTypes2["PurpurStairs"] = "minecraft:purpur_stairs";
  MinecraftItemTypes2["Quartz"] = "minecraft:quartz";
  MinecraftItemTypes2["QuartzBlock"] = "minecraft:quartz_block";
  MinecraftItemTypes2["QuartzBricks"] = "minecraft:quartz_bricks";
  MinecraftItemTypes2["QuartzOre"] = "minecraft:quartz_ore";
  MinecraftItemTypes2["QuartzPillar"] = "minecraft:quartz_pillar";
  MinecraftItemTypes2["QuartzSlab"] = "minecraft:quartz_slab";
  MinecraftItemTypes2["QuartzStairs"] = "minecraft:quartz_stairs";
  MinecraftItemTypes2["Rabbit"] = "minecraft:rabbit";
  MinecraftItemTypes2["RabbitFoot"] = "minecraft:rabbit_foot";
  MinecraftItemTypes2["RabbitHide"] = "minecraft:rabbit_hide";
  MinecraftItemTypes2["RabbitSpawnEgg"] = "minecraft:rabbit_spawn_egg";
  MinecraftItemTypes2["RabbitStew"] = "minecraft:rabbit_stew";
  MinecraftItemTypes2["Rail"] = "minecraft:rail";
  MinecraftItemTypes2["RaiserArmorTrimSmithingTemplate"] = "minecraft:raiser_armor_trim_smithing_template";
  MinecraftItemTypes2["RavagerSpawnEgg"] = "minecraft:ravager_spawn_egg";
  MinecraftItemTypes2["RawCopper"] = "minecraft:raw_copper";
  MinecraftItemTypes2["RawCopperBlock"] = "minecraft:raw_copper_block";
  MinecraftItemTypes2["RawGold"] = "minecraft:raw_gold";
  MinecraftItemTypes2["RawGoldBlock"] = "minecraft:raw_gold_block";
  MinecraftItemTypes2["RawIron"] = "minecraft:raw_iron";
  MinecraftItemTypes2["RawIronBlock"] = "minecraft:raw_iron_block";
  MinecraftItemTypes2["RecoveryCompass"] = "minecraft:recovery_compass";
  MinecraftItemTypes2["RedBundle"] = "minecraft:red_bundle";
  MinecraftItemTypes2["RedCandle"] = "minecraft:red_candle";
  MinecraftItemTypes2["RedCarpet"] = "minecraft:red_carpet";
  MinecraftItemTypes2["RedConcrete"] = "minecraft:red_concrete";
  MinecraftItemTypes2["RedConcretePowder"] = "minecraft:red_concrete_powder";
  MinecraftItemTypes2["RedDye"] = "minecraft:red_dye";
  MinecraftItemTypes2["RedGlazedTerracotta"] = "minecraft:red_glazed_terracotta";
  MinecraftItemTypes2["RedHarness"] = "minecraft:red_harness";
  MinecraftItemTypes2["RedMushroom"] = "minecraft:red_mushroom";
  MinecraftItemTypes2["RedMushroomBlock"] = "minecraft:red_mushroom_block";
  MinecraftItemTypes2["RedNetherBrick"] = "minecraft:red_nether_brick";
  MinecraftItemTypes2["RedNetherBrickSlab"] = "minecraft:red_nether_brick_slab";
  MinecraftItemTypes2["RedNetherBrickStairs"] = "minecraft:red_nether_brick_stairs";
  MinecraftItemTypes2["RedNetherBrickWall"] = "minecraft:red_nether_brick_wall";
  MinecraftItemTypes2["RedSand"] = "minecraft:red_sand";
  MinecraftItemTypes2["RedSandstone"] = "minecraft:red_sandstone";
  MinecraftItemTypes2["RedSandstoneSlab"] = "minecraft:red_sandstone_slab";
  MinecraftItemTypes2["RedSandstoneStairs"] = "minecraft:red_sandstone_stairs";
  MinecraftItemTypes2["RedSandstoneWall"] = "minecraft:red_sandstone_wall";
  MinecraftItemTypes2["RedShulkerBox"] = "minecraft:red_shulker_box";
  MinecraftItemTypes2["RedStainedGlass"] = "minecraft:red_stained_glass";
  MinecraftItemTypes2["RedStainedGlassPane"] = "minecraft:red_stained_glass_pane";
  MinecraftItemTypes2["RedTerracotta"] = "minecraft:red_terracotta";
  MinecraftItemTypes2["RedTulip"] = "minecraft:red_tulip";
  MinecraftItemTypes2["RedWool"] = "minecraft:red_wool";
  MinecraftItemTypes2["Redstone"] = "minecraft:redstone";
  MinecraftItemTypes2["RedstoneBlock"] = "minecraft:redstone_block";
  MinecraftItemTypes2["RedstoneLamp"] = "minecraft:redstone_lamp";
  MinecraftItemTypes2["RedstoneOre"] = "minecraft:redstone_ore";
  MinecraftItemTypes2["RedstoneTorch"] = "minecraft:redstone_torch";
  MinecraftItemTypes2["ReinforcedDeepslate"] = "minecraft:reinforced_deepslate";
  MinecraftItemTypes2["Repeater"] = "minecraft:repeater";
  MinecraftItemTypes2["RepeatingCommandBlock"] = "minecraft:repeating_command_block";
  MinecraftItemTypes2["ResinBlock"] = "minecraft:resin_block";
  MinecraftItemTypes2["ResinBrick"] = "minecraft:resin_brick";
  MinecraftItemTypes2["ResinBrickSlab"] = "minecraft:resin_brick_slab";
  MinecraftItemTypes2["ResinBrickStairs"] = "minecraft:resin_brick_stairs";
  MinecraftItemTypes2["ResinBrickWall"] = "minecraft:resin_brick_wall";
  MinecraftItemTypes2["ResinBricks"] = "minecraft:resin_bricks";
  MinecraftItemTypes2["ResinClump"] = "minecraft:resin_clump";
  MinecraftItemTypes2["RespawnAnchor"] = "minecraft:respawn_anchor";
  MinecraftItemTypes2["RibArmorTrimSmithingTemplate"] = "minecraft:rib_armor_trim_smithing_template";
  MinecraftItemTypes2["RoseBush"] = "minecraft:rose_bush";
  MinecraftItemTypes2["RottenFlesh"] = "minecraft:rotten_flesh";
  MinecraftItemTypes2["Saddle"] = "minecraft:saddle";
  MinecraftItemTypes2["Salmon"] = "minecraft:salmon";
  MinecraftItemTypes2["SalmonBucket"] = "minecraft:salmon_bucket";
  MinecraftItemTypes2["SalmonSpawnEgg"] = "minecraft:salmon_spawn_egg";
  MinecraftItemTypes2["Sand"] = "minecraft:sand";
  MinecraftItemTypes2["Sandstone"] = "minecraft:sandstone";
  MinecraftItemTypes2["SandstoneSlab"] = "minecraft:sandstone_slab";
  MinecraftItemTypes2["SandstoneStairs"] = "minecraft:sandstone_stairs";
  MinecraftItemTypes2["SandstoneWall"] = "minecraft:sandstone_wall";
  MinecraftItemTypes2["Scaffolding"] = "minecraft:scaffolding";
  MinecraftItemTypes2["ScrapePotterySherd"] = "minecraft:scrape_pottery_sherd";
  MinecraftItemTypes2["Sculk"] = "minecraft:sculk";
  MinecraftItemTypes2["SculkCatalyst"] = "minecraft:sculk_catalyst";
  MinecraftItemTypes2["SculkSensor"] = "minecraft:sculk_sensor";
  MinecraftItemTypes2["SculkShrieker"] = "minecraft:sculk_shrieker";
  MinecraftItemTypes2["SculkVein"] = "minecraft:sculk_vein";
  MinecraftItemTypes2["SeaLantern"] = "minecraft:sea_lantern";
  MinecraftItemTypes2["SeaPickle"] = "minecraft:sea_pickle";
  MinecraftItemTypes2["Seagrass"] = "minecraft:seagrass";
  MinecraftItemTypes2["SentryArmorTrimSmithingTemplate"] = "minecraft:sentry_armor_trim_smithing_template";
  MinecraftItemTypes2["ShaperArmorTrimSmithingTemplate"] = "minecraft:shaper_armor_trim_smithing_template";
  MinecraftItemTypes2["SheafPotterySherd"] = "minecraft:sheaf_pottery_sherd";
  MinecraftItemTypes2["Shears"] = "minecraft:shears";
  MinecraftItemTypes2["SheepSpawnEgg"] = "minecraft:sheep_spawn_egg";
  MinecraftItemTypes2["ShelterPotterySherd"] = "minecraft:shelter_pottery_sherd";
  MinecraftItemTypes2["Shield"] = "minecraft:shield";
  MinecraftItemTypes2["ShortDryGrass"] = "minecraft:short_dry_grass";
  MinecraftItemTypes2["ShortGrass"] = "minecraft:short_grass";
  MinecraftItemTypes2["Shroomlight"] = "minecraft:shroomlight";
  MinecraftItemTypes2["ShulkerShell"] = "minecraft:shulker_shell";
  MinecraftItemTypes2["ShulkerSpawnEgg"] = "minecraft:shulker_spawn_egg";
  MinecraftItemTypes2["SilenceArmorTrimSmithingTemplate"] = "minecraft:silence_armor_trim_smithing_template";
  MinecraftItemTypes2["SilverGlazedTerracotta"] = "minecraft:silver_glazed_terracotta";
  MinecraftItemTypes2["SilverfishSpawnEgg"] = "minecraft:silverfish_spawn_egg";
  MinecraftItemTypes2["SkeletonHorseSpawnEgg"] = "minecraft:skeleton_horse_spawn_egg";
  MinecraftItemTypes2["SkeletonSkull"] = "minecraft:skeleton_skull";
  MinecraftItemTypes2["SkeletonSpawnEgg"] = "minecraft:skeleton_spawn_egg";
  MinecraftItemTypes2["SkullBannerPattern"] = "minecraft:skull_banner_pattern";
  MinecraftItemTypes2["SkullPotterySherd"] = "minecraft:skull_pottery_sherd";
  MinecraftItemTypes2["Slime"] = "minecraft:slime";
  MinecraftItemTypes2["SlimeBall"] = "minecraft:slime_ball";
  MinecraftItemTypes2["SlimeSpawnEgg"] = "minecraft:slime_spawn_egg";
  MinecraftItemTypes2["SmallAmethystBud"] = "minecraft:small_amethyst_bud";
  MinecraftItemTypes2["SmallDripleafBlock"] = "minecraft:small_dripleaf_block";
  MinecraftItemTypes2["SmithingTable"] = "minecraft:smithing_table";
  MinecraftItemTypes2["Smoker"] = "minecraft:smoker";
  MinecraftItemTypes2["SmoothBasalt"] = "minecraft:smooth_basalt";
  MinecraftItemTypes2["SmoothQuartz"] = "minecraft:smooth_quartz";
  MinecraftItemTypes2["SmoothQuartzSlab"] = "minecraft:smooth_quartz_slab";
  MinecraftItemTypes2["SmoothQuartzStairs"] = "minecraft:smooth_quartz_stairs";
  MinecraftItemTypes2["SmoothRedSandstone"] = "minecraft:smooth_red_sandstone";
  MinecraftItemTypes2["SmoothRedSandstoneSlab"] = "minecraft:smooth_red_sandstone_slab";
  MinecraftItemTypes2["SmoothRedSandstoneStairs"] = "minecraft:smooth_red_sandstone_stairs";
  MinecraftItemTypes2["SmoothSandstone"] = "minecraft:smooth_sandstone";
  MinecraftItemTypes2["SmoothSandstoneSlab"] = "minecraft:smooth_sandstone_slab";
  MinecraftItemTypes2["SmoothSandstoneStairs"] = "minecraft:smooth_sandstone_stairs";
  MinecraftItemTypes2["SmoothStone"] = "minecraft:smooth_stone";
  MinecraftItemTypes2["SmoothStoneSlab"] = "minecraft:smooth_stone_slab";
  MinecraftItemTypes2["SnifferEgg"] = "minecraft:sniffer_egg";
  MinecraftItemTypes2["SnifferSpawnEgg"] = "minecraft:sniffer_spawn_egg";
  MinecraftItemTypes2["SnortPotterySherd"] = "minecraft:snort_pottery_sherd";
  MinecraftItemTypes2["SnoutArmorTrimSmithingTemplate"] = "minecraft:snout_armor_trim_smithing_template";
  MinecraftItemTypes2["Snow"] = "minecraft:snow";
  MinecraftItemTypes2["SnowGolemSpawnEgg"] = "minecraft:snow_golem_spawn_egg";
  MinecraftItemTypes2["SnowLayer"] = "minecraft:snow_layer";
  MinecraftItemTypes2["Snowball"] = "minecraft:snowball";
  MinecraftItemTypes2["SoulCampfire"] = "minecraft:soul_campfire";
  MinecraftItemTypes2["SoulLantern"] = "minecraft:soul_lantern";
  MinecraftItemTypes2["SoulSand"] = "minecraft:soul_sand";
  MinecraftItemTypes2["SoulSoil"] = "minecraft:soul_soil";
  MinecraftItemTypes2["SoulTorch"] = "minecraft:soul_torch";
  MinecraftItemTypes2["SpiderEye"] = "minecraft:spider_eye";
  MinecraftItemTypes2["SpiderSpawnEgg"] = "minecraft:spider_spawn_egg";
  MinecraftItemTypes2["SpireArmorTrimSmithingTemplate"] = "minecraft:spire_armor_trim_smithing_template";
  MinecraftItemTypes2["SplashPotion"] = "minecraft:splash_potion";
  MinecraftItemTypes2["Sponge"] = "minecraft:sponge";
  MinecraftItemTypes2["SporeBlossom"] = "minecraft:spore_blossom";
  MinecraftItemTypes2["SpruceBoat"] = "minecraft:spruce_boat";
  MinecraftItemTypes2["SpruceButton"] = "minecraft:spruce_button";
  MinecraftItemTypes2["SpruceChestBoat"] = "minecraft:spruce_chest_boat";
  MinecraftItemTypes2["SpruceDoor"] = "minecraft:spruce_door";
  MinecraftItemTypes2["SpruceFence"] = "minecraft:spruce_fence";
  MinecraftItemTypes2["SpruceFenceGate"] = "minecraft:spruce_fence_gate";
  MinecraftItemTypes2["SpruceHangingSign"] = "minecraft:spruce_hanging_sign";
  MinecraftItemTypes2["SpruceLeaves"] = "minecraft:spruce_leaves";
  MinecraftItemTypes2["SpruceLog"] = "minecraft:spruce_log";
  MinecraftItemTypes2["SprucePlanks"] = "minecraft:spruce_planks";
  MinecraftItemTypes2["SprucePressurePlate"] = "minecraft:spruce_pressure_plate";
  MinecraftItemTypes2["SpruceSapling"] = "minecraft:spruce_sapling";
  MinecraftItemTypes2["SpruceShelf"] = "minecraft:spruce_shelf";
  MinecraftItemTypes2["SpruceSign"] = "minecraft:spruce_sign";
  MinecraftItemTypes2["SpruceSlab"] = "minecraft:spruce_slab";
  MinecraftItemTypes2["SpruceStairs"] = "minecraft:spruce_stairs";
  MinecraftItemTypes2["SpruceTrapdoor"] = "minecraft:spruce_trapdoor";
  MinecraftItemTypes2["SpruceWood"] = "minecraft:spruce_wood";
  MinecraftItemTypes2["Spyglass"] = "minecraft:spyglass";
  MinecraftItemTypes2["SquidSpawnEgg"] = "minecraft:squid_spawn_egg";
  MinecraftItemTypes2["Stick"] = "minecraft:stick";
  MinecraftItemTypes2["StickyPiston"] = "minecraft:sticky_piston";
  MinecraftItemTypes2["Stone"] = "minecraft:stone";
  MinecraftItemTypes2["StoneAxe"] = "minecraft:stone_axe";
  MinecraftItemTypes2["StoneBrickSlab"] = "minecraft:stone_brick_slab";
  MinecraftItemTypes2["StoneBrickStairs"] = "minecraft:stone_brick_stairs";
  MinecraftItemTypes2["StoneBrickWall"] = "minecraft:stone_brick_wall";
  MinecraftItemTypes2["StoneBricks"] = "minecraft:stone_bricks";
  MinecraftItemTypes2["StoneButton"] = "minecraft:stone_button";
  MinecraftItemTypes2["StoneHoe"] = "minecraft:stone_hoe";
  MinecraftItemTypes2["StonePickaxe"] = "minecraft:stone_pickaxe";
  MinecraftItemTypes2["StonePressurePlate"] = "minecraft:stone_pressure_plate";
  MinecraftItemTypes2["StoneShovel"] = "minecraft:stone_shovel";
  MinecraftItemTypes2["StoneSpear"] = "minecraft:stone_spear";
  MinecraftItemTypes2["StoneStairs"] = "minecraft:stone_stairs";
  MinecraftItemTypes2["StoneSword"] = "minecraft:stone_sword";
  MinecraftItemTypes2["StonecutterBlock"] = "minecraft:stonecutter_block";
  MinecraftItemTypes2["StraySpawnEgg"] = "minecraft:stray_spawn_egg";
  MinecraftItemTypes2["StriderSpawnEgg"] = "minecraft:strider_spawn_egg";
  MinecraftItemTypes2["String"] = "minecraft:string";
  MinecraftItemTypes2["StrippedAcaciaLog"] = "minecraft:stripped_acacia_log";
  MinecraftItemTypes2["StrippedAcaciaWood"] = "minecraft:stripped_acacia_wood";
  MinecraftItemTypes2["StrippedBambooBlock"] = "minecraft:stripped_bamboo_block";
  MinecraftItemTypes2["StrippedBirchLog"] = "minecraft:stripped_birch_log";
  MinecraftItemTypes2["StrippedBirchWood"] = "minecraft:stripped_birch_wood";
  MinecraftItemTypes2["StrippedCherryLog"] = "minecraft:stripped_cherry_log";
  MinecraftItemTypes2["StrippedCherryWood"] = "minecraft:stripped_cherry_wood";
  MinecraftItemTypes2["StrippedCrimsonHyphae"] = "minecraft:stripped_crimson_hyphae";
  MinecraftItemTypes2["StrippedCrimsonStem"] = "minecraft:stripped_crimson_stem";
  MinecraftItemTypes2["StrippedDarkOakLog"] = "minecraft:stripped_dark_oak_log";
  MinecraftItemTypes2["StrippedDarkOakWood"] = "minecraft:stripped_dark_oak_wood";
  MinecraftItemTypes2["StrippedJungleLog"] = "minecraft:stripped_jungle_log";
  MinecraftItemTypes2["StrippedJungleWood"] = "minecraft:stripped_jungle_wood";
  MinecraftItemTypes2["StrippedMangroveLog"] = "minecraft:stripped_mangrove_log";
  MinecraftItemTypes2["StrippedMangroveWood"] = "minecraft:stripped_mangrove_wood";
  MinecraftItemTypes2["StrippedOakLog"] = "minecraft:stripped_oak_log";
  MinecraftItemTypes2["StrippedOakWood"] = "minecraft:stripped_oak_wood";
  MinecraftItemTypes2["StrippedPaleOakLog"] = "minecraft:stripped_pale_oak_log";
  MinecraftItemTypes2["StrippedPaleOakWood"] = "minecraft:stripped_pale_oak_wood";
  MinecraftItemTypes2["StrippedSpruceLog"] = "minecraft:stripped_spruce_log";
  MinecraftItemTypes2["StrippedSpruceWood"] = "minecraft:stripped_spruce_wood";
  MinecraftItemTypes2["StrippedWarpedHyphae"] = "minecraft:stripped_warped_hyphae";
  MinecraftItemTypes2["StrippedWarpedStem"] = "minecraft:stripped_warped_stem";
  MinecraftItemTypes2["StructureBlock"] = "minecraft:structure_block";
  MinecraftItemTypes2["StructureVoid"] = "minecraft:structure_void";
  MinecraftItemTypes2["Sugar"] = "minecraft:sugar";
  MinecraftItemTypes2["SugarCane"] = "minecraft:sugar_cane";
  MinecraftItemTypes2["Sulfur"] = "minecraft:sulfur";
  MinecraftItemTypes2["SulfurBrickSlab"] = "minecraft:sulfur_brick_slab";
  MinecraftItemTypes2["SulfurBrickStairs"] = "minecraft:sulfur_brick_stairs";
  MinecraftItemTypes2["SulfurBrickWall"] = "minecraft:sulfur_brick_wall";
  MinecraftItemTypes2["SulfurBricks"] = "minecraft:sulfur_bricks";
  MinecraftItemTypes2["SulfurCubeBucket"] = "minecraft:sulfur_cube_bucket";
  MinecraftItemTypes2["SulfurCubeSpawnEgg"] = "minecraft:sulfur_cube_spawn_egg";
  MinecraftItemTypes2["SulfurSlab"] = "minecraft:sulfur_slab";
  MinecraftItemTypes2["SulfurStairs"] = "minecraft:sulfur_stairs";
  MinecraftItemTypes2["SulfurWall"] = "minecraft:sulfur_wall";
  MinecraftItemTypes2["Sunflower"] = "minecraft:sunflower";
  MinecraftItemTypes2["SuspiciousGravel"] = "minecraft:suspicious_gravel";
  MinecraftItemTypes2["SuspiciousSand"] = "minecraft:suspicious_sand";
  MinecraftItemTypes2["SuspiciousStew"] = "minecraft:suspicious_stew";
  MinecraftItemTypes2["SweetBerries"] = "minecraft:sweet_berries";
  MinecraftItemTypes2["TadpoleBucket"] = "minecraft:tadpole_bucket";
  MinecraftItemTypes2["TadpoleSpawnEgg"] = "minecraft:tadpole_spawn_egg";
  MinecraftItemTypes2["TallDryGrass"] = "minecraft:tall_dry_grass";
  MinecraftItemTypes2["TallGrass"] = "minecraft:tall_grass";
  MinecraftItemTypes2["Target"] = "minecraft:target";
  MinecraftItemTypes2["TideArmorTrimSmithingTemplate"] = "minecraft:tide_armor_trim_smithing_template";
  MinecraftItemTypes2["TintedGlass"] = "minecraft:tinted_glass";
  MinecraftItemTypes2["Tnt"] = "minecraft:tnt";
  MinecraftItemTypes2["TntMinecart"] = "minecraft:tnt_minecart";
  MinecraftItemTypes2["Torch"] = "minecraft:torch";
  MinecraftItemTypes2["Torchflower"] = "minecraft:torchflower";
  MinecraftItemTypes2["TorchflowerSeeds"] = "minecraft:torchflower_seeds";
  MinecraftItemTypes2["TotemOfUndying"] = "minecraft:totem_of_undying";
  MinecraftItemTypes2["TraderLlamaSpawnEgg"] = "minecraft:trader_llama_spawn_egg";
  MinecraftItemTypes2["Trapdoor"] = "minecraft:trapdoor";
  MinecraftItemTypes2["TrappedChest"] = "minecraft:trapped_chest";
  MinecraftItemTypes2["TrialKey"] = "minecraft:trial_key";
  MinecraftItemTypes2["TrialSpawner"] = "minecraft:trial_spawner";
  MinecraftItemTypes2["Trident"] = "minecraft:trident";
  MinecraftItemTypes2["TripwireHook"] = "minecraft:tripwire_hook";
  MinecraftItemTypes2["TropicalFish"] = "minecraft:tropical_fish";
  MinecraftItemTypes2["TropicalFishBucket"] = "minecraft:tropical_fish_bucket";
  MinecraftItemTypes2["TropicalFishSpawnEgg"] = "minecraft:tropical_fish_spawn_egg";
  MinecraftItemTypes2["TubeCoral"] = "minecraft:tube_coral";
  MinecraftItemTypes2["TubeCoralBlock"] = "minecraft:tube_coral_block";
  MinecraftItemTypes2["TubeCoralFan"] = "minecraft:tube_coral_fan";
  MinecraftItemTypes2["Tuff"] = "minecraft:tuff";
  MinecraftItemTypes2["TuffBrickSlab"] = "minecraft:tuff_brick_slab";
  MinecraftItemTypes2["TuffBrickStairs"] = "minecraft:tuff_brick_stairs";
  MinecraftItemTypes2["TuffBrickWall"] = "minecraft:tuff_brick_wall";
  MinecraftItemTypes2["TuffBricks"] = "minecraft:tuff_bricks";
  MinecraftItemTypes2["TuffSlab"] = "minecraft:tuff_slab";
  MinecraftItemTypes2["TuffStairs"] = "minecraft:tuff_stairs";
  MinecraftItemTypes2["TuffWall"] = "minecraft:tuff_wall";
  MinecraftItemTypes2["TurtleEgg"] = "minecraft:turtle_egg";
  MinecraftItemTypes2["TurtleHelmet"] = "minecraft:turtle_helmet";
  MinecraftItemTypes2["TurtleScute"] = "minecraft:turtle_scute";
  MinecraftItemTypes2["TurtleSpawnEgg"] = "minecraft:turtle_spawn_egg";
  MinecraftItemTypes2["TwistingVines"] = "minecraft:twisting_vines";
  MinecraftItemTypes2["UndyedShulkerBox"] = "minecraft:undyed_shulker_box";
  MinecraftItemTypes2["Vault"] = "minecraft:vault";
  MinecraftItemTypes2["VerdantFroglight"] = "minecraft:verdant_froglight";
  MinecraftItemTypes2["VexArmorTrimSmithingTemplate"] = "minecraft:vex_armor_trim_smithing_template";
  MinecraftItemTypes2["VexSpawnEgg"] = "minecraft:vex_spawn_egg";
  MinecraftItemTypes2["VillagerSpawnEgg"] = "minecraft:villager_spawn_egg";
  MinecraftItemTypes2["VindicatorSpawnEgg"] = "minecraft:vindicator_spawn_egg";
  MinecraftItemTypes2["Vine"] = "minecraft:vine";
  MinecraftItemTypes2["WanderingTraderSpawnEgg"] = "minecraft:wandering_trader_spawn_egg";
  MinecraftItemTypes2["WardArmorTrimSmithingTemplate"] = "minecraft:ward_armor_trim_smithing_template";
  MinecraftItemTypes2["WardenSpawnEgg"] = "minecraft:warden_spawn_egg";
  MinecraftItemTypes2["WarpedButton"] = "minecraft:warped_button";
  MinecraftItemTypes2["WarpedDoor"] = "minecraft:warped_door";
  MinecraftItemTypes2["WarpedFence"] = "minecraft:warped_fence";
  MinecraftItemTypes2["WarpedFenceGate"] = "minecraft:warped_fence_gate";
  MinecraftItemTypes2["WarpedFungus"] = "minecraft:warped_fungus";
  MinecraftItemTypes2["WarpedFungusOnAStick"] = "minecraft:warped_fungus_on_a_stick";
  MinecraftItemTypes2["WarpedHangingSign"] = "minecraft:warped_hanging_sign";
  MinecraftItemTypes2["WarpedHyphae"] = "minecraft:warped_hyphae";
  MinecraftItemTypes2["WarpedNylium"] = "minecraft:warped_nylium";
  MinecraftItemTypes2["WarpedPlanks"] = "minecraft:warped_planks";
  MinecraftItemTypes2["WarpedPressurePlate"] = "minecraft:warped_pressure_plate";
  MinecraftItemTypes2["WarpedRoots"] = "minecraft:warped_roots";
  MinecraftItemTypes2["WarpedShelf"] = "minecraft:warped_shelf";
  MinecraftItemTypes2["WarpedSign"] = "minecraft:warped_sign";
  MinecraftItemTypes2["WarpedSlab"] = "minecraft:warped_slab";
  MinecraftItemTypes2["WarpedStairs"] = "minecraft:warped_stairs";
  MinecraftItemTypes2["WarpedStem"] = "minecraft:warped_stem";
  MinecraftItemTypes2["WarpedTrapdoor"] = "minecraft:warped_trapdoor";
  MinecraftItemTypes2["WarpedWartBlock"] = "minecraft:warped_wart_block";
  MinecraftItemTypes2["WaterBucket"] = "minecraft:water_bucket";
  MinecraftItemTypes2["Waterlily"] = "minecraft:waterlily";
  MinecraftItemTypes2["WaxedChiseledCopper"] = "minecraft:waxed_chiseled_copper";
  MinecraftItemTypes2["WaxedCopper"] = "minecraft:waxed_copper";
  MinecraftItemTypes2["WaxedCopperBars"] = "minecraft:waxed_copper_bars";
  MinecraftItemTypes2["WaxedCopperBulb"] = "minecraft:waxed_copper_bulb";
  MinecraftItemTypes2["WaxedCopperChain"] = "minecraft:waxed_copper_chain";
  MinecraftItemTypes2["WaxedCopperChest"] = "minecraft:waxed_copper_chest";
  MinecraftItemTypes2["WaxedCopperDoor"] = "minecraft:waxed_copper_door";
  MinecraftItemTypes2["WaxedCopperGolemStatue"] = "minecraft:waxed_copper_golem_statue";
  MinecraftItemTypes2["WaxedCopperGrate"] = "minecraft:waxed_copper_grate";
  MinecraftItemTypes2["WaxedCopperLantern"] = "minecraft:waxed_copper_lantern";
  MinecraftItemTypes2["WaxedCopperTrapdoor"] = "minecraft:waxed_copper_trapdoor";
  MinecraftItemTypes2["WaxedCutCopper"] = "minecraft:waxed_cut_copper";
  MinecraftItemTypes2["WaxedCutCopperSlab"] = "minecraft:waxed_cut_copper_slab";
  MinecraftItemTypes2["WaxedCutCopperStairs"] = "minecraft:waxed_cut_copper_stairs";
  MinecraftItemTypes2["WaxedExposedChiseledCopper"] = "minecraft:waxed_exposed_chiseled_copper";
  MinecraftItemTypes2["WaxedExposedCopper"] = "minecraft:waxed_exposed_copper";
  MinecraftItemTypes2["WaxedExposedCopperBars"] = "minecraft:waxed_exposed_copper_bars";
  MinecraftItemTypes2["WaxedExposedCopperBulb"] = "minecraft:waxed_exposed_copper_bulb";
  MinecraftItemTypes2["WaxedExposedCopperChain"] = "minecraft:waxed_exposed_copper_chain";
  MinecraftItemTypes2["WaxedExposedCopperChest"] = "minecraft:waxed_exposed_copper_chest";
  MinecraftItemTypes2["WaxedExposedCopperDoor"] = "minecraft:waxed_exposed_copper_door";
  MinecraftItemTypes2["WaxedExposedCopperGolemStatue"] = "minecraft:waxed_exposed_copper_golem_statue";
  MinecraftItemTypes2["WaxedExposedCopperGrate"] = "minecraft:waxed_exposed_copper_grate";
  MinecraftItemTypes2["WaxedExposedCopperLantern"] = "minecraft:waxed_exposed_copper_lantern";
  MinecraftItemTypes2["WaxedExposedCopperTrapdoor"] = "minecraft:waxed_exposed_copper_trapdoor";
  MinecraftItemTypes2["WaxedExposedCutCopper"] = "minecraft:waxed_exposed_cut_copper";
  MinecraftItemTypes2["WaxedExposedCutCopperSlab"] = "minecraft:waxed_exposed_cut_copper_slab";
  MinecraftItemTypes2["WaxedExposedCutCopperStairs"] = "minecraft:waxed_exposed_cut_copper_stairs";
  MinecraftItemTypes2["WaxedExposedLightningRod"] = "minecraft:waxed_exposed_lightning_rod";
  MinecraftItemTypes2["WaxedLightningRod"] = "minecraft:waxed_lightning_rod";
  MinecraftItemTypes2["WaxedOxidizedChiseledCopper"] = "minecraft:waxed_oxidized_chiseled_copper";
  MinecraftItemTypes2["WaxedOxidizedCopper"] = "minecraft:waxed_oxidized_copper";
  MinecraftItemTypes2["WaxedOxidizedCopperBars"] = "minecraft:waxed_oxidized_copper_bars";
  MinecraftItemTypes2["WaxedOxidizedCopperBulb"] = "minecraft:waxed_oxidized_copper_bulb";
  MinecraftItemTypes2["WaxedOxidizedCopperChain"] = "minecraft:waxed_oxidized_copper_chain";
  MinecraftItemTypes2["WaxedOxidizedCopperChest"] = "minecraft:waxed_oxidized_copper_chest";
  MinecraftItemTypes2["WaxedOxidizedCopperDoor"] = "minecraft:waxed_oxidized_copper_door";
  MinecraftItemTypes2["WaxedOxidizedCopperGolemStatue"] = "minecraft:waxed_oxidized_copper_golem_statue";
  MinecraftItemTypes2["WaxedOxidizedCopperGrate"] = "minecraft:waxed_oxidized_copper_grate";
  MinecraftItemTypes2["WaxedOxidizedCopperLantern"] = "minecraft:waxed_oxidized_copper_lantern";
  MinecraftItemTypes2["WaxedOxidizedCopperTrapdoor"] = "minecraft:waxed_oxidized_copper_trapdoor";
  MinecraftItemTypes2["WaxedOxidizedCutCopper"] = "minecraft:waxed_oxidized_cut_copper";
  MinecraftItemTypes2["WaxedOxidizedCutCopperSlab"] = "minecraft:waxed_oxidized_cut_copper_slab";
  MinecraftItemTypes2["WaxedOxidizedCutCopperStairs"] = "minecraft:waxed_oxidized_cut_copper_stairs";
  MinecraftItemTypes2["WaxedOxidizedLightningRod"] = "minecraft:waxed_oxidized_lightning_rod";
  MinecraftItemTypes2["WaxedWeatheredChiseledCopper"] = "minecraft:waxed_weathered_chiseled_copper";
  MinecraftItemTypes2["WaxedWeatheredCopper"] = "minecraft:waxed_weathered_copper";
  MinecraftItemTypes2["WaxedWeatheredCopperBars"] = "minecraft:waxed_weathered_copper_bars";
  MinecraftItemTypes2["WaxedWeatheredCopperBulb"] = "minecraft:waxed_weathered_copper_bulb";
  MinecraftItemTypes2["WaxedWeatheredCopperChain"] = "minecraft:waxed_weathered_copper_chain";
  MinecraftItemTypes2["WaxedWeatheredCopperChest"] = "minecraft:waxed_weathered_copper_chest";
  MinecraftItemTypes2["WaxedWeatheredCopperDoor"] = "minecraft:waxed_weathered_copper_door";
  MinecraftItemTypes2["WaxedWeatheredCopperGolemStatue"] = "minecraft:waxed_weathered_copper_golem_statue";
  MinecraftItemTypes2["WaxedWeatheredCopperGrate"] = "minecraft:waxed_weathered_copper_grate";
  MinecraftItemTypes2["WaxedWeatheredCopperLantern"] = "minecraft:waxed_weathered_copper_lantern";
  MinecraftItemTypes2["WaxedWeatheredCopperTrapdoor"] = "minecraft:waxed_weathered_copper_trapdoor";
  MinecraftItemTypes2["WaxedWeatheredCutCopper"] = "minecraft:waxed_weathered_cut_copper";
  MinecraftItemTypes2["WaxedWeatheredCutCopperSlab"] = "minecraft:waxed_weathered_cut_copper_slab";
  MinecraftItemTypes2["WaxedWeatheredCutCopperStairs"] = "minecraft:waxed_weathered_cut_copper_stairs";
  MinecraftItemTypes2["WaxedWeatheredLightningRod"] = "minecraft:waxed_weathered_lightning_rod";
  MinecraftItemTypes2["WayfinderArmorTrimSmithingTemplate"] = "minecraft:wayfinder_armor_trim_smithing_template";
  MinecraftItemTypes2["WeatheredChiseledCopper"] = "minecraft:weathered_chiseled_copper";
  MinecraftItemTypes2["WeatheredCopper"] = "minecraft:weathered_copper";
  MinecraftItemTypes2["WeatheredCopperBars"] = "minecraft:weathered_copper_bars";
  MinecraftItemTypes2["WeatheredCopperBulb"] = "minecraft:weathered_copper_bulb";
  MinecraftItemTypes2["WeatheredCopperChain"] = "minecraft:weathered_copper_chain";
  MinecraftItemTypes2["WeatheredCopperChest"] = "minecraft:weathered_copper_chest";
  MinecraftItemTypes2["WeatheredCopperDoor"] = "minecraft:weathered_copper_door";
  MinecraftItemTypes2["WeatheredCopperGolemStatue"] = "minecraft:weathered_copper_golem_statue";
  MinecraftItemTypes2["WeatheredCopperGrate"] = "minecraft:weathered_copper_grate";
  MinecraftItemTypes2["WeatheredCopperLantern"] = "minecraft:weathered_copper_lantern";
  MinecraftItemTypes2["WeatheredCopperTrapdoor"] = "minecraft:weathered_copper_trapdoor";
  MinecraftItemTypes2["WeatheredCutCopper"] = "minecraft:weathered_cut_copper";
  MinecraftItemTypes2["WeatheredCutCopperSlab"] = "minecraft:weathered_cut_copper_slab";
  MinecraftItemTypes2["WeatheredCutCopperStairs"] = "minecraft:weathered_cut_copper_stairs";
  MinecraftItemTypes2["WeatheredLightningRod"] = "minecraft:weathered_lightning_rod";
  MinecraftItemTypes2["Web"] = "minecraft:web";
  MinecraftItemTypes2["WeepingVines"] = "minecraft:weeping_vines";
  MinecraftItemTypes2["WetSponge"] = "minecraft:wet_sponge";
  MinecraftItemTypes2["Wheat"] = "minecraft:wheat";
  MinecraftItemTypes2["WheatSeeds"] = "minecraft:wheat_seeds";
  MinecraftItemTypes2["WhiteBundle"] = "minecraft:white_bundle";
  MinecraftItemTypes2["WhiteCandle"] = "minecraft:white_candle";
  MinecraftItemTypes2["WhiteCarpet"] = "minecraft:white_carpet";
  MinecraftItemTypes2["WhiteConcrete"] = "minecraft:white_concrete";
  MinecraftItemTypes2["WhiteConcretePowder"] = "minecraft:white_concrete_powder";
  MinecraftItemTypes2["WhiteDye"] = "minecraft:white_dye";
  MinecraftItemTypes2["WhiteGlazedTerracotta"] = "minecraft:white_glazed_terracotta";
  MinecraftItemTypes2["WhiteHarness"] = "minecraft:white_harness";
  MinecraftItemTypes2["WhiteShulkerBox"] = "minecraft:white_shulker_box";
  MinecraftItemTypes2["WhiteStainedGlass"] = "minecraft:white_stained_glass";
  MinecraftItemTypes2["WhiteStainedGlassPane"] = "minecraft:white_stained_glass_pane";
  MinecraftItemTypes2["WhiteTerracotta"] = "minecraft:white_terracotta";
  MinecraftItemTypes2["WhiteTulip"] = "minecraft:white_tulip";
  MinecraftItemTypes2["WhiteWool"] = "minecraft:white_wool";
  MinecraftItemTypes2["WildArmorTrimSmithingTemplate"] = "minecraft:wild_armor_trim_smithing_template";
  MinecraftItemTypes2["Wildflowers"] = "minecraft:wildflowers";
  MinecraftItemTypes2["WindCharge"] = "minecraft:wind_charge";
  MinecraftItemTypes2["WitchSpawnEgg"] = "minecraft:witch_spawn_egg";
  MinecraftItemTypes2["WitherRose"] = "minecraft:wither_rose";
  MinecraftItemTypes2["WitherSkeletonSkull"] = "minecraft:wither_skeleton_skull";
  MinecraftItemTypes2["WitherSkeletonSpawnEgg"] = "minecraft:wither_skeleton_spawn_egg";
  MinecraftItemTypes2["WitherSpawnEgg"] = "minecraft:wither_spawn_egg";
  MinecraftItemTypes2["WolfArmor"] = "minecraft:wolf_armor";
  MinecraftItemTypes2["WolfSpawnEgg"] = "minecraft:wolf_spawn_egg";
  MinecraftItemTypes2["WoodenAxe"] = "minecraft:wooden_axe";
  MinecraftItemTypes2["WoodenButton"] = "minecraft:wooden_button";
  MinecraftItemTypes2["WoodenDoor"] = "minecraft:wooden_door";
  MinecraftItemTypes2["WoodenHoe"] = "minecraft:wooden_hoe";
  MinecraftItemTypes2["WoodenPickaxe"] = "minecraft:wooden_pickaxe";
  MinecraftItemTypes2["WoodenPressurePlate"] = "minecraft:wooden_pressure_plate";
  MinecraftItemTypes2["WoodenShovel"] = "minecraft:wooden_shovel";
  MinecraftItemTypes2["WoodenSpear"] = "minecraft:wooden_spear";
  MinecraftItemTypes2["WoodenSword"] = "minecraft:wooden_sword";
  MinecraftItemTypes2["WritableBook"] = "minecraft:writable_book";
  MinecraftItemTypes2["YellowBundle"] = "minecraft:yellow_bundle";
  MinecraftItemTypes2["YellowCandle"] = "minecraft:yellow_candle";
  MinecraftItemTypes2["YellowCarpet"] = "minecraft:yellow_carpet";
  MinecraftItemTypes2["YellowConcrete"] = "minecraft:yellow_concrete";
  MinecraftItemTypes2["YellowConcretePowder"] = "minecraft:yellow_concrete_powder";
  MinecraftItemTypes2["YellowDye"] = "minecraft:yellow_dye";
  MinecraftItemTypes2["YellowGlazedTerracotta"] = "minecraft:yellow_glazed_terracotta";
  MinecraftItemTypes2["YellowHarness"] = "minecraft:yellow_harness";
  MinecraftItemTypes2["YellowShulkerBox"] = "minecraft:yellow_shulker_box";
  MinecraftItemTypes2["YellowStainedGlass"] = "minecraft:yellow_stained_glass";
  MinecraftItemTypes2["YellowStainedGlassPane"] = "minecraft:yellow_stained_glass_pane";
  MinecraftItemTypes2["YellowTerracotta"] = "minecraft:yellow_terracotta";
  MinecraftItemTypes2["YellowWool"] = "minecraft:yellow_wool";
  MinecraftItemTypes2["ZoglinSpawnEgg"] = "minecraft:zoglin_spawn_egg";
  MinecraftItemTypes2["ZombieHead"] = "minecraft:zombie_head";
  MinecraftItemTypes2["ZombieHorseSpawnEgg"] = "minecraft:zombie_horse_spawn_egg";
  MinecraftItemTypes2["ZombieNautilusSpawnEgg"] = "minecraft:zombie_nautilus_spawn_egg";
  MinecraftItemTypes2["ZombiePigmanSpawnEgg"] = "minecraft:zombie_pigman_spawn_egg";
  MinecraftItemTypes2["ZombieSpawnEgg"] = "minecraft:zombie_spawn_egg";
  MinecraftItemTypes2["ZombieVillagerSpawnEgg"] = "minecraft:zombie_villager_spawn_egg";
  return MinecraftItemTypes2;
})(MinecraftItemTypes || {});
var MinecraftPotionDeliveryTypes = ((MinecraftPotionDeliveryTypes2) => {
  MinecraftPotionDeliveryTypes2["Consume"] = "Consume";
  MinecraftPotionDeliveryTypes2["ThrownLingering"] = "ThrownLingering";
  MinecraftPotionDeliveryTypes2["ThrownSplash"] = "ThrownSplash";
  return MinecraftPotionDeliveryTypes2;
})(MinecraftPotionDeliveryTypes || {});
var MinecraftPotionEffectTypes = ((MinecraftPotionEffectTypes2) => {
  MinecraftPotionEffectTypes2["Awkward"] = "minecraft:awkward";
  MinecraftPotionEffectTypes2["FireResistance"] = "minecraft:fire_resistance";
  MinecraftPotionEffectTypes2["Harming"] = "minecraft:harming";
  MinecraftPotionEffectTypes2["Healing"] = "minecraft:healing";
  MinecraftPotionEffectTypes2["Infested"] = "minecraft:infested";
  MinecraftPotionEffectTypes2["Invisibility"] = "minecraft:invisibility";
  MinecraftPotionEffectTypes2["Leaping"] = "minecraft:leaping";
  MinecraftPotionEffectTypes2["LongFireResistance"] = "minecraft:long_fire_resistance";
  MinecraftPotionEffectTypes2["LongInvisibility"] = "minecraft:long_invisibility";
  MinecraftPotionEffectTypes2["LongLeaping"] = "minecraft:long_leaping";
  MinecraftPotionEffectTypes2["LongMundane"] = "minecraft:long_mundane";
  MinecraftPotionEffectTypes2["LongNightvision"] = "minecraft:long_nightvision";
  MinecraftPotionEffectTypes2["LongPoison"] = "minecraft:long_poison";
  MinecraftPotionEffectTypes2["LongRegeneration"] = "minecraft:long_regeneration";
  MinecraftPotionEffectTypes2["LongSlowFalling"] = "minecraft:long_slow_falling";
  MinecraftPotionEffectTypes2["LongSlowness"] = "minecraft:long_slowness";
  MinecraftPotionEffectTypes2["LongStrength"] = "minecraft:long_strength";
  MinecraftPotionEffectTypes2["LongSwiftness"] = "minecraft:long_swiftness";
  MinecraftPotionEffectTypes2["LongTurtleMaster"] = "minecraft:long_turtle_master";
  MinecraftPotionEffectTypes2["LongWaterBreathing"] = "minecraft:long_water_breathing";
  MinecraftPotionEffectTypes2["LongWeakness"] = "minecraft:long_weakness";
  MinecraftPotionEffectTypes2["Mundane"] = "minecraft:mundane";
  MinecraftPotionEffectTypes2["Nightvision"] = "minecraft:nightvision";
  MinecraftPotionEffectTypes2["Oozing"] = "minecraft:oozing";
  MinecraftPotionEffectTypes2["Poison"] = "minecraft:poison";
  MinecraftPotionEffectTypes2["Regeneration"] = "minecraft:regeneration";
  MinecraftPotionEffectTypes2["SlowFalling"] = "minecraft:slow_falling";
  MinecraftPotionEffectTypes2["Slowness"] = "minecraft:slowness";
  MinecraftPotionEffectTypes2["Strength"] = "minecraft:strength";
  MinecraftPotionEffectTypes2["StrongHarming"] = "minecraft:strong_harming";
  MinecraftPotionEffectTypes2["StrongHealing"] = "minecraft:strong_healing";
  MinecraftPotionEffectTypes2["StrongLeaping"] = "minecraft:strong_leaping";
  MinecraftPotionEffectTypes2["StrongPoison"] = "minecraft:strong_poison";
  MinecraftPotionEffectTypes2["StrongRegeneration"] = "minecraft:strong_regeneration";
  MinecraftPotionEffectTypes2["StrongSlowness"] = "minecraft:strong_slowness";
  MinecraftPotionEffectTypes2["StrongStrength"] = "minecraft:strong_strength";
  MinecraftPotionEffectTypes2["StrongSwiftness"] = "minecraft:strong_swiftness";
  MinecraftPotionEffectTypes2["StrongTurtleMaster"] = "minecraft:strong_turtle_master";
  MinecraftPotionEffectTypes2["Swiftness"] = "minecraft:swiftness";
  MinecraftPotionEffectTypes2["Thick"] = "minecraft:thick";
  MinecraftPotionEffectTypes2["TurtleMaster"] = "minecraft:turtle_master";
  MinecraftPotionEffectTypes2["Water"] = "minecraft:water";
  MinecraftPotionEffectTypes2["WaterBreathing"] = "minecraft:water_breathing";
  MinecraftPotionEffectTypes2["Weakness"] = "minecraft:weakness";
  MinecraftPotionEffectTypes2["Weaving"] = "minecraft:weaving";
  MinecraftPotionEffectTypes2["WindCharged"] = "minecraft:wind_charged";
  MinecraftPotionEffectTypes2["Wither"] = "minecraft:wither";
  return MinecraftPotionEffectTypes2;
})(MinecraftPotionEffectTypes || {});

// data/lib/chunk_guard.ts
import {
  InvalidEntityError,
  LocationInUnloadedChunkError,
  LocationOutOfWorldBoundariesError
} from "@minecraft/server";
function isValidLocation(location, dimension) {
  if (!dimension) return false;
  const heightRange = dimension.heightRange;
  if (location.y < heightRange.min || location.y > heightRange.max) return false;
  return dimension.isChunkLoaded(location);
}
function isEntityInLoadedChunk(entity) {
  if (!entity?.isValid) return false;
  try {
    return entity.dimension.isChunkLoaded(entity.location);
  } catch (e) {
    if (e instanceof LocationInUnloadedChunkError || e instanceof InvalidEntityError) return false;
    throw e;
  }
}
function safeGetBlock(dimension, location) {
  try {
    return dimension.getBlock(location);
  } catch (e) {
    if (e instanceof LocationInUnloadedChunkError) return void 0;
    if (e instanceof LocationOutOfWorldBoundariesError) return void 0;
    throw e;
  }
}
function safePlaySound(dimension, eventId, location, options) {
  if (!dimension.isChunkLoaded(location)) return false;
  dimension.playSound(eventId, location, options);
  return true;
}
function safeSpawnEntity(dimension, typeId, location) {
  if (!dimension.isChunkLoaded(location)) return void 0;
  return dimension.spawnEntity(typeId, location);
}
function safeSpawnItem(dimension, itemStack, location) {
  if (!dimension.isChunkLoaded(location)) return void 0;
  return dimension.spawnItem(itemStack, location);
}
function safeSetBlockPermutation(dimension, location, permutation) {
  if (!dimension.isChunkLoaded(location)) return false;
  dimension.setBlockPermutation(location, permutation);
  return true;
}
function safeSetBlockType(dimension, location, blockType) {
  if (!dimension.isChunkLoaded(location)) return false;
  dimension.setBlockType(location, blockType);
  return true;
}
function safeGetBlockBelow(dimension, location, options) {
  if (!dimension.isChunkLoaded(location)) return void 0;
  return dimension.getBlockBelow(location, options);
}
function safeGetBlockFromRay(dimension, location, direction, options) {
  if (!dimension.isChunkLoaded(location)) return void 0;
  return dimension.getBlockFromRay(location, direction, options);
}
function safeGetEntities(dimension, options) {
  if (options?.location && !dimension.isChunkLoaded(options.location)) return [];
  return dimension.getEntities(options);
}
function safeTeleport(entity, location, options) {
  if (!entity?.isValid) return false;
  if (!entity.dimension.isChunkLoaded(location)) return false;
  entity.teleport(location, options);
  return true;
}

// data/lib/particles.ts
function safeSpawnParticle(dimension, particleId, location, molangVariables) {
  if (!dimension.isChunkLoaded(location)) return false;
  dimension.spawnParticle(particleId, location, molangVariables);
  return true;
}

// data/modules/bloop_spline/astar_pathfinder.ts
import { system as system2 } from "@minecraft/server";

// data/modules/bloop_spline/types.ts
var BLOOP_PATHFINDING_BOX = {
  halfWidth: 3.5,
  halfHeight: 3.5,
  halfDepth: 3.5
};

// data/modules/bloop_spline/astar_pathfinder.ts
var DEFAULT_CONFIG = {
  gridResolution: 8,
  blockChecksPerYield: 1e3,
  maxNodes: 3e3
};
var NEIGHBORS = (() => {
  const dirs = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (dx === 0 && dy === 0 && dz === 0) continue;
        dirs.push({ x: dx, y: dy, z: dz });
      }
    }
  }
  return dirs;
})();
function isWaterBlock(dimension, pos) {
  const blockPos = {
    x: Math.floor(pos.x),
    y: Math.floor(pos.y),
    z: Math.floor(pos.z)
  };
  const block = safeGetBlock(dimension, blockPos);
  if (!block) return false;
  return block.isLiquid || block.typeId === MinecraftBlockTypes.Water || block.typeId === MinecraftBlockTypes.FlowingWater;
}
function isVillageAboveSurface(dimension, x, z, surfaceY) {
  const bx = Math.floor(x);
  const bz = Math.floor(z);
  for (let y = surfaceY + 1; y <= surfaceY + 5; y++) {
    const block = safeGetBlock(dimension, { x: bx, y, z: bz });
    if (!block) continue;
    if (block.typeId !== MinecraftBlockTypes.Air) return true;
  }
  return false;
}
function posToKey(pos, res) {
  const gx = Math.round(pos.x / res);
  const gy = Math.round(pos.y / res);
  const gz = Math.round(pos.z / res);
  return `${gx},${gy},${gz}`;
}
function reconstructPath(goalNode) {
  const path = [];
  let current = goalNode;
  while (current) {
    path.push(current.pos);
    current = current.parent;
  }
  path.reverse();
  return path;
}
var MinHeap = class {
  _data = [];
  get size() {
    return this._data.length;
  }
  push(node) {
    this._data.push(node);
    this._bubbleUp(this._data.length - 1);
  }
  pop() {
    const data = this._data;
    if (data.length === 0) return void 0;
    const top = data[0];
    const last = data.pop();
    if (data.length > 0) {
      data[0] = last;
      this._bubbleDown(0);
    }
    return top;
  }
  _bubbleUp(i) {
    const data = this._data;
    while (i > 0) {
      const parent = i - 1 >> 1;
      if (data[i].f >= data[parent].f) break;
      const tmp = data[i];
      data[i] = data[parent];
      data[parent] = tmp;
      i = parent;
    }
  }
  _bubbleDown(i) {
    const data = this._data;
    const n = data.length;
    while (true) {
      let smallest = i;
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n && data[left].f < data[smallest].f) smallest = left;
      if (right < n && data[right].f < data[smallest].f) smallest = right;
      if (smallest === i) break;
      const tmp = data[i];
      data[i] = data[smallest];
      data[smallest] = tmp;
      i = smallest;
    }
  }
};
var AStarPathfinder = class _AStarPathfinder {
  static findPath(start, goal, dimension, config) {
    let resolve;
    const promise = new Promise((r) => {
      resolve = r;
    });
    const cfg = { ...DEFAULT_CONFIG, ...config };
    const jobId = system2.runJob(
      _AStarPathfinder._search(start, goal, dimension, cfg, resolve)
    );
    return { promise, jobId };
  }
  static *_search(start, goal, dimension, config, resolve) {
    const openHeap = new MinHeap();
    const openMap = /* @__PURE__ */ new Map();
    const closedSet = /* @__PURE__ */ new Set();
    let nodesExpanded = 0;
    const blockChecks = { count: 0 };
    const h = Vector3Utils.distance(start, goal);
    const startNode = {
      pos: start,
      key: posToKey(start, config.gridResolution),
      g: 0,
      h,
      f: h,
      parent: null
    };
    openHeap.push(startNode);
    openMap.set(startNode.key, startNode);
    while (openHeap.size > 0) {
      const current = openHeap.pop();
      if (closedSet.has(current.key)) continue;
      if (Vector3Utils.distance(current.pos, goal) <= config.gridResolution) {
        resolve(reconstructPath(current));
        return;
      }
      closedSet.add(current.key);
      openMap.delete(current.key);
      nodesExpanded++;
      if (nodesExpanded >= config.maxNodes) {
        resolve(null);
        return;
      }
      for (const dir of NEIGHBORS) {
        const neighborPos = {
          x: current.pos.x + dir.x * config.gridResolution,
          y: current.pos.y + dir.y * config.gridResolution,
          z: current.pos.z + dir.z * config.gridResolution
        };
        const key2 = posToKey(neighborPos, config.gridResolution);
        if (closedSet.has(key2)) continue;
        const valid = yield* _AStarPathfinder._checkHitbox(
          neighborPos,
          dimension,
          blockChecks,
          config.blockChecksPerYield
        );
        if (!valid) {
          closedSet.add(key2);
          continue;
        }
        const g = current.g + Vector3Utils.distance(current.pos, neighborPos);
        const existing = openMap.get(key2);
        if (existing) {
          if (g < existing.g) {
            const nh2 = existing.h;
            const node2 = {
              pos: neighborPos,
              key: key2,
              g,
              h: nh2,
              f: g + nh2,
              parent: current
            };
            openHeap.push(node2);
            openMap.set(key2, node2);
          }
          continue;
        }
        const nh = Vector3Utils.distance(neighborPos, goal);
        const node = {
          pos: neighborPos,
          key: key2,
          g,
          h: nh,
          f: g + nh,
          parent: current
        };
        openHeap.push(node);
        openMap.set(key2, node);
      }
    }
    resolve(null);
  }
  static *_checkHitbox(center, dimension, blockChecks, budget) {
    const hw = BLOOP_PATHFINDING_BOX.halfWidth;
    const hh = BLOOP_PATHFINDING_BOX.halfHeight;
    const hd = BLOOP_PATHFINDING_BOX.halfDepth;
    const points = [
      center,
      { x: center.x - hw, y: center.y - hh, z: center.z - hd },
      { x: center.x + hw, y: center.y - hh, z: center.z - hd },
      { x: center.x - hw, y: center.y + hh, z: center.z - hd },
      { x: center.x + hw, y: center.y + hh, z: center.z - hd },
      { x: center.x - hw, y: center.y - hh, z: center.z + hd },
      { x: center.x + hw, y: center.y - hh, z: center.z + hd },
      { x: center.x - hw, y: center.y + hh, z: center.z + hd },
      { x: center.x + hw, y: center.y + hh, z: center.z + hd },
      { x: center.x, y: center.y - hh, z: center.z },
      { x: center.x, y: center.y + hh, z: center.z },
      { x: center.x - hw, y: center.y, z: center.z },
      { x: center.x + hw, y: center.y, z: center.z }
    ];
    for (const point of points) {
      blockChecks.count++;
      if (blockChecks.count >= budget) {
        blockChecks.count = 0;
        yield;
      }
      if (!isWaterBlock(dimension, point)) {
        return false;
      }
    }
    const scanX = Math.floor(center.x);
    const scanZ = Math.floor(center.z);
    const startY = Math.floor(center.y);
    let foundSurface = false;
    let surfaceY = 0;
    for (let y = startY; y < startY + 20; y++) {
      const block = safeGetBlock(dimension, { x: scanX, y, z: scanZ });
      if (!block) continue;
      if (!block.isLiquid && block.typeId !== MinecraftBlockTypes.Water) {
        surfaceY = y - 1;
        foundSurface = true;
        break;
      }
    }
    if (foundSurface && center.y >= surfaceY - 6) {
      if (isVillageAboveSurface(dimension, center.x, center.z, surfaceY)) {
        return false;
      }
    }
    return true;
  }
};

// data/modules/bloop_spline/catmull_rom.ts
function catmullRom(t, p0, p1, p2, p3) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
function catmullRomVector3(t, p0, p1, p2, p3) {
  return {
    x: catmullRom(t, p0.x, p1.x, p2.x, p3.x),
    y: catmullRom(t, p0.y, p1.y, p2.y, p3.y),
    z: catmullRom(t, p0.z, p1.z, p2.z, p3.z)
  };
}
function catmullRomDerivative(t, p0, p1, p2, p3) {
  const t2 = t * t;
  return 0.5 * (-p0 + p2 + (4 * p0 - 10 * p1 + 8 * p2 - 2 * p3) * t + (-3 * p0 + 9 * p1 - 9 * p2 + 3 * p3) * t2);
}
function catmullRomTangent(t, p0, p1, p2, p3) {
  return {
    x: catmullRomDerivative(t, p0.x, p1.x, p2.x, p3.x),
    y: catmullRomDerivative(t, p0.y, p1.y, p2.y, p3.y),
    z: catmullRomDerivative(t, p0.z, p1.z, p2.z, p3.z)
  };
}
function normalizeVector3(v) {
  const len = Vector3Utils.magnitude(v);
  if (len === 0) return { x: 0, y: 0, z: 0 };
  return {
    x: v.x / len,
    y: v.y / len,
    z: v.z / len
  };
}

// data/modules/bloop_spline/spline_path.ts
var SplinePath = class _SplinePath {
  controlPoints;
  tension;
  cachedLength = 0;
  segmentLengths = [];
  constructor(options) {
    if (options.controlPoints.length < 4) {
      throw new Error("SplinePath requires at least 4 control points");
    }
    this.controlPoints = [...options.controlPoints];
    this.tension = options.tension ?? 0.5;
    this.calculateLength();
  }
  get segmentCount() {
    return this.controlPoints.length - 3;
  }
  get length() {
    return this.cachedLength;
  }
  get points() {
    return [...this.controlPoints];
  }
  getPositionAt(t) {
    t = Math.max(0, Math.min(1, t));
    const numSegments = this.segmentCount;
    if (t === 0) {
      return { ...this.controlPoints[1] };
    }
    if (t >= 1) {
      return { ...this.controlPoints[this.controlPoints.length - 2] };
    }
    const scaledT = t * numSegments;
    const segmentIndex = Math.min(Math.floor(scaledT), numSegments - 1);
    const localT = scaledT - segmentIndex;
    const p0 = this.controlPoints[segmentIndex];
    const p1 = this.controlPoints[segmentIndex + 1];
    const p2 = this.controlPoints[segmentIndex + 2];
    const p3 = this.controlPoints[segmentIndex + 3];
    return catmullRomVector3(localT, p0, p1, p2, p3);
  }
  getTangentAt(t) {
    t = Math.max(0, Math.min(1, t));
    const numSegments = this.segmentCount;
    if (t >= 1) {
      t = 0.999;
    }
    const scaledT = t * numSegments;
    const segmentIndex = Math.min(Math.floor(scaledT), numSegments - 1);
    const localT = scaledT - segmentIndex;
    const p0 = this.controlPoints[segmentIndex];
    const p1 = this.controlPoints[segmentIndex + 1];
    const p2 = this.controlPoints[segmentIndex + 2];
    const p3 = this.controlPoints[segmentIndex + 3];
    const tangent = catmullRomTangent(localT, p0, p1, p2, p3);
    return normalizeVector3(tangent);
  }
  getYawAt(t) {
    const tangent = this.getTangentAt(t);
    return Math.atan2(tangent.x, tangent.z) * (180 / Math.PI);
  }
  getPitchAt(t) {
    const tangent = this.getTangentAt(t);
    const horizontalDist = Math.sqrt(tangent.x * tangent.x + tangent.z * tangent.z);
    return -Math.atan2(tangent.y, horizontalDist) * (180 / Math.PI);
  }
  samplePositions(count) {
    const positions = [];
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0;
      positions.push(this.getPositionAt(t));
    }
    return positions;
  }
  calculateLength() {
    const samplesPerSegment = 10;
    const numSegments = this.segmentCount;
    this.segmentLengths = [];
    let totalLength = 0;
    for (let seg = 0; seg < numSegments; seg++) {
      let segmentLength = 0;
      let prevPos = this.getPositionAtSegment(seg, 0);
      for (let i = 1; i <= samplesPerSegment; i++) {
        const localT = i / samplesPerSegment;
        const pos = this.getPositionAtSegment(seg, localT);
        segmentLength += Vector3Utils.distance(prevPos, pos);
        prevPos = pos;
      }
      this.segmentLengths.push(segmentLength);
      totalLength += segmentLength;
    }
    this.cachedLength = totalLength;
  }
  getPositionAtSegment(segmentIndex, localT) {
    const p0 = this.controlPoints[segmentIndex];
    const p1 = this.controlPoints[segmentIndex + 1];
    const p2 = this.controlPoints[segmentIndex + 2];
    const p3 = this.controlPoints[segmentIndex + 3];
    return catmullRomVector3(localT, p0, p1, p2, p3);
  }
  withOffset(offset) {
    const offsetPoints = this.controlPoints.map((p) => ({
      x: p.x + offset.x,
      y: p.y + offset.y,
      z: p.z + offset.z
    }));
    return new _SplinePath({
      controlPoints: offsetPoints,
      tension: this.tension
    });
  }
  truncateAt(endProgress) {
    if (endProgress >= 1) {
      return new _SplinePath({
        controlPoints: [...this.controlPoints],
        tension: this.tension
      });
    }
    const sampleCount = Math.max(4, Math.ceil(endProgress * this.controlPoints.length));
    const newPoints = [];
    const firstDir = this.getTangentAt(0);
    const firstPos = this.getPositionAt(0);
    newPoints.push({
      x: firstPos.x - firstDir.x * 10,
      y: firstPos.y - firstDir.y * 10,
      z: firstPos.z - firstDir.z * 10
    });
    for (let i = 0; i < sampleCount; i++) {
      const t = i / (sampleCount - 1) * endProgress;
      newPoints.push(this.getPositionAt(t));
    }
    const lastDir = this.getTangentAt(endProgress);
    const lastPos = this.getPositionAt(endProgress);
    newPoints.push({
      x: lastPos.x + lastDir.x * 10,
      y: lastPos.y + lastDir.y * 10,
      z: lastPos.z + lastDir.z * 10
    });
    return new _SplinePath({
      controlPoints: newPoints,
      tension: this.tension
    });
  }
};

// data/modules/environment_scanner.ts
import { world as world2 } from "@minecraft/server";
var EnvironmentScanner = class {
  static _isActive = false;
  static _cache = [];
  static _cacheLoaded = false;
  static _scanTickCounter = 0;
  static _saveDirty = false;
  // Configuration
  static MAX_CACHE_SIZE = 128;
  static SCAN_RADIUS = 200;
  // Sample within player's loaded chunks (increased for 64-192 haunt range)
  static SCAN_INTERVAL = 5;
  static SAMPLES_PER_SCAN = 3;
  static SAVE_INTERVAL = 200;
  static MIN_SPACING = 32;
  static get isActive() {
    return this._isActive;
  }
  static get cacheSize() {
    return this._cache.length;
  }
  static start(player) {
    if (this._isActive) return;
    this._isActive = true;
    this._scanTickCounter = 0;
    if (!this._cacheLoaded) {
      this.loadCache();
    }
  }
  static stop() {
    if (!this._isActive) return;
    this._isActive = false;
    if (this._saveDirty) {
      this.saveCache();
    }
  }
  static update(player) {
    if (!this._isActive) return;
    this._scanTickCounter++;
    if (this._scanTickCounter % this.SCAN_INTERVAL === 0) {
      this.scanAroundPlayer(player);
    }
    if (this._saveDirty && this._scanTickCounter % this.SAVE_INTERVAL === 0) {
      this.saveCache();
    }
  }
  static getValidLocation(player, minDist = 150, maxDist = 250) {
    if (this._cache.length === 0) return null;
    const playerYaw = player.getRotation().y;
    const playerYawRad = playerYaw * (Math.PI / 180);
    const coneLimitRad = 45 * (Math.PI / 180);
    const candidates = [];
    for (let i = 0; i < this._cache.length; i++) {
      const loc2 = this._cache[i];
      const dx = loc2.x - player.location.x;
      const dz = loc2.z - player.location.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist >= minDist && dist <= maxDist) {
        const angleToLoc = Math.atan2(-dx, dz);
        let angleDiff = Math.abs(angleToLoc - playerYawRad);
        if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
        candidates.push({ index: i, dist, angleDiff });
      }
    }
    if (candidates.length === 0) {
      return null;
    }
    const inCone = candidates.filter((c) => c.angleDiff < coneLimitRad);
    const pool = inCone.length > 0 ? inCone : candidates;
    const choice = pool[Math.floor(Math.random() * pool.length)];
    const loc = this._cache[choice.index];
    const depth = loc.surfaceY - loc.floorY;
    return {
      x: loc.x,
      z: loc.z,
      surfaceY: loc.surfaceY,
      floorY: loc.floorY,
      depth,
      midpointY: loc.floorY + depth / 2
    };
  }
  static scanAroundPlayer(player) {
    for (let i = 0; i < this.SAMPLES_PER_SCAN; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 16 + Math.random() * (this.SCAN_RADIUS - 16);
      const x = Math.floor(player.location.x + Math.cos(angle) * distance);
      const z = Math.floor(player.location.z + Math.sin(angle) * distance);
      if (this.isTooCloseToExisting(x, z)) continue;
      if (!player.dimension.isChunkLoaded({ x, y: 100, z })) continue;
      const hit = safeGetBlockFromRay(player.dimension, { x: x + 0.5, y: 100, z: z + 0.5 }, { x: 0, y: -1, z: 0 }, {
        includeLiquidBlocks: false,
        includePassableBlocks: false,
        maxDistance: 200
      });
      if (!hit) continue;
      const floorY = Math.floor(hit.block.location.y) + 1;
      let surfaceY = -1;
      for (let y = floorY; y < floorY + 200; y++) {
        const block = safeGetBlock(player.dimension, { x, y, z });
        if (!block) break;
        if (block.typeId === MinecraftBlockTypes.Water || block.isLiquid) {
          surfaceY = y;
        } else if (surfaceY >= 0) {
          break;
        }
      }
      if (surfaceY < 0) continue;
      const depth = surfaceY - floorY;
      if (depth < 13) continue;
      if (this._cache.length >= this.MAX_CACHE_SIZE) {
        const removed = this._cache.shift();
        if (removed) {
          SplineNetwork.invalidateNodesNearLocation(removed.x, removed.z);
        }
      }
      this._cache.push({ x, z, surfaceY, floorY });
      this._saveDirty = true;
    }
  }
  static isTooCloseToExisting(x, z) {
    for (const loc of this._cache) {
      const dx = loc.x - x;
      const dz = loc.z - z;
      if (dx * dx + dz * dz < this.MIN_SPACING * this.MIN_SPACING) {
        return true;
      }
    }
    return false;
  }
  static validateVolume(player, x, y, z, halfSize = 2) {
    const floorX = Math.floor(x);
    const floorY = Math.floor(y);
    const floorZ = Math.floor(z);
    for (let dx = -halfSize; dx <= halfSize; dx++) {
      for (let dy = -halfSize; dy <= halfSize; dy++) {
        for (let dz = -halfSize; dz <= halfSize; dz++) {
          const block = safeGetBlock(player.dimension, {
            x: floorX + dx,
            y: floorY + dy,
            z: floorZ + dz
          });
          if (!block) return false;
          if (block.typeId !== MinecraftBlockTypes.Water && !block.isLiquid) {
            return false;
          }
        }
      }
    }
    return true;
  }
  static validateVolumeCorners(player, x, y, z, halfSize = 2) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    const cz = Math.floor(z);
    const center = safeGetBlock(player.dimension, { x: cx, y: cy, z: cz });
    if (!center || !center.isLiquid && center.typeId !== MinecraftBlockTypes.Water) return false;
    for (const sx of [-halfSize, halfSize]) {
      for (const sy of [-halfSize, halfSize]) {
        for (const sz of [-halfSize, halfSize]) {
          const block = safeGetBlock(player.dimension, { x: cx + sx, y: cy + sy, z: cz + sz });
          if (!block || !block.isLiquid && block.typeId !== MinecraftBlockTypes.Water) return false;
        }
      }
    }
    return true;
  }
  static loadCache() {
    const raw = world2.getDynamicProperty(PROP_WATER_CACHE);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        this._cache = parsed.map((loc) => ({
          ...loc,
          floorY: loc.floorY ?? loc.surfaceY - 30
        }));
      } catch {
        this._cache = [];
      }
    } else {
      this._cache = [];
    }
    this._cacheLoaded = true;
  }
  static saveCache() {
    world2.setDynamicProperty(PROP_WATER_CACHE, JSON.stringify(this._cache));
    this._saveDirty = false;
  }
  static forceSave() {
    if (this._saveDirty) {
      this.saveCache();
    }
  }
  static clearCache() {
    this._cache = [];
    this._saveDirty = true;
    this.saveCache();
  }
  static getAllLocations() {
    return this._cache.map((loc) => {
      const depth = loc.surfaceY - loc.floorY;
      return {
        x: loc.x,
        z: loc.z,
        surfaceY: loc.surfaceY,
        floorY: loc.floorY,
        depth,
        midpointY: loc.floorY + depth / 2
      };
    });
  }
  static getTwoLocationsForPathfinding(minSpacing = 50) {
    if (this._cache.length < 2) return null;
    const firstIndex = Math.floor(Math.random() * this._cache.length);
    const first = this._cache[firstIndex];
    const candidates = [];
    for (let i = 0; i < this._cache.length; i++) {
      if (i === firstIndex) continue;
      const loc = this._cache[i];
      const dx = loc.x - first.x;
      const dz = loc.z - first.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist >= minSpacing) {
        candidates.push(i);
      }
    }
    if (candidates.length === 0) return null;
    const secondIndex = candidates[Math.floor(Math.random() * candidates.length)];
    const second = this._cache[secondIndex];
    const toInfo = (loc) => {
      const depth = loc.surfaceY - loc.floorY;
      return {
        x: loc.x,
        z: loc.z,
        surfaceY: loc.surfaceY,
        floorY: loc.floorY,
        depth,
        midpointY: loc.floorY + depth / 2
      };
    };
    return [toInfo(first), toInfo(second)];
  }
};

// data/modules/spline_network/spline_network.ts
var SplineNetwork = class _SplineNetwork {
  static _nodes = /* @__PURE__ */ new Map();
  static _edges = /* @__PURE__ */ new Map();
  static _connectionQueue = [];
  static _isPathfinding = false;
  static _pathfindJobId = null;
  static _activeRequest = null;
  static _nextNodeId = 0;
  static _nextEdgeId = 0;
  static _isInitialized = false;
  static _nodeLocationKeys = /* @__PURE__ */ new Set();
  static _lastBreadcrumbNodeId = null;
  static _attemptedConnections = /* @__PURE__ */ new Set();
  static _connectionFailures = /* @__PURE__ */ new Map();
  static MIN_NODE_CONNECTIONS = 2;
  static MAX_CONNECTION_RETRIES = 3;
  static _saveDirty = false;
  static _saveTickCounter = 0;
  static SAVE_INTERVAL = 200;
  static _config = {
    maxNodes: 96,
    maxEdgesPerNode: 4,
    maxConnectionDistance: 150,
    maxTotalEdges: 200,
    minRouteHops: 2,
    maxRouteHops: 3,
    pruneDistance: 400,
    minWaterDepth: BLOOP_PATHFINDING_BOX.halfHeight * 2,
    connectionSafeRadius: 160
  };
  static initialize() {
    if (this._isInitialized) return;
    this._nodes = /* @__PURE__ */ new Map();
    this._edges = /* @__PURE__ */ new Map();
    this._connectionQueue = [];
    this._isPathfinding = false;
    this._pathfindJobId = null;
    this._activeRequest = null;
    this._nodeLocationKeys = /* @__PURE__ */ new Set();
    this._attemptedConnections = /* @__PURE__ */ new Set();
    this._connectionFailures = /* @__PURE__ */ new Map();
    this._nextNodeId = 0;
    this._nextEdgeId = 0;
    this._saveDirty = false;
    this._saveTickCounter = 0;
    this._lastBreadcrumbNodeId = null;
    this.loadCache();
    this._isInitialized = true;
  }
  static reset() {
    if (this._saveDirty) {
      this.saveCache();
    }
    this._nodes = /* @__PURE__ */ new Map();
    this._edges = /* @__PURE__ */ new Map();
    this._connectionQueue = [];
    if (this._pathfindJobId !== null) {
      system3.clearJob(this._pathfindJobId);
    }
    this._isPathfinding = false;
    this._pathfindJobId = null;
    this._activeRequest = null;
    this._nodeLocationKeys = /* @__PURE__ */ new Set();
    this._attemptedConnections = /* @__PURE__ */ new Set();
    this._connectionFailures = /* @__PURE__ */ new Map();
    this._saveDirty = false;
    this._lastBreadcrumbNodeId = null;
  }
  static get nodeCount() {
    return this._nodes.size;
  }
  static get edgeCount() {
    return this._edges.size;
  }
  static get queuedConnections() {
    return this._connectionQueue.length;
  }
  static hasNodeWithin(player, distance) {
    for (const [, node] of this._nodes) {
      if (Vector3Utils.distance(player.location, node.position) <= distance) return true;
    }
    return false;
  }
  static getNodesInRange(player, minDist, maxDist) {
    const results = [];
    for (const [, node] of this._nodes) {
      const dist = Vector3Utils.distance(player.location, node.position);
      if (dist >= minDist && dist <= maxDist) {
        results.push({ ...node.position });
      }
    }
    return results;
  }
  static update(players) {
    if (!this._isInitialized) this.initialize();
    if (players.length === 0) return;
    if (!this._isPathfinding && this._connectionQueue.length > 0) {
      this.startNextConnection(players);
    }
    if (system3.currentTick % 10 === 0) {
      this.syncNodes(players);
    }
    if (system3.currentTick % 20 === 0) {
      this.queueConnections(players);
      this.prune(players);
    }
    this._saveTickCounter++;
    if (this._saveDirty && this._saveTickCounter >= this.SAVE_INTERVAL) {
      this._saveTickCounter = 0;
      this.saveCache();
    }
  }
  static syncNodes(players) {
    const locations = EnvironmentScanner.getAllLocations();
    if (locations.length === 0) return;
    const pruneDistSq = this._config.pruneDistance * this._config.pruneDistance;
    const nearby = locations.map((loc) => {
      let minDistSq = Infinity;
      for (const p of players) {
        const dx = loc.x - p.location.x;
        const dz = loc.z - p.location.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDistSq) minDistSq = dSq;
      }
      return { loc, minDistSq };
    }).filter((e) => e.minDistSq <= pruneDistSq).sort((a, b) => a.minDistSq - b.minDistSq);
    for (const { loc } of nearby) {
      const key2 = `${loc.x},${loc.z}`;
      if (this._nodeLocationKeys.has(key2)) continue;
      if (this._nodes.size >= this._config.maxNodes) break;
      const clearance = 9;
      const swimY = Math.min(
        loc.floorY + Math.max(clearance, loc.depth * 0.5),
        loc.surfaceY - clearance
      );
      const node = {
        id: this._nextNodeId++,
        position: { x: loc.x, y: swimY, z: loc.z },
        waterInfo: loc,
        edgeIds: []
      };
      this._nodes.set(node.id, node);
      this._nodeLocationKeys.add(key2);
      this._saveDirty = true;
    }
  }
  static removeNode(nodeId) {
    const node = this._nodes.get(nodeId);
    if (!node) return;
    for (const edgeId of [...node.edgeIds]) {
      this.removeEdge(edgeId);
    }
    const key2 = `${node.waterInfo.x},${node.waterInfo.z}`;
    this._nodeLocationKeys.delete(key2);
    const toRemove = [];
    for (const connKey of this._attemptedConnections) {
      if (connKey.startsWith(`${nodeId}-`) || connKey.endsWith(`-${nodeId}`)) {
        toRemove.push(connKey);
      }
    }
    for (const k of toRemove) {
      this._attemptedConnections.delete(k);
      this._connectionFailures.delete(k);
    }
    this._connectionQueue = this._connectionQueue.filter(
      (req) => req.fromNodeId !== nodeId && req.toNodeId !== nodeId
    );
    this._nodes.delete(nodeId);
    this._saveDirty = true;
  }
  static removeEdge(edgeId) {
    const edge = this._edges.get(edgeId);
    if (!edge) return;
    const fromNode = this._nodes.get(edge.fromNodeId);
    if (fromNode) {
      fromNode.edgeIds = fromNode.edgeIds.filter((id) => id !== edgeId);
    }
    const toNode = this._nodes.get(edge.toNodeId);
    if (toNode) {
      toNode.edgeIds = toNode.edgeIds.filter((id) => id !== edgeId);
    }
    const connKey = this.connectionKey(edge.fromNodeId, edge.toNodeId);
    this._attemptedConnections.delete(connKey);
    this._edges.delete(edgeId);
    this._saveDirty = true;
  }
  static queueConnections(players) {
    const maxAddPerTick = 6;
    const safeRadiusSq = this._config.connectionSafeRadius * this._config.connectionSafeRadius;
    const maxDistSq = this._config.maxConnectionDistance * this._config.maxConnectionDistance;
    const eligible = [...this._nodes.values()].filter((node) => {
      if (node.edgeIds.length >= this._config.maxEdgesPerNode) return false;
      return players.some((p) => {
        const dx = p.location.x - node.position.x;
        const dy = p.location.y - node.position.y;
        const dz = p.location.z - node.position.z;
        return dx * dx + dy * dy + dz * dz <= safeRadiusSq;
      });
    });
    let added = 0;
    for (let i = 0; i < eligible.length; i++) {
      if (added >= maxAddPerTick) break;
      const node = eligible[i];
      for (let j = i + 1; j < eligible.length; j++) {
        if (added >= maxAddPerTick) break;
        const other = eligible[j];
        if (other.edgeIds.length >= this._config.maxEdgesPerNode) continue;
        const dx = node.position.x - other.position.x;
        const dy = node.position.y - other.position.y;
        const dz = node.position.z - other.position.z;
        if (dx * dx + dy * dy + dz * dz > maxDistSq) continue;
        const connKey = this.connectionKey(node.id, other.id);
        if (this._attemptedConnections.has(connKey)) continue;
        if (this._edges.size >= this._config.maxTotalEdges) return;
        this._attemptedConnections.add(connKey);
        this._connectionQueue.push({ fromNodeId: node.id, toNodeId: other.id });
        added++;
      }
    }
  }
  static startNextConnection(players) {
    while (this._connectionQueue.length > 0) {
      const request = this._connectionQueue.shift();
      const fromNode = this._nodes.get(request.fromNodeId);
      const toNode = this._nodes.get(request.toNodeId);
      if (!fromNode || !toNode) continue;
      if (fromNode.edgeIds.length >= this._config.maxEdgesPerNode) continue;
      if (toNode.edgeIds.length >= this._config.maxEdgesPerNode) continue;
      const player = players[Math.floor(Math.random() * players.length)];
      this._isPathfinding = true;
      this._activeRequest = request;
      const { promise, jobId } = AStarPathfinder.findPath(fromNode.position, toNode.position, player.dimension);
      this._pathfindJobId = jobId;
      promise.then((path) => {
        this._isPathfinding = false;
        this._pathfindJobId = null;
        if (path) {
          this.onPathFound(path);
        } else if (this._activeRequest) {
          const req = this._activeRequest;
          const fromNode2 = this._nodes.get(req.fromNodeId);
          const toNode2 = this._nodes.get(req.toNodeId);
          const connKey = this.connectionKey(req.fromNodeId, req.toNodeId);
          const underConnected = fromNode2 && fromNode2.edgeIds.length < _SplineNetwork.MIN_NODE_CONNECTIONS || toNode2 && toNode2.edgeIds.length < _SplineNetwork.MIN_NODE_CONNECTIONS;
          if (underConnected) {
            const failures = (this._connectionFailures.get(connKey) ?? 0) + 1;
            this._connectionFailures.set(connKey, failures);
            if (failures <= _SplineNetwork.MAX_CONNECTION_RETRIES) {
              this._attemptedConnections.delete(connKey);
            }
          }
        }
        this._activeRequest = null;
      });
      return;
    }
  }
  static hasNearVerticalSegment(waypoints, maxPitchDeg = 75) {
    const tanMaxPitch = Math.tan(maxPitchDeg * Math.PI / 180);
    const tanMaxPitchSq = tanMaxPitch * tanMaxPitch;
    for (let i = 1; i < waypoints.length; i++) {
      const dx = waypoints[i].x - waypoints[i - 1].x;
      const dy = waypoints[i].y - waypoints[i - 1].y;
      const dz = waypoints[i].z - waypoints[i - 1].z;
      const hDistSq = dx * dx + dz * dz;
      if (hDistSq < 1e-6) return true;
      if (dy * dy >= tanMaxPitchSq * hDistSq) return true;
    }
    return false;
  }
  static onPathFound(waypoints) {
    if (!this._activeRequest) return;
    if (waypoints.length < 2) return;
    if (this.hasNearVerticalSegment(waypoints)) return;
    const fromNode = this._nodes.get(this._activeRequest.fromNodeId);
    const toNode = this._nodes.get(this._activeRequest.toNodeId);
    if (!fromNode || !toNode) return;
    let pathLength = 0;
    for (let i = 1; i < waypoints.length; i++) {
      pathLength += Vector3Utils.distance(waypoints[i - 1], waypoints[i]);
    }
    const edge = {
      id: this._nextEdgeId++,
      fromNodeId: fromNode.id,
      toNodeId: toNode.id,
      waypoints: [...waypoints],
      length: pathLength,
      isValid: true
    };
    this._edges.set(edge.id, edge);
    fromNode.edgeIds.push(edge.id);
    toNode.edgeIds.push(edge.id);
    this._saveDirty = true;
  }
  static prune(players) {
    const pruneDistSq = this._config.pruneDistance * this._config.pruneDistance;
    const toRemove = [];
    for (const [id, node] of this._nodes) {
      let nearestDistSq = Infinity;
      for (const player of players) {
        const dx = player.location.x - node.position.x;
        const dy = player.location.y - node.position.y;
        const dz = player.location.z - node.position.z;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < nearestDistSq) nearestDistSq = dSq;
      }
      if (nearestDistSq > pruneDistSq) {
        toRemove.push(id);
      }
    }
    for (const id of toRemove) {
      this.removeNode(id);
    }
  }
  static invalidateNodesNearLocation(x, z, radius = 50) {
    const toRemove = [];
    for (const [id, node] of this._nodes) {
      const dx = node.position.x - x;
      const dz = node.position.z - z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist <= radius) {
        toRemove.push(id);
      }
    }
    for (const id of toRemove) {
      this.removeNode(id);
    }
    if (toRemove.length > 0) {
    }
  }
  static getHuntApproachRouteViaNetwork(player, minStartDist = 80, maxStartDist = 250, maxHops = 8) {
    if (this._nodes.size === 0 || this._edges.size === 0) return null;
    let targetNode = null;
    let closestDist = Infinity;
    for (const [, node] of this._nodes) {
      if (node.edgeIds.length === 0) continue;
      const d = Vector3Utils.distance(player.location, node.position);
      if (d < closestDist) {
        closestDist = d;
        targetNode = node;
      }
    }
    if (!targetNode) return null;
    const distMap = /* @__PURE__ */ new Map([[targetNode.id, 0]]);
    const prevMap = /* @__PURE__ */ new Map();
    const pq = [{ nodeId: targetNode.id, cost: 0 }];
    while (pq.length > 0) {
      let minIdx = 0;
      for (let i = 1; i < pq.length; i++) {
        if (pq[i].cost < pq[minIdx].cost) minIdx = i;
      }
      const { nodeId, cost } = pq[minIdx];
      pq.splice(minIdx, 1);
      if (cost > (distMap.get(nodeId) ?? Infinity)) continue;
      const node = this._nodes.get(nodeId);
      if (!node) continue;
      for (const edgeId of node.edgeIds) {
        const edge = this._edges.get(edgeId);
        if (!edge || !edge.isValid) continue;
        const neighborId = edge.fromNodeId === nodeId ? edge.toNodeId : edge.fromNodeId;
        const newCost = cost + edge.length;
        if (newCost < (distMap.get(neighborId) ?? Infinity)) {
          distMap.set(neighborId, newCost);
          prevMap.set(neighborId, {
            edgeId,
            reversed: edge.fromNodeId === nodeId
          });
          pq.push({ nodeId: neighborId, cost: newCost });
        }
      }
    }
    let bestStartId = null;
    let bestPlayerDist = 0;
    for (const [nodeId] of distMap) {
      if (nodeId === targetNode.id) continue;
      const node = this._nodes.get(nodeId);
      if (!node) continue;
      const playerDist = Vector3Utils.distance(player.location, node.position);
      if (playerDist < minStartDist || playerDist > maxStartDist) continue;
      if (playerDist > bestPlayerDist) {
        bestPlayerDist = playerDist;
        bestStartId = nodeId;
      }
    }
    if (bestStartId === null) return null;
    const routeEdges = [];
    const nodeSequence = [bestStartId];
    let currentId = bestStartId;
    for (let hop = 0; hop < maxHops && currentId !== targetNode.id; hop++) {
      const step = prevMap.get(currentId);
      if (!step) break;
      const edge = this._edges.get(step.edgeId);
      if (!edge) break;
      routeEdges.push({ edge, reversed: step.reversed });
      currentId = step.reversed ? edge.fromNodeId : edge.toNodeId;
      nodeSequence.push(currentId);
    }
    if (routeEdges.length === 0) return null;
    if (currentId !== targetNode.id) return null;
    let routeSurfaceY = Infinity;
    for (const nodeId of nodeSequence) {
      const node = this._nodes.get(nodeId);
      if (node) routeSurfaceY = Math.min(routeSurfaceY, node.waterInfo.surfaceY);
    }
    return this.buildRouteSpline(routeEdges, nodeSequence, routeSurfaceY);
  }
  static seedHuntNode(player) {
    for (const [, node2] of this._nodes) {
      if (Vector3Utils.distance(player.location, node2.position) < 80) return;
    }
    if (this._nodes.size >= this._config.maxNodes) return;
    const gx = Math.round(player.location.x / 32) * 32;
    const gz = Math.round(player.location.z / 32) * 32;
    const key2 = `${gx},${gz}`;
    if (this._nodeLocationKeys.has(key2)) return;
    const dim = player.dimension;
    const px = Math.floor(player.location.x);
    const pz = Math.floor(player.location.z);
    const playerY = Math.floor(player.location.y);
    let surfaceY = playerY;
    let floorY = playerY;
    if (!dim.isChunkLoaded({ x: px, y: playerY, z: pz })) return;
    for (let y = playerY; y < playerY + 80; y++) {
      const block = safeGetBlock(dim, { x: px, y, z: pz });
      if (!block || !block.isLiquid && block.typeId !== MinecraftBlockTypes.Water) {
        surfaceY = y - 1;
        break;
      }
      surfaceY = y;
    }
    for (let y = playerY; y > playerY - 80; y--) {
      const block = safeGetBlock(dim, { x: px, y, z: pz });
      if (!block || !block.isLiquid && block.typeId !== MinecraftBlockTypes.Water) {
        floorY = y + 1;
        break;
      }
      floorY = y;
    }
    const depth = surfaceY - floorY;
    if (depth < this._config.minWaterDepth) return;
    const clearance = 9;
    const swimY = Math.min(
      floorY + Math.max(clearance, depth * 0.5),
      surfaceY - clearance
    );
    const node = {
      id: this._nextNodeId++,
      position: { x: player.location.x, y: swimY, z: player.location.z },
      waterInfo: { x: px, z: pz, surfaceY, floorY, depth, midpointY: floorY + depth / 2 },
      edgeIds: []
    };
    this._nodes.set(node.id, node);
    this._nodeLocationKeys.add(key2);
    this._saveDirty = true;
    let nearestNode = null;
    let nearestDist = Infinity;
    for (const [, n] of this._nodes) {
      if (n.id === node.id) continue;
      const d = Vector3Utils.distance(player.location, n.position);
      if (d < nearestDist) {
        nearestDist = d;
        nearestNode = n;
      }
    }
    if (nearestNode) {
      const connKey = this.connectionKey(nearestNode.id, node.id);
      if (!this._attemptedConnections.has(connKey)) {
        this._attemptedConnections.add(connKey);
        this._connectionQueue.unshift({ fromNodeId: nearestNode.id, toNodeId: node.id });
      }
    }
  }
  static placeHuntBreadcrumb(player) {
    if (this._nodes.size >= this._config.maxNodes) return;
    const px = Math.floor(player.location.x);
    const pz = Math.floor(player.location.z);
    const exactKey = `${px},${pz}`;
    if (this._nodeLocationKeys.has(exactKey)) return;
    for (const [, node2] of this._nodes) {
      if (Vector3Utils.distance(player.location, node2.position) < 16) return;
    }
    const dim = player.dimension;
    const playerY = Math.floor(player.location.y);
    let surfaceY = playerY;
    let floorY = playerY;
    if (!dim.isChunkLoaded({ x: px, y: playerY, z: pz })) return;
    for (let y = playerY; y < playerY + 80; y++) {
      const block = safeGetBlock(dim, { x: px, y, z: pz });
      if (!block || !block.isLiquid && block.typeId !== MinecraftBlockTypes.Water) {
        surfaceY = y - 1;
        break;
      }
      surfaceY = y;
    }
    for (let y = playerY; y > playerY - 80; y--) {
      const block = safeGetBlock(dim, { x: px, y, z: pz });
      if (!block || !block.isLiquid && block.typeId !== MinecraftBlockTypes.Water) {
        floorY = y + 1;
        break;
      }
      floorY = y;
    }
    const depth = surfaceY - floorY;
    if (depth < this._config.minWaterDepth) return;
    const clearance = 9;
    const swimYMin = floorY + clearance;
    const swimYMax = surfaceY - clearance;
    if (swimYMin > swimYMax) return;
    let nodeY;
    if (player.location.y >= surfaceY - 5) {
      nodeY = Math.max(surfaceY - 7, swimYMin);
    } else {
      nodeY = Math.max(swimYMin, Math.min(swimYMax, player.location.y));
    }
    const node = {
      id: this._nextNodeId++,
      position: { x: player.location.x, y: nodeY, z: player.location.z },
      waterInfo: { x: px, z: pz, surfaceY, floorY, depth, midpointY: floorY + depth / 2 },
      edgeIds: []
    };
    this._nodes.set(node.id, node);
    this._nodeLocationKeys.add(exactKey);
    this._saveDirty = true;
    let nearestNode = null;
    let nearestDist = Infinity;
    for (const [, n] of this._nodes) {
      if (n.id === node.id) continue;
      const d = Vector3Utils.distance(node.position, n.position);
      if (d < nearestDist) {
        nearestDist = d;
        nearestNode = n;
      }
    }
    if (nearestNode) {
      const connKey = this.connectionKey(nearestNode.id, node.id);
      if (!this._attemptedConnections.has(connKey)) {
        this._attemptedConnections.add(connKey);
        this._connectionQueue.unshift({ fromNodeId: nearestNode.id, toNodeId: node.id });
      }
    }
    if (this._lastBreadcrumbNodeId !== null) {
      const prevNode = this._nodes.get(this._lastBreadcrumbNodeId);
      if (prevNode) {
        const dist = Vector3Utils.distance(prevNode.position, node.position);
        if (dist <= this._config.maxConnectionDistance) {
          const connKey = this.connectionKey(this._lastBreadcrumbNodeId, node.id);
          if (!this._attemptedConnections.has(connKey)) {
            this._attemptedConnections.add(connKey);
            this._connectionQueue.unshift({ fromNodeId: this._lastBreadcrumbNodeId, toNodeId: node.id });
          }
        }
      }
    }
    this._lastBreadcrumbNodeId = node.id;
  }
  static getHuntApproachRoute(player, minStartDist = 80, maxStartDist = 250) {
    if (this._nodes.size === 0 || this._edges.size === 0) return null;
    const candidates = [];
    for (const [, node] of this._nodes) {
      if (node.edgeIds.length === 0) continue;
      const dist = Vector3Utils.distance(player.location, node.position);
      if (dist < minStartDist || dist > maxStartDist) continue;
      candidates.push({ node, dist });
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.dist - a.dist);
    const topCount = Math.min(3, candidates.length);
    const startNode = candidates[Math.floor(Math.random() * topCount)].node;
    const maxHops = 6;
    const visitedNodes = /* @__PURE__ */ new Set([startNode.id]);
    const routeEdges = [];
    let currentNode = startNode;
    for (let hop = 0; hop < maxHops; hop++) {
      let bestCandidate = null;
      for (const edgeId of currentNode.edgeIds) {
        const edge = this._edges.get(edgeId);
        if (!edge || !edge.isValid) continue;
        const otherNodeId = edge.fromNodeId === currentNode.id ? edge.toNodeId : edge.fromNodeId;
        if (visitedNodes.has(otherNodeId)) continue;
        const otherNode = this._nodes.get(otherNodeId);
        if (!otherNode) continue;
        const distToPlayer = Vector3Utils.distance(player.location, otherNode.position);
        const reversed = edge.fromNodeId !== currentNode.id;
        if (!bestCandidate || distToPlayer < bestCandidate.distToPlayer) {
          bestCandidate = { edge, otherNode, reversed, distToPlayer };
        }
      }
      if (!bestCandidate) break;
      routeEdges.push({ edge: bestCandidate.edge, reversed: bestCandidate.reversed });
      visitedNodes.add(bestCandidate.otherNode.id);
      currentNode = bestCandidate.otherNode;
    }
    if (routeEdges.length === 0) return null;
    let routeSurfaceY = Infinity;
    for (const nodeId of visitedNodes) {
      const node = this._nodes.get(nodeId);
      if (node) routeSurfaceY = Math.min(routeSurfaceY, node.waterInfo.surfaceY);
    }
    return this.buildRouteSpline(routeEdges, [...visitedNodes], routeSurfaceY);
  }
  static getHuntContinuationRoute(fromPos, player) {
    if (this._nodes.size === 0 || this._edges.size === 0) return null;
    let startNode = null;
    let closestDist = Infinity;
    for (const [, node] of this._nodes) {
      if (node.edgeIds.length === 0) continue;
      const d = Vector3Utils.distance(fromPos, node.position);
      if (d < closestDist) {
        closestDist = d;
        startNode = node;
      }
    }
    if (!startNode) return null;
    const maxHops = 6;
    const visitedNodes = /* @__PURE__ */ new Set([startNode.id]);
    const routeEdges = [];
    let currentNode = startNode;
    for (let hop = 0; hop < maxHops; hop++) {
      let bestCandidate = null;
      for (const edgeId of currentNode.edgeIds) {
        const edge = this._edges.get(edgeId);
        if (!edge || !edge.isValid) continue;
        const otherNodeId = edge.fromNodeId === currentNode.id ? edge.toNodeId : edge.fromNodeId;
        if (visitedNodes.has(otherNodeId)) continue;
        const otherNode = this._nodes.get(otherNodeId);
        if (!otherNode) continue;
        const distToPlayer = Vector3Utils.distance(player.location, otherNode.position);
        const reversed = edge.fromNodeId !== currentNode.id;
        if (!bestCandidate || distToPlayer < bestCandidate.distToPlayer) {
          bestCandidate = { edge, otherNode, reversed, distToPlayer };
        }
      }
      if (!bestCandidate) break;
      routeEdges.push({ edge: bestCandidate.edge, reversed: bestCandidate.reversed });
      visitedNodes.add(bestCandidate.otherNode.id);
      currentNode = bestCandidate.otherNode;
    }
    if (routeEdges.length === 0) return null;
    const startDist = Vector3Utils.distance(player.location, startNode.position);
    const endDist = Vector3Utils.distance(player.location, currentNode.position);
    if (endDist >= startDist) return null;
    let routeSurfaceY = Infinity;
    for (const nodeId of visitedNodes) {
      const node = this._nodes.get(nodeId);
      if (node) routeSurfaceY = Math.min(routeSurfaceY, node.waterInfo.surfaceY);
    }
    return this.buildRouteSpline(routeEdges, [...visitedNodes], routeSurfaceY);
  }
  static getRouteForHaunt(player, minDist = 128, maxDist = 250, options) {
    if (this._nodes.size === 0 || this._edges.size === 0) return null;
    const playerYaw = player.getRotation().y;
    const playerYawRad = playerYaw * (Math.PI / 180);
    const coneLimitRad = 60 * (Math.PI / 180);
    const candidates = [];
    for (const [, node] of this._nodes) {
      if (node.edgeIds.length === 0) continue;
      const dist = Vector3Utils.distance(player.location, node.position);
      if (dist < minDist || dist > maxDist) continue;
      const dx = node.position.x - player.location.x;
      const dz = node.position.z - player.location.z;
      const angleToNode = Math.atan2(-dx, dz);
      let angleDiff = Math.abs(angleToNode - playerYawRad);
      if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
      candidates.push({ node, dist, angleDiff });
    }
    if (candidates.length === 0) return null;
    const inCone = candidates.filter((c) => c.angleDiff < coneLimitRad);
    const pool = inCone.length > 0 ? inCone : candidates;
    pool.sort((a, b) => b.dist - a.dist);
    const topCount = Math.min(3, pool.length);
    const startChoice = pool[Math.floor(Math.random() * topCount)];
    const startNode = startChoice.node;
    const hopCount = this._config.minRouteHops + Math.floor(Math.random() * (this._config.maxRouteHops - this._config.minRouteHops + 1));
    const visitedNodes = /* @__PURE__ */ new Set([startNode.id]);
    const routeEdges = [];
    let currentNode = startNode;
    let prevNode = null;
    for (let hop = 0; hop < hopCount; hop++) {
      const travelDx = prevNode ? currentNode.position.x - prevNode.position.x : 0;
      const travelDz = prevNode ? currentNode.position.z - prevNode.position.z : 0;
      const hasTravelDir = prevNode !== null;
      const edgeCandidates = [];
      for (const edgeId of currentNode.edgeIds) {
        const edge = this._edges.get(edgeId);
        if (!edge || !edge.isValid) continue;
        const otherNodeId = edge.fromNodeId === currentNode.id ? edge.toNodeId : edge.fromNodeId;
        if (visitedNodes.has(otherNodeId)) continue;
        const otherNode = this._nodes.get(otherNodeId);
        if (!otherNode) continue;
        if (hasTravelDir) {
          const newDx = otherNode.position.x - currentNode.position.x;
          const newDz = otherNode.position.z - currentNode.position.z;
          const travelMag = Math.sqrt(travelDx * travelDx + travelDz * travelDz);
          const newMag = Math.sqrt(newDx * newDx + newDz * newDz);
          if (travelMag > 0 && newMag > 0) {
            const dot = (travelDx * newDx + travelDz * newDz) / (travelMag * newMag);
            if (dot < 0) continue;
          }
        }
        let score = 1;
        if (options?.biasTowardPlayer) {
          const edgeDir = Vector3Utils.subtract(otherNode.position, currentNode.position);
          const toPlayer = Vector3Utils.subtract(player.location, currentNode.position);
          const edgeDirNorm = normalizeVector3(edgeDir);
          const toPlayerNorm = normalizeVector3(toPlayer);
          const dot = edgeDirNorm.x * toPlayerNorm.x + edgeDirNorm.z * toPlayerNorm.z;
          score = 0.2 + (dot + 1) * 0.4;
        }
        const reversed = edge.fromNodeId !== currentNode.id;
        edgeCandidates.push({ edge, otherNode, score, reversed });
      }
      if (edgeCandidates.length === 0) break;
      const totalScore = edgeCandidates.reduce((sum, c) => sum + c.score, 0);
      let roll = Math.random() * totalScore;
      let chosen = edgeCandidates[0];
      for (const candidate of edgeCandidates) {
        roll -= candidate.score;
        if (roll <= 0) {
          chosen = candidate;
          break;
        }
      }
      prevNode = currentNode;
      routeEdges.push({ edge: chosen.edge, reversed: chosen.reversed });
      visitedNodes.add(chosen.otherNode.id);
      currentNode = chosen.otherNode;
    }
    if (routeEdges.length === 0) return null;
    let routeSurfaceY = Infinity;
    for (const nodeId of visitedNodes) {
      const node = this._nodes.get(nodeId);
      if (node) {
        routeSurfaceY = Math.min(routeSurfaceY, node.waterInfo.surfaceY);
      }
    }
    return this.buildRouteSpline(routeEdges, [...visitedNodes], routeSurfaceY);
  }
  static buildRouteSpline(routeEdges, nodeSequence, surfaceY) {
    const allWaypoints = [];
    for (let i = 0; i < routeEdges.length; i++) {
      const { edge, reversed } = routeEdges[i];
      let waypoints = [...edge.waypoints];
      if (reversed) {
        waypoints.reverse();
      }
      if (i > 0 && allWaypoints.length > 0) {
        const lastWp = allWaypoints[allWaypoints.length - 1];
        const firstWp = waypoints[0];
        if (Vector3Utils.distance(lastWp, firstWp) < 15) {
          waypoints = waypoints.slice(1);
        }
      }
      allWaypoints.push(...waypoints);
    }
    if (allWaypoints.length < 2) return null;
    const controlPoints = [];
    const tangentExtension = 30;
    const startDir = Vector3Utils.subtract(allWaypoints[1], allWaypoints[0]);
    const startNorm = normalizeVector3(startDir);
    controlPoints.push({
      x: allWaypoints[0].x - startNorm.x * tangentExtension,
      y: allWaypoints[0].y - startNorm.y * tangentExtension,
      z: allWaypoints[0].z - startNorm.z * tangentExtension
    });
    for (const wp of allWaypoints) {
      controlPoints.push(wp);
    }
    const endDir = Vector3Utils.subtract(
      allWaypoints[allWaypoints.length - 1],
      allWaypoints[allWaypoints.length - 2]
    );
    const endNorm = normalizeVector3(endDir);
    controlPoints.push({
      x: allWaypoints[allWaypoints.length - 1].x + endNorm.x * tangentExtension,
      y: allWaypoints[allWaypoints.length - 1].y + endNorm.y * tangentExtension,
      z: allWaypoints[allWaypoints.length - 1].z + endNorm.z * tangentExtension
    });
    try {
      const spline = new SplinePath({ controlPoints });
      return {
        spline,
        startPos: allWaypoints[0],
        endPos: allWaypoints[allWaypoints.length - 1],
        nodeSequence,
        surfaceY
      };
    } catch {
      return null;
    }
  }
  static loadCache() {
    try {
      const nodesRaw = world3.getDynamicProperty(PROP_NETWORK_NODES);
      const edgesRaw = world3.getDynamicProperty(PROP_NETWORK_EDGES);
      if (!nodesRaw) return;
      const nodesData = JSON.parse(nodesRaw);
      if (nodesData.v !== 1) return;
      for (const n of nodesData.nodes) {
        const depth = n.w[2] - n.w[3];
        const node = {
          id: n.i,
          position: { x: n.p[0], y: n.p[1], z: n.p[2] },
          waterInfo: {
            x: n.w[0],
            z: n.w[1],
            surfaceY: n.w[2],
            floorY: n.w[3],
            depth,
            midpointY: n.w[3] + depth / 2
          },
          edgeIds: [...n.e]
        };
        this._nodes.set(node.id, node);
        this._nodeLocationKeys.add(`${node.waterInfo.x},${node.waterInfo.z}`);
      }
      this._nextNodeId = nodesData.nid;
      this._nextEdgeId = nodesData.eid;
      if (edgesRaw) {
        const edgesData = JSON.parse(edgesRaw);
        if (edgesData.v === 1) {
          for (const e of edgesData.edges) {
            if (!this._nodes.has(e.f) || !this._nodes.has(e.t)) continue;
            const edge = {
              id: e.i,
              fromNodeId: e.f,
              toNodeId: e.t,
              waypoints: e.w.map((wp) => ({ x: wp[0], y: wp[1], z: wp[2] })),
              length: e.l,
              isValid: true
            };
            this._edges.set(edge.id, edge);
            this._attemptedConnections.add(this.connectionKey(e.f, e.t));
          }
        }
      }
      for (const [, node] of this._nodes) {
        node.edgeIds = node.edgeIds.filter((eid) => this._edges.has(eid));
      }
      for (const [id] of this._nodes) {
        if (id >= this._nextNodeId) this._nextNodeId = id + 1;
      }
      for (const [id] of this._edges) {
        if (id >= this._nextEdgeId) this._nextEdgeId = id + 1;
      }
    } catch {
      this._nodes = /* @__PURE__ */ new Map();
      this._edges = /* @__PURE__ */ new Map();
      this._nodeLocationKeys = /* @__PURE__ */ new Set();
      this._attemptedConnections = /* @__PURE__ */ new Set();
      this._nextNodeId = 0;
      this._nextEdgeId = 0;
    }
  }
  static saveCache() {
    const nodes = [];
    for (const [, node] of this._nodes) {
      nodes.push({
        i: node.id,
        p: [Math.round(node.position.x), Math.round(node.position.y), Math.round(node.position.z)],
        w: [node.waterInfo.x, node.waterInfo.z, node.waterInfo.surfaceY, node.waterInfo.floorY],
        e: node.edgeIds
      });
    }
    const edges = [];
    for (const [, edge] of this._edges) {
      if (!edge.isValid) continue;
      edges.push({
        i: edge.id,
        f: edge.fromNodeId,
        t: edge.toNodeId,
        l: Math.round(edge.length),
        w: edge.waypoints.map((wp) => [Math.round(wp.x), Math.round(wp.y), Math.round(wp.z)])
      });
    }
    world3.setDynamicProperty(
      PROP_NETWORK_NODES,
      JSON.stringify({
        v: 1,
        nid: this._nextNodeId,
        eid: this._nextEdgeId,
        nodes
      })
    );
    world3.setDynamicProperty(PROP_NETWORK_EDGES, JSON.stringify({ v: 1, edges }));
    this._saveDirty = false;
  }
  static forceSave() {
    if (this._saveDirty) {
      this.saveCache();
    }
  }
  static connectionKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }
  static DEBUG_EDGE_SAMPLES = 10;
  static DEBUG_VISUALIZE_RADIUS = 300;
  static seedToColor(seed) {
    const hue = (seed * 0.618033988749895 % 1 + 1) % 1;
    const h = hue * 6;
    const x = 1 - Math.abs(h % 2 - 1);
    let r = 0, g = 0, b = 0;
    if (h < 1) {
      r = 1;
      g = x;
    } else if (h < 2) {
      r = x;
      g = 1;
    } else if (h < 3) {
      g = 1;
      b = x;
    } else if (h < 4) {
      g = x;
      b = 1;
    } else if (h < 5) {
      r = x;
      b = 1;
    } else {
      r = 1;
      b = x;
    }
    return { r, g, b };
  }
  static debugVisualize(player) {
    if (this._nodes.size === 0) return;
    const molang = new MolangVariableMap();
    molang.setFloat("variable.colour_r", 1);
    molang.setFloat("variable.colour_g", 1);
    molang.setFloat("variable.colour_b", 1);
    for (const [, node] of this._nodes) {
      const dist = Vector3Utils.distance(player.location, node.position);
      if (dist > this.DEBUG_VISUALIZE_RADIUS) continue;
      safeSpawnParticle(player.dimension, PARTICLE_DEBUG, node.position, molang);
      safeSpawnParticle(player.dimension, PARTICLE_DEBUG, { x: node.position.x, y: node.position.y + 1, z: node.position.z }, molang);
      safeSpawnParticle(player.dimension, PARTICLE_DEBUG, { x: node.position.x, y: node.position.y - 1, z: node.position.z }, molang);
    }
    for (const [, edge] of this._edges) {
      if (!edge.isValid) continue;
      const fromNode = this._nodes.get(edge.fromNodeId);
      const toNode = this._nodes.get(edge.toNodeId);
      if (!fromNode || !toNode) continue;
      const distToNearest = Math.min(
        Vector3Utils.distance(player.location, fromNode.position),
        Vector3Utils.distance(player.location, toNode.position)
      );
      if (distToNearest > this.DEBUG_VISUALIZE_RADIUS) continue;
      const color = this.seedToColor(edge.id);
      molang.setFloat("variable.colour_r", color.r);
      molang.setFloat("variable.colour_g", color.g);
      molang.setFloat("variable.colour_b", color.b);
      const waypoints = edge.waypoints;
      const step = Math.max(1, Math.floor(waypoints.length / this.DEBUG_EDGE_SAMPLES));
      for (let i = 0; i < waypoints.length; i += step) {
        safeSpawnParticle(player.dimension, PARTICLE_DEBUG, waypoints[i], molang);
      }
    }
  }
};

// data/modules/the_bloop/managers/bloop_activity_level.ts
import { world as world4 } from "@minecraft/server";
var BloopActivityFactors = class {
  static _timeInDeepOcean = /* @__PURE__ */ new Map();
  static _isRaining = false;
  static initializeWeatherTracking() {
    world4.afterEvents.weatherChange.subscribe((event) => {
      this._isRaining = event.newWeather === "Rain" || event.newWeather === "Thunder";
    });
  }
  static NEAR_OCEAN_RADIUS = 32;
  static NEAR_OCEAN_DIRS = [
    { x: 1, z: 0 },
    { x: -1, z: 0 },
    { x: 0, z: 1 },
    { x: 0, z: -1 }
  ];
  static isInOcean(player) {
    if (!player.dimension.isChunkLoaded(player.location)) return false;
    const biome = player.dimension.getBiome(player.location);
    return OCEAN_BIOMES.some((b) => biome.id.includes(b));
  }
  static isNearOcean(player) {
    for (const dir of this.NEAR_OCEAN_DIRS) {
      const probePos = {
        x: player.location.x + dir.x * this.NEAR_OCEAN_RADIUS,
        y: player.location.y,
        z: player.location.z + dir.z * this.NEAR_OCEAN_RADIUS
      };
      if (!player.dimension.isChunkLoaded(probePos)) continue;
      const biome = player.dimension.getBiome(probePos);
      if (OCEAN_BIOMES.some((b) => biome.id.includes(b))) return true;
    }
    return false;
  }
  static isInDeepOcean(player) {
    if (!player.dimension.isChunkLoaded(player.location)) return false;
    const biome = player.dimension.getBiome(player.location);
    return DEEP_OCEAN_BIOMES.some((b) => biome.id.includes(b));
  }
  static isNightTime() {
    const timeOfDay = world4.getTimeOfDay();
    return timeOfDay >= 13e3 && timeOfDay <= 23e3;
  }
  static isRaining() {
    return this._isRaining;
  }
  static updateTracking(player, deltaSeconds) {
    if (this.isInDeepOcean(player)) {
      const current = this._timeInDeepOcean.get(player.id) ?? 0;
      this._timeInDeepOcean.set(player.id, current + deltaSeconds);
    } else {
      this._timeInDeepOcean.set(player.id, 0);
    }
  }
  static getActivityLevel(player) {
    if (!this.isInOcean(player) && !this.isNearOcean(player)) {
      return "none" /* None */;
    }
    let score = 1;
    if (this.isNightTime()) score++;
    if (this._isRaining) score++;
    if (this.isInDeepOcean(player)) score++;
    const timeInDeep = this._timeInDeepOcean.get(player.id) ?? 0;
    if (timeInDeep >= 60) score++;
    if (score <= 1) return "low" /* Low */;
    if (score <= 3) return "medium" /* Medium */;
    return "high" /* High */;
  }
  static getAggressionDecayRate(level) {
    switch (level) {
      case "none" /* None */:
        return 5;
      // Rapid decay — left the ocean
      case "low" /* Low */:
        return 0.5;
      // Slow decay
      case "medium" /* Medium */:
        return 0.1;
      case "high" /* High */:
        return 0.05;
    }
  }
  static cleanupPlayer(playerId) {
    this._timeInDeepOcean.delete(playerId);
  }
  static reset() {
    this._timeInDeepOcean.clear();
    this._isRaining = false;
  }
};

// data/modules/the_bloop/bloop/bloop_state_machine/bloop_ctx.ts
var bloopCtx = {
  currentState: "standby" /* Standby */,
  currentAction: null,
  hasRevealedBloop: false,
  currentActivityLevel: "none" /* None */,
  fsmContext: { timeInState: 0, memory: {} },
  fadeOutTimer: 0,
  fadeOutStarted: false,
  FADE_OUT_TIME: 0.33,
  ROAR_DURATION: 5,
  diveStarted: false,
  diveTimer: 0,
  ROAR_DIVE_FADE_DELAY: 2,
  genericCooldownTimer: 0,
  GENERIC_COOLDOWN_HIGH_MIN: 30,
  GENERIC_COOLDOWN_HIGH_MAX: 60,
  GENERIC_COOLDOWN_MEDIUM_MIN: 60,
  GENERIC_COOLDOWN_MEDIUM_MAX: 120,
  GENERIC_COOLDOWN_LOW_MIN: 120,
  GENERIC_COOLDOWN_LOW_MAX: 240,
  GENERIC_COOLDOWN_NONE_MIN: 0,
  GENERIC_COOLDOWN_NONE_MAX: 0,
  isAggravatedDuringHaunt: false,
  hauntAggressionDamageTimer: 0,
  hauntAggressionShakeTimer: 0,
  roarPlayerTimers: /* @__PURE__ */ new Map(),
  retargetTo: null,
  preAggravationSplineSpeed: 0,
  HAUNT_AGGRESSION_RADIUS: 32,
  HAUNT_AGGRESSION_DAMAGE_INTERVAL: 0.5,
  HAUNT_AGGRESSION_SHAKE_INTERVAL: 0.8,
  HAUNT_AGGRAVATED_SPEED: 0.5,
  HAUNT_GAZE_AGGRESSION_RATE: 1,
  HAUNT_GAZE_CONE_DEG: 45,
  HAUNT_AGGRESSION_DAMAGE: 2,
  HAUNT_GAZE_AGGRESSION_ENABLED: true,
  DEEP_SEA_ANIMAL_KILL_AGGRESSION: 1,
  DEEP_OCEAN_AGGRESSION_RATE: 0.25,
  SUBMARINE_MOVING_AGGRESSION_RATE: 0.5,
  threatenPosition: null,
  threatenTargetPosition: null,
  threatenBoatEntity: null,
  threatenVillagerEntity: null,
  threatenVisible: false,
  threatenTimer: 0,
  threatenPreSpawnTimer: 0,
  THREATEN_DURATION: 45,
  threatenFogPlayers: [],
  THREATEN_FOG_ID: "mythicus_blp:bloop_fog",
  THREATEN_FOG_NAME: "bloop_threaten",
  THREATEN_FOG_RADIUS: 256,
  forcedThreatenState: null,
  threatenMirageFading: false,
  threatenPhase: "pre",
  threatenPhaseTimer: 0,
  threatenMirageFogTimer: 0,
  THREATEN_MIRAGE_FADE_RADIUS: 18,
  THREATEN_FADE_START_DELAY: 5,
  MIRAGE_FOG_FADE_DELAY: 3,
  MIRAGE_MOVE_SPEED: 4,
  MIRAGE_Y_ALIGN_SPEED: 8,
  mirageFade: 0,
  MIRAGE_FADE_DURATION: 0.33,
  threatenGrumbleSoundPlayed: false,
  threatenGrumbleSecondSoundPlayed: false,
  threatenGrumbleSecondSoundTimer: 0,
  threatenGrumbleFogTimer: 0,
  GRUMBLE_SOUND_DISTANCE: 64,
  GRUMBLE_FOG_FADE_DELAY: 4,
  enableAudioHaunt: true,
  huntEntity: null,
  huntSpawnPosition: null,
  huntTimer: 0,
  huntSpeedTier: -1,
  HUNT_DURATION: 66,
  huntFogPlayers: [],
  HUNT_FOG_ID: "mythicus_blp:bloop_fog",
  HUNT_FOG_NAME: "bloop_hunt",
  HUNT_FOG_RADIUS: 256,
  huntBlockBreaker: null,
  PRE_SPAWN_DELAY: 3,
  huntPreSpawnTimer: 0,
  huntEntitySpawned: false,
  huntFade: 0,
  huntFading: false,
  HUNT_FADE_DURATION: 0.33,
  huntRepositionCooldown: 0,
  HUNT_REPOSITION_COOLDOWN: 15,
  HUNT_REPOSITION_THRESHOLD: 80,
  HUNT_REPOSITION_OFFSET: 48,
  HUNT_MIN_WATER_DEPTH: 8,
  HUNT_ENTITY_YAW_SPEED: 360,
  HUNT_Y_IMPULSE_STRENGTH: 0.06,
  forceCinematicHunt: false,
  cinematicHuntCenter: null,
  cinematicHuntTimer: 0,
  cinematicHuntStruck: false,
  cinematicHuntVisible: false,
  cinematicHuntCameraActive: false,
  cinematicHuntCapturedPlayers: [],
  enableCinematicHunt: true,
  villageDemolishSelected: null,
  villageDemolishExitPoint: null,
  enableVillageDemolish: true,
  enableVillagerBoat: true,
  VILLAGE_APPROACH_DIST: 64,
  VILLAGE_DEMOLISH_SPHERE_RADIUS: 13,
  VILLAGE_DEMOLISH_MAX_ANGLE_TRIES: 10,
  VILLAGE_SEARCH_RADIUS: 256,
  VILLAGE_DEMOLISH_SURFACE_Y: 62,
  VILLAGE_DEMOLISH_BLOOP_Y_OFFSET: -2,
  VILLAGE_DEMOLISH_ROAR_DURATION: 5,
  VILLAGE_DEMOLISH_MIN_SPEED: 0.15,
  VILLAGE_DEMOLISH_PEAK_SPEED: 1.25,
  VILLAGE_DEMOLISH_SURGE_PEAK: 0.3,
  VILLAGE_DEMOLISH_HOLD_END: 0.45,
  VILLAGE_DEMOLISH_SECOND_SPLASH_DELAY: 2,
  config: {
    hauntToThreatenThreshold: 40,
    threatenToHuntThreshold: 80,
    hauntDistance: 208,
    huntDistance: 40
  }
};

// data/modules/the_bloop/bloop/bloop_state_machine/index.ts
import { world as world27 } from "@minecraft/server";

// data/modules/player/fogs.ts
import { GraphicsMode, world as world6 } from "@minecraft/server";

// data/lib/fog_manager.ts
import { system as system4, world as world5 } from "@minecraft/server";
var FogManager = class {
  constructor(fogRegistry) {
    this.fogRegistry = fogRegistry;
  }
  rules = [];
  rulesDirty = false;
  debug = false;
  register(rule) {
    this.rules.push(rule);
    this.rulesDirty = true;
  }
  sortRulesIfNeeded() {
    if (!this.rulesDirty) return;
    this.rules.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    this.rulesDirty = false;
  }
  updatePlayer(player) {
    if (!isValidLocation(player.location, player.dimension)) return;
    this.sortRulesIfNeeded();
    const matched = this.rules.find((rule) => rule.condition(player));
    const current = this.fogRegistry.getCurrentFog(player);
    if (matched && current && current.name === matched.name && current.id === matched.getFogId(player)) {
      return;
    }
    for (const rule of this.rules) {
      this.fogRegistry.removeFog(player, rule.name);
    }
    if (matched) {
      this.fogRegistry.applyFog(
        player,
        matched.getFogId(player),
        matched.name
      );
    }
  }
  resetPlayer(player) {
    if (!player.isValid) return;
    for (const rule of this.rules) {
      player.runCommand(`fog @s pop ${rule.name}`);
    }
    this.fogRegistry.cleanupPlayer(player.id);
  }
  start(interval = 20) {
    world5.afterEvents.playerSpawn.subscribe((event) => {
      this.resetPlayer(event.player);
    });
    system4.runInterval(() => {
      for (const player of world5.getPlayers()) {
        this.updatePlayer(player);
      }
    }, interval);
  }
};

// data/lib/fogs.ts
var FogRegistry = class {
  // Maps player ID -> (user-provided name -> fog identifier)
  storage = /* @__PURE__ */ new Map();
  getPlayerFogs(player) {
    const id = player.id;
    if (!this.storage.has(id)) {
      this.storage.set(id, /* @__PURE__ */ new Map());
    }
    return this.storage.get(id);
  }
  applyFog(player, fogId, name) {
    if (!player.isValid) return;
    const fogs = this.getPlayerFogs(player);
    if (fogs.get(name) === fogId) return;
    if (fogs.has(name)) {
      this.removeFog(player, name);
    }
    player.runCommand(`fog @s push ${fogId} ${name}`);
    fogs.set(name, fogId);
  }
  removeFog(player, name) {
    const fogs = this.getPlayerFogs(player);
    if (!fogs.has(name)) {
      return false;
    }
    if (player.isValid) {
      player.runCommand(`fog @s pop ${name}`);
    }
    fogs.delete(name);
    if (fogs.size === 0) {
      this.storage.delete(player.id);
    }
    return true;
  }
  clearAllFogs(player) {
    const fogs = this.storage.get(player.id);
    if (!fogs) return;
    if (player.isValid) {
      for (const name of fogs.keys()) {
        player.runCommand(`fog @s pop ${name}`);
      }
    }
    this.storage.delete(player.id);
  }
  hasFog(player, name) {
    return this.storage.get(player.id)?.has(name) ?? false;
  }
  getActiveFogId(player, name) {
    return this.storage.get(player.id)?.get(name);
  }
  getCurrentFog(player) {
    const fogs = this.getPlayerFogs(player);
    const firstEntry = fogs.entries().next().value;
    if (!firstEntry) return void 0;
    const [name, id] = firstEntry;
    return { id, name };
  }
  cleanupPlayer(playerId) {
    this.storage.delete(playerId);
  }
};

// data/modules/player/fogs.ts
var addonFogs = new FogRegistry();
var fogManager = new FogManager(addonFogs);
function resolveFogVariant(player, base) {
  const isVV = player.graphicsMode === GraphicsMode.Deferred;
  return isVV ? `mythicus_blp:${base}_vv` : `mythicus_blp:${base}`;
}
function isDeepOcean(player) {
  if (!isValidLocation(player.location, player.dimension)) return false;
  const biome = player.dimension.getBiome({
    x: player.location.x,
    y: 62,
    z: player.location.z
  });
  return biome.id === "mythicus_blp:deep_ocean";
}
fogManager.register({
  name: "deep_ocean_top",
  priority: 1,
  condition: (p) => isDeepOcean(p) && p.location.y >= 40,
  getFogId: (p) => resolveFogVariant(p, "deep_ocean_top")
});
fogManager.register({
  name: "deep_ocean_middle",
  priority: 1,
  condition: (p) => isDeepOcean(p) && p.location.y < 40 && p.location.y > 0,
  getFogId: (p) => resolveFogVariant(p, "deep_ocean_middle")
});
fogManager.register({
  name: "deep_ocean_bottom",
  priority: 1,
  condition: (p) => isDeepOcean(p) && p.location.y <= 0 && p.location.y > -40,
  getFogId: (p) => resolveFogVariant(p, "deep_ocean_bottom")
});
fogManager.register({
  name: "deep_ocean_abyss",
  priority: 1,
  condition: (p) => isDeepOcean(p) && p.location.y <= -40,
  getFogId: (p) => resolveFogVariant(p, "deep_ocean_abyss")
});
fogManager.register({
  name: "submarine_fog",
  priority: 2,
  condition: (p) => p.hasTag("mythicus_blp:in_submarine"),
  getFogId: (p) => resolveFogVariant(p, "submarine_fog")
});
fogManager.register({
  name: "bloop_cinematic",
  priority: 3,
  condition: (p) => p.hasTag("mythicus_blp:cinematic_fog") && p.dimension.id == MinecraftDimensionTypes.Overworld,
  getFogId: (p) => resolveFogVariant(p, "bloop_cinematic_fog")
});
fogManager.register({
  name: "bloop_fog",
  priority: 3,
  condition: (p) => p.hasTag("mythicus_blp:bloop_fog") && p.dimension.id == MinecraftDimensionTypes.Overworld,
  getFogId: (p) => resolveFogVariant(p, "bloop_fog")
});
fogManager.register({
  name: "bloop_villager_fog",
  priority: 3,
  condition: (p) => p.hasTag("mythicus_blp:bloop_villager_fog") && p.dimension.id == MinecraftDimensionTypes.Overworld,
  getFogId: (p) => resolveFogVariant(p, "bloop_villager_fog")
});
fogManager.register({
  name: "dungeon_fog",
  priority: 3,
  condition: (p) => p.dimension.id == DIMENSION_BLOOP_CORE && p.hasTag("mythicus_blp:in_dungeon"),
  getFogId: (p) => resolveFogVariant(p, "bloop_dungeon_fog")
});
fogManager.start(20);
var ORPHANABLE_FOG_TAGS = [
  "mythicus_blp:bloop_fog",
  "mythicus_blp:bloop_villager_fog",
  "mythicus_blp:cinematic_fog"
];
world6.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (!initialSpawn || !player.isValid) return;
  for (const tag2 of ORPHANABLE_FOG_TAGS) {
    if (player.hasTag(tag2)) player.removeTag(tag2);
  }
  player.runCommand("camera @s clear");
});

// data/lib/finite_state_machine.ts
var FiniteStateMachine = class {
  states = /* @__PURE__ */ new Map();
  globalState;
  getState(name) {
    return this.states.get(name);
  }
  registerState(name, state) {
    this.states.set(name, state);
  }
  setGlobalState(state) {
    this.globalState = state;
  }
  updateEntity(entity) {
    if (!entity.isValid) return;
    const stateName = entity.getDynamicProperty("fsm_state");
    if (!stateName) return;
    const state = this.states.get(stateName);
    if (!state) return;
    const context = getContext(entity);
    context.timeInState++;
    this.globalState?.onUpdate(entity, context, this);
    if (!entity.isValid) return;
    state.onUpdate?.(entity, context);
    if (!entity.isValid) return;
    if (state.Timeline) {
      for (const entry2 of state.Timeline) {
        if (context.timeInState === entry2.time) {
          entry2.action(entity, context);
          if (!entity.isValid) return;
        }
      }
    }
    if (state.transitions) {
      for (const transition of state.transitions) {
        if (transition.condition(entity, context)) {
          this.transition(entity, stateName, transition.to);
          return;
        }
      }
    }
    if (entity.isValid) setContext(entity, context);
  }
  transition(entity, from, to) {
    const fromState = this.getState(from);
    const toState = this.getState(to);
    const context = getContext(entity);
    fromState?.onExit?.(entity, context);
    entity.setDynamicProperty("fsm_state", to);
    context.timeInState = 0;
    toState?.onEnter?.(entity, context);
    setContext(entity, context);
  }
};
function setContext(entity, context) {
  entity.setDynamicProperty("fsm_context", JSON.stringify(context));
}
function getContext(entity) {
  const raw = entity.getDynamicProperty("fsm_context");
  if (typeof raw !== "string") {
    return { timeInState: 0, memory: {} };
  }
  try {
    return JSON.parse(raw);
  } catch {
    return { timeInState: 0, memory: {} };
  }
}

// data/modules/the_bloop/managers/bloop_aggression_factors.ts
import { EntityComponentTypes } from "@minecraft/server";
var BloopAggressionFactors = class _BloopAggressionFactors {
  static isUnderwater(player) {
    const headPos = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y + 1.62),
      z: Math.floor(player.location.z)
    };
    const block = safeGetBlock(player.dimension, headPos);
    return block?.typeId === MinecraftBlockTypes.Water || block?.isLiquid === true;
  }
  static isOnBoat(player) {
    const vehicle = player.getComponent(EntityComponentTypes.Riding)?.entityRidingOn;
    if (!vehicle) return false;
    return vehicle.typeId.includes("boat") && !vehicle.typeId.includes("submarine");
  }
  static isInSubmarine(player) {
    const vehicle = player.getComponent(EntityComponentTypes.Riding)?.entityRidingOn;
    return vehicle?.typeId.includes("submarine") ?? false;
  }
  static isOnNautilus(player) {
    const vehicle = player.getComponent(EntityComponentTypes.Riding)?.entityRidingOn;
    return vehicle?.typeId.includes("nautilus") ?? false;
  }
  static isSwimming(player) {
    return this.isUnderwater(player) && !this.isOnBoat(player) && !this.isInSubmarine(player) && !this.isOnNautilus(player);
  }
  static isUsingUnderwaterLight(player) {
    if (!this.isUnderwater(player)) return false;
    const container = player.getComponent(EntityComponentTypes.Inventory)?.container;
    if (!container) return false;
    const heldItem = container.getItem(player.selectedSlotIndex);
    if (!heldItem) return false;
    const lightSources = [
      "torch",
      "lantern",
      "glowstone",
      "minecraft:sea_lantern",
      "glow",
      "candle",
      "shroomlight",
      "froglight"
    ];
    return lightSources.some((light) => heldItem.typeId.includes(light));
  }
  static isNearOceanSurface(player) {
    const atSurface = player.location.y >= 56;
    return atSurface && (player.isInWater || _BloopAggressionFactors.isOnBoat(player));
  }
  static isInCultistVillage(player) {
    const tags = player.getTags();
    return tags.some((tag2) => tag2.includes("cultist_village") || tag2.includes("in_cultist"));
  }
};

// data/modules/the_bloop/bloop/the_bloop.ts
import { system as system5, world as world7 } from "@minecraft/server";
var ENTITY_LOOK_THRESHOLD = Math.SQRT2 / 2;
var PLAYER_EYE_HEIGHT = 1.62;
var ENTITY_BEHIND_OFFSET = 0.5;
var TheBloop = class {
  static _position = { x: 0, y: 10, z: 0 };
  static _aggression = 0;
  static _isHunting = false;
  static _targetPlayerId = null;
  static _lastSeenTime = 0;
  static _isSpawned = false;
  static _entities = /* @__PURE__ */ new Map();
  static _entityBlockBreaker = null;
  static _fadeDuration = 0.7;
  static _debugMode = false;
  static _debugDistance = 50;
  static _debugFadeCycleTime = 3;
  static _debugFadeTimer = 0;
  static _activeSpline = null;
  static _splineProgress = 0;
  static _useSplineMovement = false;
  static _splineSpeed = 0.25;
  static _surfaceY = null;
  static _emergeTime = 2;
  static _submergeTime = 3;
  static _prevTickYaw = 0;
  static _yawSpeedLastTick = -1;
  static _prevTickPitch = 0;
  static _facePlayerOverride = null;
  static _isVisible = false;
  static _isAttacking = false;
  static _isBreaching = false;
  static _breachTime = 0;
  static _fade = 0;
  static _visibilityState = "invisible";
  static _splinePhase = "none";
  static _splinePhaseTimer = 0;
  static _stateTime = 0;
  static _bloopMode = "none";
  static _pitch = 0;
  static _yaw = 0;
  static _yawSpeed = 0;
  static _pitchSpeed = 0;
  static get position() {
    return { ...this._position };
  }
  static set position(value) {
    this._position = { ...value };
  }
  static get aggression() {
    return this._aggression;
  }
  static set aggression(value) {
    this._aggression = Math.max(0, Math.min(100, value));
    world7.setDynamicProperty(PROP_BLOOP_AGGRESSION, this._aggression);
  }
  static get isHunting() {
    return this._isHunting;
  }
  static get targetPlayerId() {
    return this._targetPlayerId;
  }
  static setTargetPlayerId(id) {
    this._targetPlayerId = id;
  }
  static get lastSeenTime() {
    return this._lastSeenTime;
  }
  static get isSpawned() {
    return this._isSpawned;
  }
  static set isSpawned(value) {
    this._isSpawned = value;
  }
  static get entity() {
    if (!this._targetPlayerId) return null;
    return this._entities.get(this._targetPlayerId) ?? null;
  }
  static entityForPlayer(playerId) {
    return this._entities.get(playerId);
  }
  static get entityId() {
    return this.entity?.id ?? null;
  }
  static get entityBlockBreaker() {
    return this._entityBlockBreaker;
  }
  static set entityBlockBreaker(value) {
    this._entityBlockBreaker = value;
  }
  static get isVisible() {
    return this._isVisible;
  }
  static set isVisible(value) {
    const wasVisible = this._isVisible;
    this._isVisible = value;
    if (value && !wasVisible) {
      this._visibilityState = "fade_in";
      this.syncVisibilityState();
    } else if (!value && wasVisible) {
      this._visibilityState = "invisible";
      this.syncVisibilityState();
    }
    this.syncVisibility();
  }
  static get isAttacking() {
    return this._isAttacking;
  }
  static set isAttacking(value) {
    this._isAttacking = value;
    this.syncIsAttacking();
  }
  static get fade() {
    return this._fade;
  }
  static get fadeDuration() {
    return this._fadeDuration;
  }
  static set fadeDuration(value) {
    this._fadeDuration = Math.max(0.1, value);
  }
  static get visibilityState() {
    return this._visibilityState;
  }
  static get debugMode() {
    return this._debugMode;
  }
  static set debugMode(value) {
    this._debugMode = value;
    if (value) {
      this._debugFadeTimer = 0;
      this._visibilityState = "invisible";
      this.syncVisibilityState();
    }
  }
  static get debugDistance() {
    return this._debugDistance;
  }
  static set debugDistance(value) {
    this._debugDistance = Math.max(5, value);
  }
  static get debugFadeCycleTime() {
    return this._debugFadeCycleTime;
  }
  static set debugFadeCycleTime(value) {
    this._debugFadeCycleTime = Math.max(0.5, value);
  }
  static startFadeOut() {
    this._visibilityState = "fade_out";
    this.syncVisibilityState();
  }
  static endHaunt() {
    this._splinePhase = "none";
    this._splinePhaseTimer = 0;
    this._visibilityState = "invisible";
    this._isVisible = false;
    this.syncVisibilityState();
    this.syncVisibility();
  }
  static syncVisibilityState() {
    const entity = this.entity;
    if (!entity?.isValid) return;
    entity.setProperty(PROP_VISIBILITY_STATE, this._visibilityState);
  }
  static updateDebugMode(player, deltaTime) {
    if (!this._debugMode) return;
    const viewDir = player.getViewDirection();
    this._position = {
      x: player.location.x + viewDir.x * this._debugDistance,
      y: player.location.y + viewDir.y * this._debugDistance,
      z: player.location.z + viewDir.z * this._debugDistance
    };
    this._debugFadeTimer += deltaTime;
    if (this._visibilityState === "invisible") {
      if (this._debugFadeTimer >= 0.5) {
        this._visibilityState = "fade_in";
        this._debugFadeTimer = 0;
        this.syncVisibilityState();
      }
    } else if (this._visibilityState === "fade_in") {
      if (this._debugFadeTimer >= this._fadeDuration) {
        this._visibilityState = "visible";
        this._debugFadeTimer = 0;
        this.syncVisibilityState();
      }
    } else if (this._visibilityState === "visible") {
      if (this._debugFadeTimer >= this._debugFadeCycleTime) {
        this._visibilityState = "fade_out";
        this._debugFadeTimer = 0;
        this.syncVisibilityState();
      }
    } else if (this._visibilityState === "fade_out") {
      if (this._debugFadeTimer >= this._fadeDuration) {
        this._visibilityState = "invisible";
        this._debugFadeTimer = 0;
        this.syncVisibilityState();
      }
    }
  }
  static syncVisibility() {
    const entity = this.entity;
    if (!entity?.isValid) return;
    entity.setProperty(PROP_IS_VISIBLE, this._isVisible);
  }
  static syncIsAttacking() {
    const entity = this.entity;
    if (!entity?.isValid) return;
    entity.setProperty(PROP_IS_ATTACKING, this._isAttacking);
  }
  static get isBreaching() {
    return this._isBreaching;
  }
  static set isBreaching(value) {
    if (value && !this._isBreaching) this._breachTime = 0;
    this._isBreaching = value;
    this.syncIsBreaching();
  }
  static syncIsBreaching() {
    const entity = this.entity;
    if (!entity?.isValid) return;
    entity.setProperty(PROP_IS_BREACHING, this._isBreaching);
  }
  static get isFollowingSpline() {
    return this._useSplineMovement && this._activeSpline !== null;
  }
  static get splineProgress() {
    return this._splineProgress;
  }
  static get splineState() {
    return this._splinePhase;
  }
  static get splinePhaseTimer() {
    return this._splinePhaseTimer;
  }
  static set splinePhaseTimer(value) {
    this._splinePhaseTimer = value;
  }
  static get activeSpline() {
    return this._activeSpline;
  }
  static get splineSpeed() {
    return this._splineSpeed;
  }
  static set splineSpeed(value) {
    this._splineSpeed = Math.max(0.1, value);
  }
  static get stateTime() {
    return this._stateTime;
  }
  static set stateTime(value) {
    this._stateTime = value;
  }
  static get bloopMode() {
    return this._bloopMode;
  }
  static set bloopMode(value) {
    this._bloopMode = value;
  }
  static get pitch() {
    return this._pitch;
  }
  static set pitch(value) {
    this._pitch = Math.max(-90, Math.min(90, value));
  }
  static get yaw() {
    return this._yaw;
  }
  static set yaw(value) {
    let normalized = value % 360;
    if (normalized > 180) normalized -= 360;
    if (normalized < -180) normalized += 360;
    this._yaw = normalized;
  }
  static get yawSpeed() {
    return this._yawSpeed;
  }
  static get pitchSpeed() {
    return this._pitchSpeed;
  }
  static get facePlayerOverride() {
    return this._facePlayerOverride;
  }
  static set facePlayerOverride(value) {
    this._facePlayerOverride = value;
  }
  static facePlayer(player) {
    this.yaw = this.getYawToPlayer(player);
    this._pitch = this.getPitchToPlayer(player);
  }
  static faceDirection(direction) {
    const dx = direction.x;
    const dy = direction.y;
    const dz = direction.z;
    this.yaw = Math.atan2(dx, dz) * (180 / Math.PI);
    const horizontalDist = Math.sqrt(dx * dx + dz * dz);
    this._pitch = -Math.atan2(dy, horizontalDist) * (180 / Math.PI);
  }
  static faceSplineDirection() {
    if (!this._activeSpline) return;
    const lookAheadBlocks = 15;
    const lookAheadAmount = Math.min(0.15, lookAheadBlocks / this._activeSpline.length);
    const clampedTarget = Math.min(this._splineProgress + lookAheadAmount, 1);
    const targetPos = this._activeSpline.getPositionAt(clampedTarget);
    const dx = targetPos.x - this._position.x;
    const dy = targetPos.y - this._position.y;
    const dz = targetPos.z - this._position.z;
    if (dx * dx + dy * dy + dz * dz < 1e-3) {
      return;
    }
    this.yaw = Math.atan2(dx, dz) * (180 / Math.PI);
    const horizontalDist = Math.sqrt(dx * dx + dz * dz);
    this._pitch = -Math.atan2(dy, horizontalDist) * (180 / Math.PI);
  }
  static setSpline(spline, emergeTime, submergeTime) {
    this._activeSpline = spline;
    this._splineProgress = 0;
    this._useSplineMovement = true;
    this._emergeTime = emergeTime ?? 2;
    this._submergeTime = submergeTime ?? 3;
    this._splinePhase = "emerging";
    this._splinePhaseTimer = 0;
    this._position = spline.getPositionAt(0);
  }
  static set surfaceY(value) {
    this._surfaceY = value;
  }
  static updateSurfaceDepth(dimension) {
    if (!this._isSpawned) return;
    const surface = 62;
    if (!this._isBreaching) {
      if (this.position.y < surface) {
        this._surfaceY = surface - this.position.y;
      }
    } else if (this._isBreaching) {
      if (this._breachTime <= 7) {
        this._surfaceY = (7 - this._breachTime) * 3;
      } else {
        this._surfaceY = (this._breachTime - 7) * 24;
      }
    }
  }
  static clearSpline() {
    this._activeSpline = null;
    this._splineProgress = 0;
    this._useSplineMovement = false;
    this._surfaceY = null;
    this._splinePhase = "none";
    this._splinePhaseTimer = 0;
  }
  static startSubmerging() {
    this._splinePhase = "submerging";
    this._splinePhaseTimer = 0;
  }
  static updateSplineMovement(deltaTime) {
    if (!this._activeSpline || !this._useSplineMovement) return null;
    this._splinePhaseTimer += deltaTime;
    if (this._splinePhase === "emerging") {
      this._position = this._activeSpline.getPositionAt(0);
      if (this._splinePhaseTimer >= this._emergeTime) {
        this._splinePhase = "swimming";
        this._splinePhaseTimer = 0;
      }
      return this.position;
    }
    if (this._splinePhase === "swimming") {
      const blocksPerSecond = this._splineSpeed * 20;
      const progressDelta = blocksPerSecond * deltaTime / this._activeSpline.length;
      this._splineProgress = Math.min(1, this._splineProgress + progressDelta);
      this._position = this._activeSpline.getPositionAt(this._splineProgress);
      if (this._splineProgress >= 1) {
        this._splinePhase = "submerging";
        this._splinePhaseTimer = 0;
      }
      return this.position;
    }
    if (this._splinePhase === "submerging") {
      this._position = this._activeSpline.getPositionAt(1);
      if (this._splinePhaseTimer >= this._submergeTime) {
        this._splinePhase = "none";
        this._useSplineMovement = false;
        this._activeSpline = null;
        return null;
      }
      return this.position;
    }
    return null;
  }
  static startHunting(playerId) {
    this._isHunting = true;
    this._targetPlayerId = playerId;
    this._lastSeenTime = Date.now();
  }
  static stopHunting() {
    this._isHunting = false;
    this._targetPlayerId = null;
  }
  static increaseAggression(amount) {
    this.aggression += amount;
  }
  static decreaseAggression(amount) {
    this.aggression -= amount;
  }
  static reset() {
    this._position = { x: 0, y: 10, z: 0 };
    this._aggression = 0;
    this._isHunting = false;
    this._targetPlayerId = null;
    this._lastSeenTime = 0;
    this._isSpawned = false;
    this._isVisible = false;
    this._isAttacking = false;
    this._isBreaching = false;
    this._breachTime = 0;
    this._fade = 0;
    this._visibilityState = "invisible";
    this._entities.clear();
    this._entityBlockBreaker = null;
    this._debugMode = false;
    this._debugFadeTimer = 0;
    this._activeSpline = null;
    this._splineProgress = 0;
    this._useSplineMovement = false;
    this._splineSpeed = 0.15;
    this._surfaceY = null;
    this._splinePhase = "none";
    this._splinePhaseTimer = 0;
    this._stateTime = 0;
    this._bloopMode = "none";
    this._facePlayerOverride = null;
    this._pitch = 0;
    this._yaw = 0;
    this._yawSpeed = 0;
    this._prevTickYaw = 0;
    this._yawSpeedLastTick = -1;
    this._pitchSpeed = 0;
    this._prevTickPitch = 0;
  }
  static scanWaterColumn(dimension, x, z, startY) {
    const maxScanDistance = 64;
    let seaFloor = startY;
    let seaSurface = startY;
    for (let y = Math.floor(startY); y > startY - maxScanDistance; y--) {
      const block = safeGetBlock(dimension, { x: Math.floor(x), y, z: Math.floor(z) });
      if (!block) break;
      if (block.typeId !== MinecraftBlockTypes.Water && !block.isLiquid) {
        seaFloor = y + 1;
        break;
      }
      seaFloor = y;
    }
    for (let y = Math.floor(startY); y < startY + maxScanDistance; y++) {
      const block = safeGetBlock(dimension, { x: Math.floor(x), y, z: Math.floor(z) });
      if (!block) break;
      if (block.typeId !== MinecraftBlockTypes.Water && !block.isLiquid) {
        seaSurface = y - 1;
        break;
      }
      seaSurface = y;
    }
    return { floor: seaFloor, surface: seaSurface };
  }
  static findWaterMidpoint(dimension, x, z, startY) {
    const sampleRadius = 5;
    const samplePoints = [
      { x, z },
      { x: x + sampleRadius, z: z - sampleRadius },
      { x: x - sampleRadius, z: z - sampleRadius }
    ];
    let highestFloor = -64;
    let lowestSurface = 320;
    for (const point of samplePoints) {
      const result = this.scanWaterColumn(dimension, point.x, point.z, startY);
      if (result.floor > highestFloor) highestFloor = result.floor;
      if (result.surface < lowestSurface) lowestSurface = result.surface;
    }
    return (highestFloor + lowestSurface) / 2;
  }
  static spawn(player, isPrimary = true) {
    if (!player?.isValid) return null;
    const spawnY = this.findWaterMidpoint(
      player.dimension,
      player.location.x,
      player.location.z,
      player.location.y
    );
    const spawnPos = {
      x: player.location.x,
      y: spawnY,
      z: player.location.z
    };
    const testBlock = safeGetBlock(player.dimension, spawnPos);
    if (!testBlock) return null;
    const entity = safeSpawnEntity(player.dimension, ENTITY_BLOOP, spawnPos);
    if (!entity) return null;
    this._entities.set(player.id, entity);
    if (isPrimary) {
      this._isSpawned = true;
    } else {
      player.setPropertyOverrideForEntity(entity, PROP_IS_OWNER, true);
    }
    return entity;
  }
  static despawnForPlayer(playerId) {
    const entity = this._entities.get(playerId);
    if (entity?.isValid) {
      const player = world7.getAllPlayers().find((p) => p.id === playerId);
      if (player?.isValid) {
        player.clearPropertyOverridesForEntity(entity);
      }
      entity.remove();
    }
    this._entities.delete(playerId);
    if (playerId === this._targetPlayerId) {
      this._isSpawned = false;
    }
  }
  static despawnAll() {
    for (const entity of this._entities.values()) {
      if (entity.isValid) entity.remove();
    }
    this._entities.clear();
    this._isSpawned = false;
  }
  static respawnAtPlayer(player) {
    this.despawnForPlayer(player.id);
    return this.spawn(player);
  }
  static repositionEntityTo(location) {
    const entity = this.entity;
    if (!entity?.isValid) return;
    safeTeleport(entity, location);
  }
  static teleportEntityForPlayer(playerId, location) {
    const entity = this._entities.get(playerId);
    if (!entity?.isValid) return;
    safeTeleport(entity, location);
  }
  static getYawToPlayer(player) {
    const dx = player.location.x - this._position.x;
    const dz = player.location.z - this._position.z;
    return Math.atan2(dx, dz) * (180 / Math.PI);
  }
  static getPitchToPlayer(player) {
    const dx = player.location.x - this._position.x;
    const dy = player.location.y - this._position.y;
    const dz = player.location.z - this._position.z;
    const horizontalDist = Math.sqrt(dx * dx + dz * dz);
    return -Math.atan2(dy, horizontalDist) * (180 / Math.PI);
  }
  static repositionBehindPlayerIfNeeded(player) {
    const entity = this._entities.get(player.id);
    if (!entity?.isValid) return;
    if (!isEntityInLoadedChunk(entity)) return;
    const playerPos = player.location;
    const entityPos = entity.location;
    const toEntity = Vector3Utils.subtract(entityPos, playerPos);
    const toEntityLengthSq = toEntity.x * toEntity.x + toEntity.y * toEntity.y + toEntity.z * toEntity.z;
    const viewDir = player.getViewDirection();
    if (toEntityLengthSq >= 1e-3) {
      const dot = Vector3Utils.dot(viewDir, Vector3Utils.normalize(toEntity));
      if (dot <= ENTITY_LOOK_THRESHOLD) return;
    }
    const hx = viewDir.x;
    const hz = viewDir.z;
    const hLen = Math.sqrt(hx * hx + hz * hz);
    const behindDir = hLen > 1e-3 ? { x: -hx / hLen, z: -hz / hLen } : { x: 1, z: 0 };
    safeTeleport(entity, {
      x: playerPos.x + behindDir.x * ENTITY_BEHIND_OFFSET,
      y: playerPos.y + PLAYER_EYE_HEIGHT,
      z: playerPos.z + behindDir.z * ENTITY_BEHIND_OFFSET
    });
  }
  static updateEntityRelativeToPlayer(player) {
    const entity = this._entities.get(player.id);
    if (!entity?.isValid) return;
    if (!isEntityInLoadedChunk(entity)) return;
    const entityPos = entity.location;
    const relative = {
      x: this._position.x - entityPos.x,
      y: this._position.y - entityPos.y,
      z: this._position.z - entityPos.z
    };
    if (this.isFollowingSpline) {
      this.faceSplineDirection();
    }
    const currentTick = system5.currentTick;
    if (currentTick !== this._yawSpeedLastTick) {
      let delta = this._yaw - this._prevTickYaw;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      this._yawSpeed = delta;
      this._prevTickYaw = this._yaw;
      this._pitchSpeed = this._pitch - this._prevTickPitch;
      this._prevTickPitch = this._pitch;
      if (this._isBreaching) this._breachTime += 0.05;
      const fadeDelta = 1 / this._fadeDuration * 0.05;
      switch (this._visibilityState) {
        case "invisible":
          this._fade = 0;
          break;
        case "fade_in":
          this._fade = Math.min(this._fade + fadeDelta, 1);
          break;
        case "visible":
          this._fade = 1;
          break;
        case "fade_out":
          this._fade = Math.max(this._fade - fadeDelta, 0);
          break;
      }
      this._yawSpeedLastTick = currentTick;
    }
    const r3 = (v) => Math.round(v * 1e3) / 1e3;
    const clampSpeed = (v) => Math.max(-30, Math.min(30, v));
    const clampHoriz = (v) => Math.max(-1e6, Math.min(1e6, v));
    const clampVert = (v) => Math.max(-1e3, Math.min(1e3, v));
    const clampDepth = (v) => Math.max(0, Math.min(100, v));
    entity.setProperty(PROP_REL_X, r3(clampHoriz(relative.x)));
    entity.setProperty(PROP_REL_Y, r3(clampVert(relative.y)));
    entity.setProperty(PROP_REL_Z, r3(clampHoriz(relative.z)));
    entity.setProperty(PROP_WORLD_X, r3(clampHoriz(this._position.x)));
    entity.setProperty(PROP_WORLD_Y, r3(clampVert(this._position.y)));
    entity.setProperty(PROP_WORLD_Z, r3(clampHoriz(this._position.z)));
    entity.setProperty(PROP_YAW, r3(this._yaw));
    entity.setProperty(PROP_PITCH, r3(this._pitch));
    entity.setProperty(PROP_YAW_SPEED, r3(clampSpeed(this._yawSpeed)));
    entity.setProperty(PROP_PITCH_SPEED, r3(clampSpeed(this._pitchSpeed)));
    entity.setProperty(PROP_SURFACE_DEPTH, r3(clampDepth(this._surfaceY ?? 0)));
    entity.setProperty(PROP_FADE, r3(this._fade));
    entity.setProperty(PROP_AGGRESSION, r3(this._aggression));
    entity.setProperty(PROP_IS_VISIBLE, this._isVisible);
    entity.setProperty(PROP_SPLINE_STATE, this.splineState);
    entity.setProperty(PROP_SPLINE_PHASE_TIMER, r3(this._splinePhaseTimer));
    entity.setProperty(PROP_IS_BREACHING, this._isBreaching);
    entity.setProperty(PROP_VISIBILITY_STATE, this._visibilityState);
    entity.setProperty(PROP_BREACH_TIME, r3(this._breachTime));
    entity.setProperty(PROP_BLOOP_MODE, this._bloopMode);
    const currentSpeed = this._useSplineMovement && this._splinePhase === "swimming" ? this._splineSpeed : 0;
    entity.setProperty(PROP_MOVEMENT_SPEED, r3(currentSpeed));
  }
};

// data/modules/the_bloop/village_marker_tracker.ts
import { system as system6, world as world8 } from "@minecraft/server";
function getVillageLocations() {
  const raw = world8.getDynamicProperty(PROP_VILLAGE_LOCATIONS);
  return raw ? JSON.parse(raw) : [];
}
function removeVillageLocation(x, z) {
  const locations = getVillageLocations();
  const filtered = locations.filter((v) => Math.abs(v.x - x) > 5 || Math.abs(v.z - z) > 5);
  world8.setDynamicProperty(PROP_VILLAGE_LOCATIONS, JSON.stringify(filtered));
}
function initializeVillageMarker() {
  const handler = (entity) => {
    if (entity.typeId !== ENTITY_VILLAGE_MARKER) return;
    const pos = entity.location;
    const x = Math.round(pos.x);
    const z = Math.round(pos.z);
    const locations = getVillageLocations();
    if (!locations.some((v) => v.x === x && v.z === z)) {
      locations.push({ x, z });
      world8.setDynamicProperty(PROP_VILLAGE_LOCATIONS, JSON.stringify(locations));
    }
    if (!world8.getDynamicProperty("mythicus_blp:dev_world")) {
      system6.run(() => {
        if (entity?.isValid) entity.remove();
      });
    }
  };
  world8.afterEvents.entitySpawn.subscribe((event) => handler(event.entity));
  world8.afterEvents.entityLoad.subscribe((event) => handler(event.entity));
}

// data/modules/the_bloop/bloop/bloop_state_machine/state_picker.ts
var AUDIO_HAUNT_CHANCE = 0.333;
var CINEMATIC_HUNT_CHANCE = 0.75;
var NEAR_SURFACE_Y = 56;
var THREATEN_STATES = /* @__PURE__ */ new Set([
  "threaten_villager_boat" /* ThreatenVillagerBoat */,
  "threaten_bloop_mirage" /* ThreatenBloopMirage */,
  "threaten_grumble_haunt" /* ThreatenGrumbleHaunt */,
  "village_demolish" /* VillageDemolish */
]);
var THREATEN_STATE_WEIGHTS = /* @__PURE__ */ new Map([
  ["threaten_villager_boat" /* ThreatenVillagerBoat */, 1],
  ["threaten_bloop_mirage" /* ThreatenBloopMirage */, 1],
  ["threaten_grumble_haunt" /* ThreatenGrumbleHaunt */, 1],
  ["village_demolish" /* VillageDemolish */, 1]
]);
function isPlayerValidForVillagerBoat(player) {
  if (player.isInWater) {
    return player.location.y >= NEAR_SURFACE_Y;
  }
  return BloopActivityFactors.isInOcean(player) || BloopActivityFactors.isNearOcean(player);
}
function hasNearbyVillage(player) {
  const locations = getVillageLocations();
  const radiusSq = bloopCtx.VILLAGE_SEARCH_RADIUS * bloopCtx.VILLAGE_SEARCH_RADIUS;
  return locations.some((v) => {
    const dx = v.x - player.location.x;
    const dz = v.z - player.location.z;
    return dx * dx + dz * dz <= radiusSq;
  });
}
var THREATEN_STATE_CONDITIONS = /* @__PURE__ */ new Map([
  ["threaten_villager_boat" /* ThreatenVillagerBoat */, isPlayerValidForVillagerBoat],
  ["village_demolish" /* VillageDemolish */, hasNearbyVillage]
]);
function pickHauntState() {
  if (bloopCtx.enableAudioHaunt && Math.random() < AUDIO_HAUNT_CHANCE) {
    return "audio_haunt" /* AudioHaunt */;
  }
  return "haunt" /* Haunt */;
}
function pickHuntState(player) {
  const atSurface = player.location.y >= NEAR_SURFACE_Y && (player.isInWater || BloopAggressionFactors.isOnBoat(player));
  if (bloopCtx.enableCinematicHunt && atSurface && Math.random() < CINEMATIC_HUNT_CHANCE) {
    return "cinematic_hunt" /* CinematicHunt */;
  }
  return "hunt" /* Hunt */;
}
function pickThreatenState(player) {
  if (bloopCtx.forcedThreatenState !== null) {
    const state = bloopCtx.forcedThreatenState;
    bloopCtx.forcedThreatenState = null;
    return state;
  }
  const eligible = /* @__PURE__ */ new Map();
  for (const [state, weight] of THREATEN_STATE_WEIGHTS) {
    if (weight <= 0) continue;
    if (state === "village_demolish" /* VillageDemolish */ && !bloopCtx.enableVillageDemolish) continue;
    if (state === "threaten_villager_boat" /* ThreatenVillagerBoat */ && !bloopCtx.enableVillagerBoat) continue;
    const condition = THREATEN_STATE_CONDITIONS.get(state);
    if (!condition || condition(player)) {
      eligible.set(state, weight);
    }
  }
  if (eligible.size === 0) {
    return "threaten_grumble_haunt" /* ThreatenGrumbleHaunt */;
  }
  const total = [...eligible.values()].reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const [state, weight] of eligible) {
    r -= weight;
    if (r <= 0) return state;
  }
  return [...eligible.keys()].at(-1);
}
function getTargetBehavior(aggression) {
  if (aggression >= bloopCtx.config.threatenToHuntThreshold) return "hunt";
  if (aggression >= bloopCtx.config.hauntToThreatenThreshold) return "threaten";
  return "haunt";
}
function hasValidSpawnLocation(player) {
  return SplineNetwork.getNodesInRange(player, 64, 96).length > 0;
}

// data/lib/random_pitch.ts
function randomPitchRange(min, max) {
  return Math.random() * (max - min) + min;
}

// data/modules/the_bloop/bloop/bloop_state_machine/states/audio_haunt.ts
var AUDIO_HAUNT_DISTANCE = 96;
var AUDIO_HAUNT_VOLUME = 8;
var audioHauntHandlers = {
  onEnter(player) {
    const angle = Math.random() * Math.PI * 2;
    const soundPos = {
      x: player.location.x + Math.cos(angle) * AUDIO_HAUNT_DISTANCE,
      y: player.location.y,
      z: player.location.z + Math.sin(angle) * AUDIO_HAUNT_DISTANCE
    };
    safePlaySound(player.dimension, SOUND_BLOOP_ROAR, soundPos, {
      volume: AUDIO_HAUNT_VOLUME,
      pitch: randomPitchRange(0.95, 1.05)
    });
  },
  onExit() {
  },
  onUpdate(player, transitionTo) {
    if (TheBloop.stateTime >= 5) {
      transitionTo("standby" /* Standby */, player);
    }
  }
};

// data/modules/the_bloop/bloop/bloop_state_machine/states/cinematic_hunt.ts
import { MolangVariableMap as MolangVariableMap2, system as system10, world as world15 } from "@minecraft/server";

// data/modules/the_bloop/managers/bloop_manager.ts
import { Difficulty, EntityHealthComponent, GameMode, system as system9, world as world14 } from "@minecraft/server";

// data/modules/the_bloop/bloop/bloop_world_config.ts
import { world as world9 } from "@minecraft/server";
var KEY_HAUNT_TO_THREATEN = "mythicus_blp:cfg_haunt_to_threaten";
var KEY_THREATEN_TO_HUNT = "mythicus_blp:cfg_threaten_to_hunt";
var KEY_PROXIMITY_DAMAGE = "mythicus_blp:cfg_proximity_damage";
var KEY_GAZE_AGGRESSION_ENABLED = "mythicus_blp:cfg_gaze_aggression_enabled";
var KEY_GAZE_AGGRESSION_RATE = "mythicus_blp:cfg_gaze_aggression_rate";
var KEY_COOLDOWN_MULTIPLIER = "mythicus_blp:cfg_cooldown_multiplier";
var KEY_VILLAGE_DEMOLISH = "mythicus_blp:cfg_village_demolish";
var KEY_CINEMATIC_HUNT = "mythicus_blp:cfg_cinematic_hunt";
var KEY_VILLAGER_BOAT = "mythicus_blp:cfg_villager_boat";
var KEY_AUDIO_HAUNT = "mythicus_blp:cfg_audio_haunt";
var KEY_ANIMAL_KILL_AGGRESSION = "mythicus_blp:cfg_animal_kill_aggression";
var KEY_DEEP_OCEAN_AGGRESSION_RATE = "mythicus_blp:cfg_deep_ocean_aggression_rate";
var KEY_SUBMARINE_AGGRESSION_RATE = "mythicus_blp:cfg_submarine_aggression_rate";
var BLOOP_PRESET_NORMAL = {
  hauntToThreatenThreshold: 40,
  threatenToHuntThreshold: 80,
  proximityDamageAmount: 2,
  gazeAggressionEnabled: true,
  gazeAggressionRate: 1,
  cooldownMultiplier: 1,
  villageDemolishEnabled: true,
  cinematicHuntEnabled: true,
  villagerBoatEnabled: true,
  audioHauntEnabled: true,
  animalKillAggressionAmount: 1,
  deepOceanAggressionRate: 0.25,
  submarineAggressionRate: 0.5
};
var BLOOP_PRESET_PEACEFUL = {
  hauntToThreatenThreshold: 30,
  threatenToHuntThreshold: 85,
  proximityDamageAmount: 0,
  gazeAggressionEnabled: false,
  gazeAggressionRate: 0,
  cooldownMultiplier: 3,
  villageDemolishEnabled: false,
  cinematicHuntEnabled: false,
  villagerBoatEnabled: false,
  audioHauntEnabled: true,
  animalKillAggressionAmount: 0,
  deepOceanAggressionRate: 0,
  submarineAggressionRate: 0
};
var BLOOP_PRESET_BRUTAL = {
  hauntToThreatenThreshold: 15,
  threatenToHuntThreshold: 65,
  proximityDamageAmount: 4,
  gazeAggressionEnabled: true,
  gazeAggressionRate: 2,
  cooldownMultiplier: 0.5,
  villageDemolishEnabled: true,
  cinematicHuntEnabled: true,
  villagerBoatEnabled: true,
  audioHauntEnabled: true,
  animalKillAggressionAmount: 3,
  deepOceanAggressionRate: 2,
  submarineAggressionRate: 4
};
function getBloopWorldConfig() {
  const hauntToThreaten = world9.getDynamicProperty(KEY_HAUNT_TO_THREATEN);
  const threatenToHunt = world9.getDynamicProperty(KEY_THREATEN_TO_HUNT);
  const proximityDamage = world9.getDynamicProperty(KEY_PROXIMITY_DAMAGE);
  const gazeEnabled = world9.getDynamicProperty(KEY_GAZE_AGGRESSION_ENABLED);
  const gazeRate = world9.getDynamicProperty(KEY_GAZE_AGGRESSION_RATE);
  const cooldown = world9.getDynamicProperty(KEY_COOLDOWN_MULTIPLIER);
  const villageDemolish = world9.getDynamicProperty(KEY_VILLAGE_DEMOLISH);
  const cinematicHunt = world9.getDynamicProperty(KEY_CINEMATIC_HUNT);
  const villagerBoat = world9.getDynamicProperty(KEY_VILLAGER_BOAT);
  const audioHaunt = world9.getDynamicProperty(KEY_AUDIO_HAUNT);
  const animalKill = world9.getDynamicProperty(KEY_ANIMAL_KILL_AGGRESSION);
  const deepOcean = world9.getDynamicProperty(KEY_DEEP_OCEAN_AGGRESSION_RATE);
  const submarine = world9.getDynamicProperty(KEY_SUBMARINE_AGGRESSION_RATE);
  return {
    hauntToThreatenThreshold: typeof hauntToThreaten === "number" ? hauntToThreaten : BLOOP_PRESET_NORMAL.hauntToThreatenThreshold,
    threatenToHuntThreshold: typeof threatenToHunt === "number" ? threatenToHunt : BLOOP_PRESET_NORMAL.threatenToHuntThreshold,
    proximityDamageAmount: typeof proximityDamage === "number" ? proximityDamage : BLOOP_PRESET_NORMAL.proximityDamageAmount,
    gazeAggressionEnabled: typeof gazeEnabled === "boolean" ? gazeEnabled : BLOOP_PRESET_NORMAL.gazeAggressionEnabled,
    gazeAggressionRate: typeof gazeRate === "number" ? gazeRate : BLOOP_PRESET_NORMAL.gazeAggressionRate,
    cooldownMultiplier: typeof cooldown === "number" ? cooldown : BLOOP_PRESET_NORMAL.cooldownMultiplier,
    villageDemolishEnabled: typeof villageDemolish === "boolean" ? villageDemolish : BLOOP_PRESET_NORMAL.villageDemolishEnabled,
    cinematicHuntEnabled: typeof cinematicHunt === "boolean" ? cinematicHunt : BLOOP_PRESET_NORMAL.cinematicHuntEnabled,
    villagerBoatEnabled: typeof villagerBoat === "boolean" ? villagerBoat : BLOOP_PRESET_NORMAL.villagerBoatEnabled,
    audioHauntEnabled: typeof audioHaunt === "boolean" ? audioHaunt : BLOOP_PRESET_NORMAL.audioHauntEnabled,
    animalKillAggressionAmount: typeof animalKill === "number" ? animalKill : BLOOP_PRESET_NORMAL.animalKillAggressionAmount,
    deepOceanAggressionRate: typeof deepOcean === "number" ? deepOcean : BLOOP_PRESET_NORMAL.deepOceanAggressionRate,
    submarineAggressionRate: typeof submarine === "number" ? submarine : BLOOP_PRESET_NORMAL.submarineAggressionRate
  };
}
function setBloopWorldConfig(cfg) {
  world9.setDynamicProperty(KEY_HAUNT_TO_THREATEN, cfg.hauntToThreatenThreshold);
  world9.setDynamicProperty(KEY_THREATEN_TO_HUNT, cfg.threatenToHuntThreshold);
  world9.setDynamicProperty(KEY_PROXIMITY_DAMAGE, cfg.proximityDamageAmount);
  world9.setDynamicProperty(KEY_GAZE_AGGRESSION_ENABLED, cfg.gazeAggressionEnabled);
  world9.setDynamicProperty(KEY_GAZE_AGGRESSION_RATE, cfg.gazeAggressionRate);
  world9.setDynamicProperty(KEY_COOLDOWN_MULTIPLIER, cfg.cooldownMultiplier);
  world9.setDynamicProperty(KEY_VILLAGE_DEMOLISH, cfg.villageDemolishEnabled);
  world9.setDynamicProperty(KEY_CINEMATIC_HUNT, cfg.cinematicHuntEnabled);
  world9.setDynamicProperty(KEY_VILLAGER_BOAT, cfg.villagerBoatEnabled);
  world9.setDynamicProperty(KEY_AUDIO_HAUNT, cfg.audioHauntEnabled);
  world9.setDynamicProperty(KEY_ANIMAL_KILL_AGGRESSION, cfg.animalKillAggressionAmount);
  world9.setDynamicProperty(KEY_DEEP_OCEAN_AGGRESSION_RATE, cfg.deepOceanAggressionRate);
  world9.setDynamicProperty(KEY_SUBMARINE_AGGRESSION_RATE, cfg.submarineAggressionRate);
}

// data/modules/the_bloop/inner_bloop/dungeon_progress.ts
import { world as world10 } from "@minecraft/server";
var DungeonProgress = class _DungeonProgress {
  static get isBossAlive() {
    return world10.getDynamicProperty(PROP_BOSS_ALIVE) === true;
  }
  static get dungeonLocation() {
    const raw = world10.getDynamicProperty(PROP_DUNGEON_LOCATION);
    if (typeof raw !== "string") return void 0;
    const parsed = JSON.parse(raw);
    return { x: parsed.x, y: parsed.y, z: parsed.z };
  }
  static get nextDungeonLocation() {
    const last = _DungeonProgress.dungeonLocation;
    if (!last) return { ...DUNGEON_LOCATION };
    return { x: last.x + 128, y: DUNGEON_LOCATION.y, z: DUNGEON_LOCATION.z };
  }
  static notifyBossDefeated() {
    world10.setDynamicProperty(PROP_BOSS_ALIVE, false);
    world10.setDynamicProperty(PROP_DUNGEON_GENERATED, false);
  }
  static notifyDungeonRegenerated(location) {
    world10.setDynamicProperty(PROP_BOSS_ALIVE, true);
    world10.setDynamicProperty(PROP_DUNGEON_GENERATED, true);
    world10.setDynamicProperty(PROP_DUNGEON_LOCATION, JSON.stringify({ x: location.x, y: location.y, z: location.z }));
  }
};

// data/modules/the_bloop/inner_bloop/inner_bloop_manager.ts
import { system as system7, world as world12 } from "@minecraft/server";

// data/modules/bosses/bloop_core/bloop_stats.ts
import { world as world11 } from "@minecraft/server";
var BloopStats = class {
  static get killCount() {
    const value = world11.getDynamicProperty(PROP_BLOOP_KILL_COUNT);
    return typeof value === "number" ? value : 0;
  }
  static incrementKillCount() {
    world11.setDynamicProperty(PROP_BLOOP_KILL_COUNT, this.killCount + 1);
  }
};

// data/modules/the_bloop/inner_bloop/inner_bloop_manager.ts
var ENTRY_SEQUENCE_DURATION = 80;
var InnerBloopManager = class {
  static _activePlayer = null;
  static _sequenceActive = false;
  static onPlayerArrived(player) {
    this._activePlayer = player;
    this._sequenceActive = true;
    player.addTag("mythicus_blp:in_dungeon");
    if (player.isValid) {
      player.runCommand("camera @s clear");
      player.removeEffect(MinecraftEffectTypes.Darkness);
      player.removeEffect(MinecraftEffectTypes.Blindness);
    }
    this.runEntrySequence(player);
  }
  static ensureDungeonOccupant(player, fromLocation, fromDimensionId) {
    if (!player.isValid) return;
    player.addTag("mythicus_blp:in_dungeon");
    if (typeof player.getDynamicProperty(PROP_RETURN_LOCATION) === "string") return;
    player.setDynamicProperty(
      PROP_RETURN_LOCATION,
      JSON.stringify({ x: fromLocation.x, y: fromLocation.y, z: fromLocation.z, dimension: fromDimensionId })
    );
  }
  static onBossDefeated() {
    BloopStats.incrementKillCount();
    DungeonProgress.notifyBossDefeated();
    const dungeonPlayers = world12.getDimension(DIMENSION_BLOOP_CORE).getPlayers();
    for (const player of dungeonPlayers) {
      player.stopMusic();
      player.setDynamicProperty(BOSS_MUSIC_PROP, false);
    }
  }
  static onPlayerExited(player) {
    if (!player.isValid) return;
    player.removeTag("mythicus_blp:in_dungeon");
    if (!this.returnPlayerToOverworld(player)) {
      const overworld = world12.getDimension(MinecraftDimensionTypes.Overworld);
      const spawn = world12.getDefaultSpawnLocation();
      player.tryTeleport(spawn, { dimension: overworld });
    }
    if (this._activePlayer === player) {
      this._sequenceActive = false;
      this._activePlayer = null;
    }
  }
  static returnPlayerToOverworld(player) {
    const raw = player.getDynamicProperty(PROP_RETURN_LOCATION);
    if (typeof raw !== "string") return false;
    let loc;
    try {
      loc = JSON.parse(raw);
    } catch {
      return false;
    }
    const dimension = world12.getDimension(loc.dimension);
    const ok = player.tryTeleport({ x: loc.x, y: loc.y, z: loc.z }, { dimension });
    if (ok) player.setDynamicProperty(PROP_RETURN_LOCATION, void 0);
    return ok;
  }
  static runEntrySequence(player) {
    if (player.isValid) player.runCommand("camerashake add @s 0.4 0.8 positional");
    player.sendMessage("\xA78\xA7o...");
    system7.runTimeout(() => {
      if (!this._sequenceActive || !player.isValid) return;
      if (!player.dimension.isChunkLoaded(player.location)) return;
      player.dimension.playSound(SOUND_BLOOP_HEARTBEAT, player.location, {
        volume: 1.5,
        pitch: 0.6
      });
    }, 40);
    system7.runTimeout(() => {
      if (!this._sequenceActive || !player.isValid) return;
      player.sendMessage("\xA7c\xA7l你的灵魂已被困在Bloop维度之中。");
      player.runCommand("camerashake stop @s");
    }, ENTRY_SEQUENCE_DURATION);
  }
  static get isActive() {
    if (this._activePlayer === null) return false;
    if (!this._activePlayer.isValid || this._activePlayer.dimension.id !== DIMENSION_BLOOP_CORE) {
      this._activePlayer = null;
      this._sequenceActive = false;
      return false;
    }
    return true;
  }
  static get activePlayer() {
    return this._activePlayer;
  }
};

// data/modules/the_bloop/managers/bloop_spawn_conditions.ts
import { system as system8, world as world13 } from "@minecraft/server";
var BloopSpawnConditions = class {
  static _config = {
    timeInOceanThreshold: 5,
    oceanBiomes: OCEAN_BIOMES,
    coastalBiomes: [
      "minecraft:beach",
      "minecraft:snowy_beach",
      "minecraft:stony_shore"
    ]
  };
  static _timeInOcean = /* @__PURE__ */ new Map();
  static _wasInOcean = /* @__PURE__ */ new Map();
  static _probeState = /* @__PURE__ */ new Map();
  static _tickCache = /* @__PURE__ */ new Map();
  static PROBE_DIRECTIONS = [
    { x: 0, z: 1 },
    // N
    { x: 0.707, z: 0.707 },
    // NE
    { x: 1, z: 0 },
    // E
    { x: 0.707, z: -0.707 },
    // SE
    { x: 0, z: -1 },
    // S
    { x: -0.707, z: -0.707 },
    // SW
    { x: -1, z: 0 },
    // W
    { x: -0.707, z: 0.707 }
    // NW
  ];
  static PROBE_DISTANCES = [32, 64, 96];
  static WATER_DEPTH_CHECK_DISTANCE = 32;
  static MIN_WATER_DEPTH = 15;
  static PROBE_RESET_DISTANCE = 32;
  static get config() {
    return { ...this._config };
  }
  static setConfig(config) {
    this._config = { ...this._config, ...config };
  }
  static isOceanBiomeId(biomeId) {
    return this._config.oceanBiomes.some(
      (ocean) => biomeId.includes(ocean) || ocean.includes(biomeId)
    );
  }
  static isCoastalBiomeId(biomeId) {
    return this._config.coastalBiomes.some(
      (coastal) => biomeId.includes(coastal) || coastal.includes(biomeId)
    );
  }
  static isInOceanBiome(player) {
    if (!player.dimension.isChunkLoaded(player.location)) return false;
    const biome = player.dimension.getBiome(player.location);
    return this.isOceanBiomeId(biome.id);
  }
  static isNightTime() {
    const timeOfDay = world13.getTimeOfDay();
    return timeOfDay >= 13e3 && timeOfDay <= 23e3;
  }
  static probeForNearbyOcean(player) {
    const playerId = player.id;
    let state = this._probeState.get(playerId);
    if (!state) {
      state = {
        directionIndex: 0,
        scanOrigin: { x: player.location.x, z: player.location.z },
        oceanDetected: false
      };
      this._probeState.set(playerId, state);
    }
    const dx = player.location.x - state.scanOrigin.x;
    const dz = player.location.z - state.scanOrigin.z;
    if (dx * dx + dz * dz > this.PROBE_RESET_DISTANCE * this.PROBE_RESET_DISTANCE) {
      state.directionIndex = 0;
      state.scanOrigin = { x: player.location.x, z: player.location.z };
      state.oceanDetected = false;
    }
    if (state.oceanDetected) {
      return true;
    }
    const dir = this.PROBE_DIRECTIONS[state.directionIndex];
    for (const distance of this.PROBE_DISTANCES) {
      const probePos = {
        x: player.location.x + dir.x * distance,
        y: player.location.y,
        z: player.location.z + dir.z * distance
      };
      if (!player.dimension.isChunkLoaded(probePos)) continue;
      const biome = player.dimension.getBiome(probePos);
      if (this.isOceanBiomeId(biome.id)) {
        state.oceanDetected = true;
        return true;
      }
    }
    if (this.hasDeepWaterAt(player, dir)) {
      state.oceanDetected = true;
      return true;
    }
    state.directionIndex = (state.directionIndex + 1) % this.PROBE_DIRECTIONS.length;
    return false;
  }
  static hasDeepWaterAt(player, dir) {
    const seaLevel = 62;
    const x = Math.floor(player.location.x + dir.x * this.WATER_DEPTH_CHECK_DISTANCE);
    const z = Math.floor(player.location.z + dir.z * this.WATER_DEPTH_CHECK_DISTANCE);
    if (!player.dimension.isChunkLoaded({ x, y: seaLevel, z })) return false;
    const surfaceBlock = safeGetBlock(player.dimension, { x, y: seaLevel, z });
    if (!surfaceBlock || surfaceBlock.typeId !== MinecraftBlockTypes.Water && !surfaceBlock.isLiquid) {
      return false;
    }
    const deepBlock = safeGetBlock(player.dimension, { x, y: seaLevel - this.MIN_WATER_DEPTH, z });
    if (!deepBlock || deepBlock.typeId !== MinecraftBlockTypes.Water && !deepBlock.isLiquid) {
      return false;
    }
    return true;
  }
  static getTimeInOcean(playerId) {
    return this._timeInOcean.get(playerId) ?? 0;
  }
  static hasMetTimeInOceanThreshold(playerId) {
    return this.getTimeInOcean(playerId) >= this._config.timeInOceanThreshold;
  }
  static updateTimeTracking(player, deltaSeconds = 0.05) {
    const playerId = player.id;
    const currentTick = system8.currentTick;
    let isInOcean = false;
    let isCoastal = false;
    if (player.dimension.isChunkLoaded(player.location)) {
      const biomeId = player.dimension.getBiome(player.location).id;
      isInOcean = this.isOceanBiomeId(biomeId);
      if (!isInOcean) {
        isCoastal = this.isCoastalBiomeId(biomeId);
      }
    }
    let isNearOcean = false;
    if (!isInOcean && !isCoastal) {
      isNearOcean = this.probeForNearbyOcean(player);
    }
    const oceanConditionMet = isInOcean || isCoastal || isNearOcean;
    this._tickCache.set(playerId, {
      inOcean: isInOcean,
      isCoastal,
      nearOcean: isNearOcean,
      oceanConditionMet,
      tick: currentTick
    });
    const wasNearOcean = this._wasInOcean.get(playerId) ?? false;
    if (oceanConditionMet) {
      const currentTime = this._timeInOcean.get(playerId) ?? 0;
      this._timeInOcean.set(playerId, currentTime + deltaSeconds);
    } else if (wasNearOcean && !oceanConditionMet) {
      this._timeInOcean.set(playerId, 0);
    }
    this._wasInOcean.set(playerId, oceanConditionMet);
  }
  static resetTimeTracking(playerId) {
    this._timeInOcean.delete(playerId);
    this._wasInOcean.delete(playerId);
    this._probeState.delete(playerId);
    this._tickCache.delete(playerId);
  }
  static checkConditions(player) {
    const cached = this._tickCache.get(player.id);
    const currentTick = system8.currentTick;
    let inOceanBiome;
    let inCoastalBiome;
    let nearOceanBiome;
    let oceanConditionMet;
    if (cached && cached.tick === currentTick) {
      inOceanBiome = cached.inOcean;
      inCoastalBiome = cached.isCoastal;
      nearOceanBiome = cached.nearOcean;
      oceanConditionMet = cached.oceanConditionMet;
    } else {
      inOceanBiome = this.isInOceanBiome(player);
      inCoastalBiome = false;
      nearOceanBiome = false;
      oceanConditionMet = inOceanBiome;
    }
    const timeInOceanMet = this.hasMetTimeInOceanThreshold(player.id);
    const isNightTime = this.isNightTime();
    let conditionsMet = 0;
    if (oceanConditionMet) conditionsMet++;
    if (timeInOceanMet) conditionsMet++;
    if (isNightTime) conditionsMet++;
    return {
      canSpawn: oceanConditionMet && timeInOceanMet,
      inOceanBiome,
      inCoastalBiome,
      nearOceanBiome,
      timeInOceanMet,
      isNightTime,
      conditionsMet
    };
  }
  static cleanupPlayer(playerId) {
    this._timeInOcean.delete(playerId);
    this._wasInOcean.delete(playerId);
    this._probeState.delete(playerId);
    this._tickCache.delete(playerId);
  }
};

// data/modules/the_bloop/managers/bloop_manager.ts
var DEEP_SEA_ANIMAL_IDS = [
  "mythicus_blp:anglerfish",
  "mythicus_blp:deep_sea_dolphin",
  "mythicus_blp:deep_sea_drowned",
  "mythicus_blp:deep_sea_nautilus",
  "mythicus_blp:deep_sea_pufferfish",
  "mythicus_blp:deep_sea_salmon",
  "mythicus_blp:deep_sea_squid",
  "mythicus_blp:deep_sea_turtle"
];
var ENTITY_TELEPORT_THRESHOLD = 32;
var ARENA_EFFECT_TICKS = 120;
var BloopManager = class _BloopManager {
  static _targetPlayer = null;
  static _tickCallback = null;
  static _bloopActive = false;
  static _debugSplines = false;
  static _breadcrumbTimer = 0;
  static _surfaceYTick = 0;
  static BREADCRUMB_INTERVAL = 4;
  static initialize() {
    BloopActivityFactors.initializeWeatherTracking();
    world14.afterEvents.playerSpawn.subscribe((event) => {
      if (event.initialSpawn) {
        this.onPlayerJoin(event.player);
      } else {
        event.player.runCommand("camera @s clear");
      }
    });
    world14.afterEvents.playerLeave.subscribe((event) => {
      this.onPlayerLeave(event.playerId);
    });
    world14.afterEvents.entityDie.subscribe((event) => {
      if (!this.isBloopActive || this.isBloopDead) return;
      if (!DEEP_SEA_ANIMAL_IDS.includes(event.deadEntity.typeId)) return;
      TheBloop.increaseAggression(bloopCtx.DEEP_SEA_ANIMAL_KILL_AGGRESSION);
    });
    world14.afterEvents.entityDie.subscribe((event) => {
      const targetPlayer = this._targetPlayer;
      if (!targetPlayer) return;
      if (event.deadEntity.id !== targetPlayer.id) return;
      if (BloopStateMachine.currentState !== "hunt" /* Hunt */ && BloopStateMachine.currentState !== "cinematic_hunt" /* CinematicHunt */) return;
      event.deadEntity.dimension.runCommand("stopsound @a mythicus_blp:hunt_music.main");
      BloopStateMachine.transitionTo("standby" /* Standby */, targetPlayer);
    });
    this.startTickLoop();
  }
  static cleanupAllBloopEntities() {
    const dimensions = ["overworld", "nether", "the_end"];
    for (const dimName of dimensions) {
      const dimension = world14.getDimension(dimName);
      const bloopEntities = dimension.getEntities({
        type: ENTITY_BLOOP
      });
      for (const entity of bloopEntities) {
        if (entity.isValid) entity.remove();
      }
    }
  }
  static onPlayerJoin(player) {
    if (this._targetPlayer) {
      TheBloop.spawn(player, false);
      return;
    }
    this.cleanupAllBloopEntities();
    this._targetPlayer = player;
    this._breadcrumbTimer = 0;
    if (world14.getDifficulty() === Difficulty.Peaceful) {
      player.sendMessage({ rawtext: [{ translate: "ui.mythicus_blp.peaceful_disabled" }] });
      return;
    }
    EnvironmentScanner.start(player);
    TheBloop.spawn(player);
    const savedAggression = world14.getDynamicProperty(PROP_BLOOP_AGGRESSION);
    if (typeof savedAggression === "number") {
      TheBloop.aggression = savedAggression;
    }
  }
  static onPlayerLeave(playerId) {
    BloopSpawnConditions.cleanupPlayer(playerId);
    BloopActivityFactors.cleanupPlayer(playerId);
    addonFogs.cleanupPlayer(playerId);
    if (this._targetPlayer?.id !== playerId) {
      TheBloop.despawnForPlayer(playerId);
      return;
    }
    SplineNetwork.forceSave();
    EnvironmentScanner.stop();
    if (this._bloopActive) {
      this.deactivateBloop();
    }
    TheBloop.despawnAll();
    BloopStateMachine.fullReset();
    this.cleanupAllBloopEntities();
    this._targetPlayer = null;
  }
  static startTickLoop() {
    this._tickCallback = system9.runInterval(() => {
      this.tick();
    }, 1);
  }
  static tick() {
    if (bloopCtx.retargetTo?.isValid) {
      this._targetPlayer = bloopCtx.retargetTo;
      TheBloop.setTargetPlayerId(bloopCtx.retargetTo.id);
      bloopCtx.retargetTo = null;
    }
    if (!this._targetPlayer) {
      this.rerollTarget();
      if (!this._targetPlayer) return;
    }
    if (!this._targetPlayer.isValid) {
      return;
    }
    const deltaSeconds = 0.05;
    if (TheBloop.debugMode) {
      this.tickDebugMode(deltaSeconds);
      return;
    }
    const allPlayers = world14.getAllPlayers();
    const eligiblePlayers = this.getEligiblePlayers(allPlayers);
    for (const player of eligiblePlayers) {
      BloopSpawnConditions.updateTimeTracking(player);
      BloopActivityFactors.updateTracking(player, deltaSeconds);
    }
    if (!isValidLocation(this._targetPlayer.location, this._targetPlayer.dimension)) {
      return;
    }
    const isInOverworld = this._targetPlayer.dimension.id === MinecraftDimensionTypes.Overworld;
    if (!isInOverworld) {
      if (this._bloopActive) {
        TheBloop.isVisible = false;
      }
      this.rerollTarget();
      return;
    }
    if (world14.getDifficulty() === Difficulty.Peaceful) {
      if (this._bloopActive) {
        this.deactivateBloop();
      }
      return;
    }
    const playerLocation = this._targetPlayer.location;
    const playerBlock = safeGetBlock(this._targetPlayer.dimension, playerLocation);
    if (!playerBlock) return;
    if (this._bloopActive && !TheBloop.isSpawned) {
      const loc = this._targetPlayer.location;
      const blockPos = {
        x: Math.floor(loc.x),
        y: Math.floor(loc.y),
        z: Math.floor(loc.z)
      };
      const testBlock = safeGetBlock(this._targetPlayer.dimension, blockPos);
      if (testBlock) {
        TheBloop.spawn(this._targetPlayer);
      }
    }
    if (!EnvironmentScanner.isActive) {
      EnvironmentScanner.start(this._targetPlayer);
    }
    EnvironmentScanner.update(this._targetPlayer);
    SplineNetwork.update(eligiblePlayers);
    this._breadcrumbTimer += deltaSeconds;
    if (this._breadcrumbTimer >= _BloopManager.BREADCRUMB_INTERVAL) {
      this._breadcrumbTimer = 0;
      SplineNetwork.placeHuntBreadcrumb(this._targetPlayer);
    }
    if (this._debugSplines) {
      SplineNetwork.debugVisualize(this._targetPlayer);
    }
    const conditions = BloopSpawnConditions.checkConditions(this._targetPlayer);
    if (conditions.canSpawn && !this._bloopActive && !this.isBloopDead) {
      this.activateBloop();
    }
    if (!TheBloop.isSpawned || !TheBloop.entity) {
      return;
    }
    if (!TheBloop.entity.isValid) {
      TheBloop.isSpawned = false;
      return;
    }
    this.respawnIfTooFar(allPlayers);
    if (this._bloopActive) {
      this._surfaceYTick++;
      if (this._surfaceYTick >= 5) {
        this._surfaceYTick = 0;
        TheBloop.updateSurfaceDepth(this._targetPlayer.dimension);
      }
      const prevState = BloopStateMachine.currentState;
      BloopStateMachine.update(this._targetPlayer, deltaSeconds);
      if (prevState !== "standby" /* Standby */ && BloopStateMachine.currentState === "standby" /* Standby */) {
        this.rerollTarget();
      }
    }
    for (const player of allPlayers) {
      let entity = TheBloop.entityForPlayer(player.id);
      const inLoadedChunk = !!entity?.isValid && isEntityInLoadedChunk(entity);
      const isNonTarget = player.id !== this._targetPlayer?.id;
      let isStranded = false;
      if (inLoadedChunk && isNonTarget) {
        const ep = entity.location;
        const pp = player.location;
        const dx = ep.x - pp.x;
        const dz = ep.z - pp.z;
        isStranded = dx * dx + dz * dz > ENTITY_TELEPORT_THRESHOLD * ENTITY_TELEPORT_THRESHOLD;
      }
      if (!entity?.isValid || !inLoadedChunk || isStranded) {
        TheBloop.despawnForPlayer(player.id);
        if (player.dimension.id === MinecraftDimensionTypes.Overworld) {
          entity = TheBloop.spawn(player, false) ?? void 0;
        }
        if (!entity) continue;
      }
      player.setPropertyOverrideForEntity(entity, PROP_IS_OWNER, true);
      TheBloop.repositionBehindPlayerIfNeeded(player);
      TheBloop.updateEntityRelativeToPlayer(player);
    }
  }
  static tickDebugMode(deltaSeconds) {
    if (!this._targetPlayer) return;
    if (!TheBloop.isSpawned || !TheBloop.entityForPlayer(this._targetPlayer.id)) {
      TheBloop.spawn(this._targetPlayer);
    }
    if (!TheBloop.entityForPlayer(this._targetPlayer.id)?.isValid) {
      return;
    }
    TheBloop.updateDebugMode(this._targetPlayer, deltaSeconds);
    this.respawnIfTooFar();
    TheBloop.updateEntityRelativeToPlayer(this._targetPlayer);
  }
  static respawnIfTooFar(players = world14.getAllPlayers()) {
    if (!isEntityInLoadedChunk(TheBloop.entity)) {
      TheBloop.repositionEntityTo(this._targetPlayer.location);
    } else {
      const entityPos = TheBloop.entity.location;
      const playerPos = this._targetPlayer.location;
      const dx = entityPos.x - playerPos.x;
      const dz = entityPos.z - playerPos.z;
      const distanceSq = dx * dx + dz * dz;
      if (distanceSq > ENTITY_TELEPORT_THRESHOLD * ENTITY_TELEPORT_THRESHOLD) {
        TheBloop.repositionEntityTo(this._targetPlayer.location);
      }
    }
    for (const player of players) {
      if (player.id === this._targetPlayer.id) continue;
      const entity = TheBloop.entityForPlayer(player.id);
      if (!entity?.isValid) continue;
      if (!isEntityInLoadedChunk(entity)) {
        TheBloop.teleportEntityForPlayer(player.id, player.location);
        continue;
      }
      const nonTargetEntityPos = entity.location;
      const nonTargetPlayerPos = player.location;
      const ndx = nonTargetEntityPos.x - nonTargetPlayerPos.x;
      const ndz = nonTargetEntityPos.z - nonTargetPlayerPos.z;
      const nonTargetDistanceSq = ndx * ndx + ndz * ndz;
      if (nonTargetDistanceSq > ENTITY_TELEPORT_THRESHOLD * ENTITY_TELEPORT_THRESHOLD) {
        TheBloop.teleportEntityForPlayer(player.id, player.location);
      }
    }
  }
  static getEligiblePlayers(players = world14.getAllPlayers()) {
    return players.filter((player) => {
      if (!player.isValid) return false;
      if (player.dimension.id !== MinecraftDimensionTypes.Overworld) return false;
      const mode = player.getGameMode();
      if (mode === GameMode.Creative || mode === GameMode.Spectator) return false;
      return true;
    });
  }
  static rerollTarget() {
    const eligible = this.getEligiblePlayers();
    if (eligible.length === 0) return;
    const picked = eligible[Math.floor(Math.random() * eligible.length)];
    this._targetPlayer = picked;
    TheBloop.setTargetPlayerId(picked.id);
  }
  static get isBloopDead() {
    return world14.getDynamicProperty(PROP_BLOOP_ALIVE) === false;
  }
  static activateBloop() {
    if (this.isBloopDead) {
      return;
    }
    this._bloopActive = true;
    BloopStateMachine.reset();
    bloopCtx.genericCooldownTimer = 60;
    const cfg = getBloopWorldConfig();
    const m = cfg.cooldownMultiplier;
    bloopCtx.config.hauntToThreatenThreshold = cfg.hauntToThreatenThreshold;
    bloopCtx.config.threatenToHuntThreshold = cfg.threatenToHuntThreshold;
    bloopCtx.HAUNT_AGGRESSION_DAMAGE = cfg.proximityDamageAmount;
    bloopCtx.HAUNT_GAZE_AGGRESSION_ENABLED = cfg.gazeAggressionEnabled;
    bloopCtx.HAUNT_GAZE_AGGRESSION_RATE = cfg.gazeAggressionRate;
    bloopCtx.enableCinematicHunt = cfg.cinematicHuntEnabled;
    bloopCtx.enableVillageDemolish = cfg.villageDemolishEnabled;
    bloopCtx.enableVillagerBoat = cfg.villagerBoatEnabled;
    bloopCtx.enableAudioHaunt = cfg.audioHauntEnabled;
    bloopCtx.DEEP_SEA_ANIMAL_KILL_AGGRESSION = cfg.animalKillAggressionAmount;
    bloopCtx.DEEP_OCEAN_AGGRESSION_RATE = cfg.deepOceanAggressionRate;
    bloopCtx.SUBMARINE_MOVING_AGGRESSION_RATE = cfg.submarineAggressionRate;
    bloopCtx.GENERIC_COOLDOWN_HIGH_MIN = Math.round(30 * m);
    bloopCtx.GENERIC_COOLDOWN_HIGH_MAX = Math.round(60 * m);
    bloopCtx.GENERIC_COOLDOWN_MEDIUM_MIN = Math.round(60 * m);
    bloopCtx.GENERIC_COOLDOWN_MEDIUM_MAX = Math.round(120 * m);
    bloopCtx.GENERIC_COOLDOWN_LOW_MIN = Math.round(120 * m);
    bloopCtx.GENERIC_COOLDOWN_LOW_MAX = Math.round(240 * m);
    if (this._targetPlayer) {
      const playerPos = this._targetPlayer.location;
      const offsetX = playerPos.x + 160;
      const offsetZ = playerPos.z;
      const seaSurface = 62;
      TheBloop.position = {
        x: offsetX,
        y: seaSurface,
        z: offsetZ
      };
      TheBloop.startHunting(this._targetPlayer.id);
    }
  }
  static deactivateBloop() {
    this._bloopActive = false;
    SplineNetwork.forceSave();
    EnvironmentScanner.forceSave();
    TheBloop.stopHunting();
    TheBloop.isSpawned = false;
    BloopStateMachine.reset();
    TheBloop.position = { x: 0, y: 10, z: 0 };
  }
  static get isBloopActive() {
    return this._bloopActive;
  }
  static get debugSplines() {
    return this._debugSplines;
  }
  static set debugSplines(v) {
    this._debugSplines = v;
  }
  static get currentState() {
    return BloopStateMachine.currentState;
  }
  static teleportPlayerToBloopArena(player, endCurrentState = true) {
    const health = player.getComponent(EntityHealthComponent.componentId);
    if (!health || health.currentValue <= 0) return;
    void this._doTeleportToBloopArena(player, endCurrentState);
  }
  static async _doTeleportToBloopArena(player, endCurrentState = true) {
    const dim = world14.getDimension(DIMENSION_BLOOP_CORE);
    const arenaLoc = DungeonProgress.isBossAlive ? DungeonProgress.dungeonLocation ?? DUNGEON_LOCATION : DungeonProgress.nextDungeonLocation;
    const loc = player.location;
    player.setDynamicProperty(
      PROP_RETURN_LOCATION,
      JSON.stringify({ x: loc.x, y: loc.y, z: loc.z, dimension: player.dimension.id })
    );
    if (endCurrentState) {
      BloopStateMachine.transitionTo("standby" /* Standby */, player);
    }
    player.addEffect(MinecraftEffectTypes.Darkness, ARENA_EFFECT_TICKS, { amplifier: 0, showParticles: false });
    player.addEffect(MinecraftEffectTypes.Blindness, ARENA_EFFECT_TICKS, { amplifier: 0, showParticles: false });
    player.tryTeleport({ x: arenaLoc.x, y: arenaLoc.y + 2, z: arenaLoc.z }, { dimension: dim });
    if (endCurrentState) {
      TheBloop.despawnAll();
    } else {
      TheBloop.despawnForPlayer(player.id);
      if (this._targetPlayer?.id === player.id) {
        const substitute = this.getEligiblePlayers().find((p) => p.id !== player.id);
        if (substitute && TheBloop.entityForPlayer(substitute.id)?.isValid) {
          this._targetPlayer = substitute;
          TheBloop.setTargetPlayerId(substitute.id);
          TheBloop.isSpawned = true;
        }
      }
    }
    if (!DungeonProgress.isBossAlive) {
      const tickingAreaId = `${DIMENSION_BLOOP_CORE}_arena`;
      const margin = 128;
      await world14.tickingAreaManager.createTickingArea(tickingAreaId, {
        dimension: dim,
        from: { x: arenaLoc.x - margin, y: arenaLoc.y - 16, z: arenaLoc.z - margin },
        to: { x: arenaLoc.x + margin, y: arenaLoc.y + 64, z: arenaLoc.z + margin }
      });
      world14.structureManager.placeJigsaw(CLEAR_STRUCTURE_DUNGEON, CLEAR_STRUCTURE_DUNGEON, 4, dim, arenaLoc);
      world14.structureManager.placeJigsaw(STRUCTURE_DUNGEON, STRUCTURE_DUNGEON, 5, dim, arenaLoc);
      DungeonProgress.notifyDungeonRegenerated(arenaLoc);
      world14.tickingAreaManager.removeTickingArea(tickingAreaId);
    }
    if (player.isValid) {
      InnerBloopManager.onPlayerArrived(player);
    }
  }
  static shutdown() {
    if (this._tickCallback !== null) {
      system9.clearRun(this._tickCallback);
      this._tickCallback = null;
    }
    SplineNetwork.forceSave();
    EnvironmentScanner.stop();
    BloopStateMachine.reset();
    TheBloop.despawnAll();
    this._targetPlayer = null;
    this._bloopActive = false;
  }
};
world14.afterEvents.worldLoad.subscribe(() => {
  world14.getDynamicProperty(PROP_BLOOP_ALIVE) ?? world14.setDynamicProperty(PROP_BLOOP_ALIVE, true);
});

// data/modules/the_bloop/bloop/splash_vfx.ts
function splash_vfx(location, dimension) {
  safeSpawnParticle(dimension, "mythicus_blp:bloop_splash_emitter", location);
}

// data/modules/the_bloop/bloop/bloop_state_machine/states/cinematic_hunt.ts
var OVERHEAD_CAMERA_HEIGHT = 20;
var CAMERA_EASE_DURATION = 1;
var CAPTURED_CAMERA_HEIGHT = 70;
var CAPTURED_CAMERA_PULLBACK = 16;
var CAPTURED_CAMERA_PITCH = 65;
var STRIKE_CAMERA_EASE = 3.2;
var DESCENT_CAMERA_HEIGHT = 15;
var DESCENT_CAMERA_PULLBACK = 65;
var DESCENT_CAMERA_PITCH = 15;
var DESCENT_CAMERA_EASE = 2.5;
var ORBIT_RADIUS = 10;
var ORBIT_SPEED = Math.PI / 200;
var ORBIT_SPIRAL_DURATION = 2;
var HUNT_RADIUS = 8;
var VISIBLE_TIME = 2;
var STRIKE_TIME = 6;
var HUNT_DURATION = 10;
function isPlayerInMythicusDeepOcean(player) {
  return player.dimension.getBiome(player.location).id === "mythicus_blp:deep_ocean";
}
function isPlayerInZone(player) {
  if (!bloopCtx.cinematicHuntCenter) return false;
  const dx = player.location.x - bloopCtx.cinematicHuntCenter.x;
  const dz = player.location.z - bloopCtx.cinematicHuntCenter.z;
  return dx * dx + dz * dz <= HUNT_RADIUS * HUNT_RADIUS;
}
function setOverheadCamera(player, eased) {
  if (!player?.isValid) return;
  if (eased) {
    player.runCommand(`camera @s set minecraft:free ease ${CAMERA_EASE_DURATION} linear pos ~0 ~${OVERHEAD_CAMERA_HEIGHT} ~0 rot 90 90`);
  } else {
    player.runCommand(`camera @s set minecraft:free pos ~0 ~${OVERHEAD_CAMERA_HEIGHT} ~0 rot 90 0`);
  }
}
var orbitAngle = 0;
var orbitSpiralTimer = 0;
function setOrbitCamera(player) {
  if (!player?.isValid || !bloopCtx.cinematicHuntCenter) return;
  const t = Math.min(orbitSpiralTimer / ORBIT_SPIRAL_DURATION, 1);
  const radius = ORBIT_RADIUS * t;
  const center = bloopCtx.cinematicHuntCenter;
  const camX = (center.x + radius * Math.cos(orbitAngle)).toFixed(2);
  const camY = (center.y + OVERHEAD_CAMERA_HEIGHT).toFixed(2);
  const camZ = (center.z + radius * Math.sin(orbitAngle)).toFixed(2);
  const pitch = Math.atan2(OVERHEAD_CAMERA_HEIGHT, radius || 1e-3) * (180 / Math.PI);
  const yaw = Math.atan2(Math.cos(orbitAngle), -Math.sin(orbitAngle)) * (180 / Math.PI);
  player.runCommand(
    `camera @s set minecraft:free ease 0.15 linear pos ${camX} ${camY} ${camZ} rot ${pitch.toFixed(1)} ${yaw.toFixed(1)}`
  );
}
function clearCamera(player) {
  if (!player?.isValid) return;
  player.runCommand("camera @s clear");
}
function spawnZoneParticle(player) {
  if (!bloopCtx.cinematicHuntCenter) return;
  const molang = new MolangVariableMap2();
  molang.setFloat("variable.radius", HUNT_RADIUS);
  const pos = {
    x: bloopCtx.cinematicHuntCenter.x,
    y: bloopCtx.cinematicHuntCenter.y - 1,
    z: bloopCtx.cinematicHuntCenter.z
  };
  safeSpawnParticle(player.dimension, PARTICLE_ATTACK_BUBBLES, pos, molang);
}
function triggerStrike(player) {
  if (!bloopCtx.cinematicHuntCenter) return;
  bloopCtx.cinematicHuntStruck = true;
  const center = bloopCtx.cinematicHuntCenter;
  TheBloop.position = { x: center.x, y: center.y, z: center.z };
  TheBloop.isVisible = true;
}
var cinematicHuntHandlers = {
  onEnter(player, transitionTo) {
    if (bloopCtx.forceCinematicHunt) {
      bloopCtx.forceCinematicHunt = false;
    } else if (!BloopAggressionFactors.isNearOceanSurface(player) || !isPlayerInMythicusDeepOcean(player)) {
      transitionTo("hunt" /* Hunt */, player);
      return;
    }
    bloopCtx.cinematicHuntCenter = { ...player.location };
    bloopCtx.cinematicHuntTimer = 0;
    bloopCtx.cinematicHuntStruck = false;
    orbitAngle = 0;
    orbitSpiralTimer = 0;
    safePlaySound(player.dimension, "mythicus_blp:hunt.cinematic_foley", bloopCtx.cinematicHuntCenter, { volume: 3 });
    TheBloop.repositionEntityTo(bloopCtx.cinematicHuntCenter);
    if (bloopCtx.huntFogPlayers.length === 0) {
      const origin = player.location;
      const radiusSq = bloopCtx.HUNT_FOG_RADIUS * bloopCtx.HUNT_FOG_RADIUS;
      for (const p of world15.getAllPlayers()) {
        const dx = p.location.x - origin.x;
        const dz = p.location.z - origin.z;
        if (dx * dx + dz * dz <= radiusSq) {
          p.addTag("mythicus_blp:cinematic_fog");
          bloopCtx.huntFogPlayers.push(p);
        }
      }
    }
    for (const p of bloopCtx.huntFogPlayers) {
      if (isPlayerInZone(p)) {
        setOverheadCamera(p, true);
      }
      p.playSound("mythicus_blp:hunt_music.cinematic", { volume: 1 });
    }
  },
  onExit(player, _transitionTo) {
    const toTransport = bloopCtx.cinematicHuntCapturedPlayers.splice(0);
    const pollId = system10.runInterval(() => {
      if (bloopCtx.currentState !== "standby" /* Standby */) return;
      system10.clearRun(pollId);
      for (const captured of toTransport) {
        if (captured.isValid) {
          BloopManager.teleportPlayerToBloopArena(captured);
          captured.playSound("mythicus_blp:hunt_music.end", { volume: 1 });
          if (player.isValid) player.runCommand("stopsound @s mythicus_blp:hunt_music.main");
        }
      }
    }, 1);
    bloopCtx.cinematicHuntCenter = null;
    bloopCtx.cinematicHuntTimer = 0;
    bloopCtx.cinematicHuntStruck = false;
    bloopCtx.cinematicHuntVisible = false;
    bloopCtx.cinematicHuntCameraActive = false;
    TheBloop.isBreaching = false;
    TheBloop.isVisible = false;
    TheBloop.aggression = 50;
    for (const p of bloopCtx.huntFogPlayers) {
      if (!p.isValid) continue;
      p.removeTag("mythicus_blp:cinematic_fog");
      clearCamera(p);
    }
    bloopCtx.huntFogPlayers = [];
  },
  onUpdate(player, _transitionTo) {
    bloopCtx.cinematicHuntTimer += 0.05;
    let anyInZone = false;
    for (const p of bloopCtx.huntFogPlayers) {
      if (!p.isValid) continue;
      const inZone = isPlayerInZone(p);
      if (inZone) {
        anyInZone = true;
        if (bloopCtx.cinematicHuntTimer > CAMERA_EASE_DURATION && !bloopCtx.cinematicHuntStruck) {
          setOrbitCamera(p);
        }
      } else {
        clearCamera(p);
      }
    }
    bloopCtx.cinematicHuntCameraActive = anyInZone;
    if (anyInZone && bloopCtx.cinematicHuntTimer > CAMERA_EASE_DURATION && !bloopCtx.cinematicHuntStruck) {
      orbitSpiralTimer += 0.05;
      orbitAngle += ORBIT_SPEED;
    }
    if (!bloopCtx.cinematicHuntStruck && Math.floor(bloopCtx.cinematicHuntTimer) > Math.floor(bloopCtx.cinematicHuntTimer - 0.05)) {
      spawnZoneParticle(player);
    }
    for (const p of bloopCtx.huntFogPlayers) {
      if (!p.isValid) continue;
      TheBloop.updateEntityRelativeToPlayer(p);
    }
  },
  Timeline: [
    {
      time: VISIBLE_TIME,
      action(player) {
        if (!bloopCtx.cinematicHuntCenter) return;
        const center = bloopCtx.cinematicHuntCenter;
        TheBloop.position = { x: center.x, y: center.y, z: center.z };
        TheBloop.isBreaching = true;
        system10.runTimeout(() => {
          TheBloop.isVisible = true;
          bloopCtx.cinematicHuntVisible = true;
        }, 2);
      }
    },
    {
      time: STRIKE_TIME,
      action(player) {
        triggerStrike(player);
        bloopCtx.cinematicHuntCapturedPlayers = world15.getAllPlayers().filter(isPlayerInZone);
        const invisTicks = Math.round((HUNT_DURATION - STRIKE_TIME) * 20);
        const strikeYaw = Math.atan2(Math.cos(orbitAngle), -Math.sin(orbitAngle)) * (180 / Math.PI);
        for (const captured of bloopCtx.cinematicHuntCapturedPlayers) {
          if (!captured?.isValid) continue;
          captured.addEffect(MinecraftEffectTypes.Invisibility, invisTicks, { showParticles: false });
          captured.addEffect(MinecraftEffectTypes.Slowness, invisTicks, { showParticles: false, amplifier: 10 });
          captured.runCommand(
            `camera @s set minecraft:free ease ${STRIKE_CAMERA_EASE} linear pos ~0 ~${CAPTURED_CAMERA_HEIGHT} ~${CAPTURED_CAMERA_PULLBACK} rot ${CAPTURED_CAMERA_PITCH} ${strikeYaw.toFixed(1)}`
          );
        }
        const center = bloopCtx.cinematicHuntCenter;
        if (center) {
          splash_vfx(center, player.dimension);
        }
      }
    },
    {
      time: STRIKE_TIME + 2,
      action(_player) {
        const descentYaw = Math.atan2(Math.cos(orbitAngle), -Math.sin(orbitAngle)) * (180 / Math.PI);
        for (const captured of bloopCtx.cinematicHuntCapturedPlayers) {
          if (!captured?.isValid) continue;
          captured.runCommand(
            `camera @s set minecraft:free ease ${DESCENT_CAMERA_EASE} linear pos ~0 ~${DESCENT_CAMERA_HEIGHT} ~${DESCENT_CAMERA_PULLBACK} rot ${DESCENT_CAMERA_PITCH} ${descentYaw.toFixed(1)}`
          );
        }
      }
    },
    {
      time: STRIKE_TIME + 3,
      action(player, _transitionTo) {
        const center = bloopCtx.cinematicHuntCenter;
        if (!center) return;
        const splashLocation = { x: center.x, y: center.y, z: center.z + 10 };
        splash_vfx(splashLocation, player.dimension);
        for (const captured of bloopCtx.cinematicHuntCapturedPlayers) {
          if (!captured?.isValid) continue;
          captured.runCommand(
            `camera @s fade color 0 0 0`
          );
        }
      }
    },
    {
      time: HUNT_DURATION,
      action(player, transitionTo) {
        transitionTo("standby" /* Standby */, player);
      }
    }
  ]
};

// data/modules/the_bloop/bloop/bloop_state_machine/states/haunt.ts
import { world as world17 } from "@minecraft/server";

// data/lib/lerp.ts
function lerp(a, b, t) {
  return a + (b - a) * t;
}

// data/modules/camera_shake/initialize.ts
import { world as world16 } from "@minecraft/server";
var CAMERA_SHAKE_PROPERTY = "mythicus:enable_camera_shake";
world16.afterEvents.playerSpawn.subscribe((e) => {
  const enabled = e.player.getDynamicProperty(CAMERA_SHAKE_PROPERTY);
  if (enabled == void 0) {
    e.player.setDynamicProperty(CAMERA_SHAKE_PROPERTY, true);
  }
});

// data/modules/camera_shake/camera_shake.ts
function applyCameraShake(player, intensity, duration, type2 = "positional") {
  const enabled = player.getDynamicProperty(CAMERA_SHAKE_PROPERTY);
  if (!enabled) {
    return;
  }
  player.runCommand(
    `camerashake add @s ${intensity} ${duration} ${type2}`
  );
}
function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}
function applyProximityCameraShake(player, source, maxDistance, minIntensity, maxIntensity, duration, type2 = "positional") {
  const distSq2 = distanceSquared(
    player.location,
    source
  );
  const maxDistSq = maxDistance * maxDistance;
  if (distSq2 > maxDistSq) {
    return;
  }
  const distance = Math.sqrt(distSq2);
  const t = 1 - distance / maxDistance;
  const falloff = t * t;
  const intensity = lerp(
    minIntensity,
    maxIntensity,
    falloff
  );
  applyCameraShake(
    player,
    intensity,
    duration,
    type2
  );
}

// data/modules/the_bloop/bloop/bloop_state_machine/bystander_message.ts
var BYSTANDER_PREFIX_KEY = "ui.mythicus_blp.bystander_prefix";
function sendBystanderMessage(targetPlayer, bystanders, phraseKeys) {
  if (phraseKeys.length === 0) return;
  const randomKey = phraseKeys[Math.floor(Math.random() * phraseKeys.length)];
  for (const p of bystanders) {
    if (p.id === targetPlayer.id || !p.isValid) continue;
    p.sendMessage({ rawtext: [
      { translate: BYSTANDER_PREFIX_KEY },
      { text: " " },
      { translate: randomKey }
    ] });
  }
}

// data/modules/the_bloop/bloop/bloop_state_machine/states/haunt.ts
var HAUNT_GAZE_AGGRESSION_CAP = 50;
var hauntHandlers = {
  onEnter(player, transitionTo) {
    TheBloop.isVisible = false;
    bloopCtx.fadeOutTimer = 0;
    bloopCtx.fadeOutStarted = false;
    bloopCtx.isAggravatedDuringHaunt = false;
    bloopCtx.hauntAggressionDamageTimer = 0;
    bloopCtx.hauntAggressionShakeTimer = 0;
    if (!TheBloop.isSpawned) {
      TheBloop.spawn(player);
    }
    if (TheBloop.entity?.isValid) {
      safeTeleport(TheBloop.entity, player.location);
    }
    const bystanderPhraseKeys = [
      "ui.mythicus_blp.villager_boat.bystander.0",
      "ui.mythicus_blp.villager_boat.bystander.1",
      "ui.mythicus_blp.villager_boat.bystander.2",
      "ui.mythicus_blp.villager_boat.bystander.3",
      "ui.mythicus_blp.villager_boat.bystander.4",
      "ui.mythicus_blp.villager_boat.bystander.5"
    ];
    sendBystanderMessage(player, world17.getAllPlayers(), bystanderPhraseKeys);
    const discoveredSpline = SplineNetwork.getRouteForHaunt(player, 102, 224);
    if (discoveredSpline) {
      for (const p of player.dimension.getPlayers()) {
        p.playSound("mythicus_blp:bloop.threaten.bloop");
      }
      completeHauntWithSpline(player, discoveredSpline);
      return;
    }
    transitionTo("audio_haunt" /* AudioHaunt */, player);
  },
  onUpdate(player, transitionTo) {
    const deltaTime = 0.05;
    if (bloopCtx.isAggravatedDuringHaunt) {
      updateHauntAggravation(player, deltaTime);
    }
    if (TheBloop.isFollowingSpline) {
      const newPos = TheBloop.updateSplineMovement(deltaTime);
      if (newPos) {
        TheBloop.updateEntityRelativeToPlayer(player);
        if (!bloopCtx.isAggravatedDuringHaunt && TheBloop.splineState === "swimming") {
          const triggered = findPlayerInHauntRadius();
          if (triggered) {
            bloopCtx.isAggravatedDuringHaunt = true;
            bloopCtx.retargetTo = triggered;
            transitionTo("roar" /* Roar */, triggered);
          }
        }
        if (TheBloop.splineState === "swimming") {
          checkGazeAggression(player, deltaTime);
        }
        if (!bloopCtx.fadeOutStarted && TheBloop.splineState === "submerging" && TheBloop.splinePhaseTimer >= 2) {
          bloopCtx.fadeOutStarted = true;
          bloopCtx.fadeOutTimer = 0;
          TheBloop.startFadeOut();
        }
      } else {
        if (!bloopCtx.fadeOutStarted) {
          bloopCtx.fadeOutStarted = true;
          bloopCtx.fadeOutTimer = 0;
          TheBloop.startFadeOut();
        }
      }
      return;
    }
    if (bloopCtx.fadeOutStarted) {
      bloopCtx.fadeOutTimer += deltaTime;
      if (bloopCtx.fadeOutTimer >= bloopCtx.FADE_OUT_TIME) {
        TheBloop.endHaunt();
        transitionTo("standby" /* Standby */, player);
      }
      return;
    }
    if (bloopCtx.fsmContext.timeInState >= 8) {
      bloopCtx.fadeOutStarted = true;
      bloopCtx.fadeOutTimer = 0;
      TheBloop.startFadeOut();
      return;
    }
  },
  onExit(_player, _transitionTo) {
    if (TheBloop.isFollowingSpline) {
      TheBloop.clearSpline();
    }
    bloopCtx.isAggravatedDuringHaunt = false;
    bloopCtx.hauntAggressionDamageTimer = 0;
    bloopCtx.hauntAggressionShakeTimer = 0;
    if (bloopCtx.preAggravationSplineSpeed > 0) {
      TheBloop.splineSpeed = bloopCtx.preAggravationSplineSpeed;
      bloopCtx.preAggravationSplineSpeed = 0;
    }
  }
};
function completeHauntWithSpline(player, discovered) {
  TheBloop.position = discovered.startPos;
  TheBloop.setSpline(discovered.spline);
  TheBloop.updateEntityRelativeToPlayer(player);
  if (!bloopCtx.hasRevealedBloop) {
    bloopCtx.hasRevealedBloop = true;
  }
  TheBloop.isVisible = true;
}
function findPlayerInHauntRadius() {
  const bloopPos = TheBloop.position;
  let closestPlayer = null;
  let closestDistance = Infinity;
  for (const player of world17.getAllPlayers()) {
    if (!player.isValid) continue;
    if (player.dimension.id !== MinecraftDimensionTypes.Overworld) continue;
    const dx = player.location.x - bloopPos.x;
    const dy = player.location.y - bloopPos.y;
    const dz = player.location.z - bloopPos.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (distance <= bloopCtx.HAUNT_AGGRESSION_RADIUS && distance < closestDistance) {
      closestDistance = distance;
      closestPlayer = player;
    }
  }
  return closestPlayer;
}
function checkGazeAggression(player, deltaTime) {
  if (!bloopCtx.HAUNT_GAZE_AGGRESSION_ENABLED) return;
  if (TheBloop.aggression >= HAUNT_GAZE_AGGRESSION_CAP) return;
  const bloopPos = TheBloop.position;
  const playerPos = player.location;
  const rotation = player.getRotation();
  const dx = bloopPos.x - playerPos.x;
  const dz = bloopPos.z - playerPos.z;
  const angleToBloop = Math.atan2(-dx, dz) * (180 / Math.PI);
  let yawDiff = Math.abs(rotation.y - angleToBloop);
  if (yawDiff > 180) yawDiff = 360 - yawDiff;
  if (yawDiff < bloopCtx.HAUNT_GAZE_CONE_DEG) {
    if (!hasLineOfSightToBloop(player, bloopPos)) return;
    TheBloop.increaseAggression(bloopCtx.HAUNT_GAZE_AGGRESSION_RATE * deltaTime);
  }
}
function hasLineOfSightToBloop(player, bloopPos) {
  const eyePos = {
    x: player.location.x,
    y: player.location.y + 1.62,
    z: player.location.z
  };
  const dx = bloopPos.x - eyePos.x;
  const dy = bloopPos.y - eyePos.y;
  const dz = bloopPos.z - eyePos.z;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (dist < 1) return true;
  if (!player.dimension.isChunkLoaded(bloopPos)) return false;
  const direction = { x: dx / dist, y: dy / dist, z: dz / dist };
  const hit = safeGetBlockFromRay(player.dimension, eyePos, direction, {
    includeLiquidBlocks: false,
    includePassableBlocks: false,
    maxDistance: dist
  });
  return !hit;
}
function updateHauntAggravation(player, deltaTime) {
  const bloopPos = TheBloop.position;
  const dx = player.location.x - bloopPos.x;
  const dy = player.location.y - bloopPos.y;
  const dz = player.location.z - bloopPos.z;
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (distance > bloopCtx.HAUNT_AGGRESSION_RADIUS) {
    return;
  }
  bloopCtx.hauntAggressionDamageTimer += deltaTime;
  bloopCtx.hauntAggressionShakeTimer += deltaTime;
  if (bloopCtx.hauntAggressionDamageTimer >= bloopCtx.HAUNT_AGGRESSION_DAMAGE_INTERVAL) {
    bloopCtx.hauntAggressionDamageTimer = 0;
    if (player?.isValid) {
      player.applyDamage(bloopCtx.HAUNT_AGGRESSION_DAMAGE);
    }
  }
  if (bloopCtx.hauntAggressionShakeTimer >= bloopCtx.HAUNT_AGGRESSION_SHAKE_INTERVAL) {
    bloopCtx.hauntAggressionShakeTimer = 0;
    applyScreenShake(player, 0.6, 1);
  }
}
function applyScreenShake(player, intensity, duration) {
  applyCameraShake(player, intensity, duration);
}

// data/modules/the_bloop/bloop/bloop_state_machine/states/hunt.ts
import { world as world18 } from "@minecraft/server";
function findNearestPlayer(entity) {
  let nearest = null;
  let nearestDistSq = Infinity;
  const ePos = entity.location;
  for (const p of entity.dimension.getPlayers()) {
    if (!p.isValid) continue;
    const dx = p.location.x - ePos.x;
    const dy = p.location.y - ePos.y;
    const dz = p.location.z - ePos.z;
    const distSq2 = dx * dx + dy * dy + dz * dz;
    if (distSq2 < nearestDistSq) {
      nearestDistSq = distSq2;
      nearest = p;
    }
  }
  return nearest;
}
var huntHandlers = {
  onEnter(player, _transitionTo) {
    bloopCtx.huntTimer = 0;
    bloopCtx.huntPreSpawnTimer = 0;
    bloopCtx.huntRepositionCooldown = 10;
    bloopCtx.huntFade = 0;
    bloopCtx.huntFading = false;
    bloopCtx.huntSpeedTier = -1;
    bloopCtx.huntBlockBreaker = null;
    if (bloopCtx.huntEntity?.isValid) {
      player.addTag(TAG_BLOOP_HUNT_TARGET);
      bloopCtx.huntEntity.triggerEvent("mythicus_blp:attack");
      bloopCtx.huntEntitySpawned = true;
      bloopCtx.huntBlockBreaker = safeSpawnEntity(bloopCtx.huntEntity.dimension, ENTITY_BLOCK_BREAKER, bloopCtx.huntEntity.location) ?? null;
      return;
    }
    bloopCtx.huntEntity = null;
    bloopCtx.huntEntitySpawned = false;
    TheBloop.endHaunt();
    if (!selectHuntSpawnPosition(player)) return;
    if (bloopCtx.huntFogPlayers.length === 0) {
      const origin = player.location;
      const radiusSq = bloopCtx.HUNT_FOG_RADIUS * bloopCtx.HUNT_FOG_RADIUS;
      for (const p of world18.getAllPlayers()) {
        const dx = p.location.x - origin.x;
        const dz = p.location.z - origin.z;
        if (dx * dx + dz * dz <= radiusSq) {
          p.addTag("mythicus_blp:bloop_fog");
          bloopCtx.huntFogPlayers.push(p);
        }
      }
    }
  },
  onExit(player, _transitionTo) {
    bloopCtx.huntRepositionCooldown = 0;
    bloopCtx.huntSpawnPosition = null;
    bloopCtx.huntFading = false;
    if (bloopCtx.huntEntity?.isValid) {
      bloopCtx.huntEntity.remove();
    }
    bloopCtx.huntEntity = null;
    bloopCtx.huntTimer = 0;
    if (bloopCtx.huntBlockBreaker?.isValid) {
      bloopCtx.huntBlockBreaker.remove();
    }
    bloopCtx.huntBlockBreaker = null;
    for (const p of bloopCtx.huntFogPlayers) {
      if (!p.isValid) continue;
      p.removeTag("mythicus_blp:bloop_fog");
      p.removeTag(TAG_BLOOP_HUNT_TARGET);
      p.runCommand("stopsound @s mythicus_blp:hunt_music.main");
    }
    bloopCtx.huntFogPlayers = [];
    TheBloop.aggression = 50;
  },
  onUpdate(player, transitionTo) {
    const deltaTime = 0.05;
    if (!bloopCtx.huntFading) {
      bloopCtx.huntTimer += deltaTime;
    }
    if (!bloopCtx.huntEntitySpawned) {
      bloopCtx.huntPreSpawnTimer += deltaTime;
      if (bloopCtx.huntPreSpawnTimer < bloopCtx.PRE_SPAWN_DELAY) return;
      spawnHuntEntity(player, transitionTo);
      for (const p of bloopCtx.huntFogPlayers) {
        if (p.isValid) p.playSound("mythicus_blp:hunt_music.main", { volume: 1 });
      }
      return;
    }
    if (!bloopCtx.huntEntity?.isValid) {
      bloopCtx.huntEntity = null;
      transitionTo("standby" /* Standby */, player);
      return;
    }
    if (!isEntityInLoadedChunk(bloopCtx.huntEntity)) return;
    if (!bloopCtx.huntBlockBreaker?.isValid) {
      bloopCtx.huntBlockBreaker = safeSpawnEntity(bloopCtx.huntEntity.dimension, ENTITY_BLOCK_BREAKER, bloopCtx.huntEntity.location) ?? null;
    } else {
      safeTeleport(bloopCtx.huntBlockBreaker, bloopCtx.huntEntity.location);
    }
    const fadeDelta = 1 / bloopCtx.HUNT_FADE_DURATION * deltaTime;
    if (!bloopCtx.huntFading) {
      bloopCtx.huntFade = Math.min(bloopCtx.huntFade + fadeDelta, 1);
    } else {
      bloopCtx.huntFade = Math.max(bloopCtx.huntFade - fadeDelta, 0);
      if (bloopCtx.huntFade <= 0) {
        bloopCtx.huntEntity.remove();
        bloopCtx.huntEntity = null;
        transitionTo("standby" /* Standby */, player);
        return;
      }
    }
    bloopCtx.huntEntity.setProperty(PROP_FADE, bloopCtx.huntFade);
    if (bloopCtx.huntFading) return;
    const nearestPlayer = findNearestPlayer(bloopCtx.huntEntity);
    if (!nearestPlayer) return;
    if (!nearestPlayer.hasTag(TAG_BLOOP_HUNT_TARGET)) {
      for (const p of bloopCtx.huntFogPlayers) {
        if (p.isValid && p.hasTag(TAG_BLOOP_HUNT_TARGET)) {
          p.removeTag(TAG_BLOOP_HUNT_TARGET);
        }
      }
      nearestPlayer.addTag(TAG_BLOOP_HUNT_TARGET);
    }
    {
      const tier = Math.min(Math.floor(bloopCtx.huntTimer / bloopCtx.HUNT_DURATION * 4), 3);
      if (tier !== bloopCtx.huntSpeedTier) {
        bloopCtx.huntSpeedTier = tier;
        bloopCtx.huntEntity.triggerEvent(`mythicus_blp:speed_${tier}`);
      }
    }
    {
      const ePos = bloopCtx.huntEntity.location;
      const pPos = nearestPlayer.location;
      const targetYaw = Math.atan2(-(pPos.x - ePos.x), pPos.z - ePos.z) * (180 / Math.PI);
      const rot = bloopCtx.huntEntity.getRotation();
      const diff = ((targetYaw - rot.y) % 360 + 540) % 360 - 180;
      const maxStep = bloopCtx.HUNT_ENTITY_YAW_SPEED * deltaTime;
      const newYaw = rot.y + Math.max(-maxStep, Math.min(maxStep, diff));
      bloopCtx.huntEntity.setRotation({ x: rot.x, y: newYaw });
    }
    {
      const ePos = bloopCtx.huntEntity.location;
      const dy = nearestPlayer.location.y - ePos.y;
      if (Math.abs(dy) > 1) {
        bloopCtx.huntEntity.applyImpulse({ x: 0, y: dy > 0 ? bloopCtx.HUNT_Y_IMPULSE_STRENGTH : -bloopCtx.HUNT_Y_IMPULSE_STRENGTH, z: 0 });
      }
    }
    {
      const entityPos = bloopCtx.huntEntity.location;
      const playerPos = nearestPlayer.location;
      const dx = entityPos.x - playerPos.x;
      const dy = entityPos.y - playerPos.y;
      const dz = entityPos.z - playerPos.z;
      const CONTACT_RADIUS = 3;
      if (dx * dx + dy * dy + dz * dz <= CONTACT_RADIUS * CONTACT_RADIUS) {
        nearestPlayer.playSound("mythicus_blp:hunt_music.end", { volume: 1 });
        nearestPlayer.runCommand("stopsound @s mythicus_blp:hunt_music.main");
        BloopManager.teleportPlayerToBloopArena(nearestPlayer);
        return;
      }
    }
    if (bloopCtx.huntTimer >= bloopCtx.HUNT_DURATION) {
      bloopCtx.huntFading = true;
      return;
    }
    if (bloopCtx.huntRepositionCooldown > 0) {
      bloopCtx.huntRepositionCooldown -= deltaTime;
    } else {
      const entityPos = bloopCtx.huntEntity.location;
      const playerPos = nearestPlayer.location;
      const dx = entityPos.x - playerPos.x;
      const dz = entityPos.z - playerPos.z;
      if (dx * dx + dz * dz > bloopCtx.HUNT_REPOSITION_THRESHOLD * bloopCtx.HUNT_REPOSITION_THRESHOLD) {
        attemptRepositionBehindPlayer(nearestPlayer);
      }
    }
  }
};
function checkWaterColumn(player, candidateX, candidateZ) {
  const cx = Math.floor(candidateX);
  const cz = Math.floor(candidateZ);
  const dim = player.dimension;
  const scanTopY = 80;
  const scanBottomY = -20;
  let surface = -1;
  let floor = scanBottomY;
  let inWater = false;
  for (let y = scanTopY; y >= scanBottomY; y--) {
    const block = safeGetBlock(dim, { x: cx, y, z: cz });
    if (!block) continue;
    const isWater = block.typeId === MinecraftBlockTypes.Water || block.isLiquid;
    if (isWater && !inWater) {
      surface = y;
      inWater = true;
    } else if (!isWater && inWater) {
      floor = y + 1;
      break;
    }
  }
  if (!inWater || surface === -1) return { valid: false, spawnY: player.location.y };
  const depth = surface - floor + 1;
  const midY = Math.floor((surface + floor) / 2);
  return { valid: depth >= bloopCtx.HUNT_MIN_WATER_DEPTH, spawnY: midY };
}
function attemptRepositionBehindPlayer(player) {
  const yawRad = player.getRotation().y * (Math.PI / 180);
  const behindX = Math.sin(yawRad);
  const behindZ = -Math.cos(yawRad);
  const playerPos = player.location;
  const candidateX = playerPos.x + behindX * bloopCtx.HUNT_REPOSITION_OFFSET;
  const candidateZ = playerPos.z + behindZ * bloopCtx.HUNT_REPOSITION_OFFSET;
  const water = checkWaterColumn(player, candidateX, candidateZ);
  if (!water.valid) {
    bloopCtx.huntRepositionCooldown = 5;
    return;
  }
  if (!bloopCtx.huntEntity?.isValid) return;
  safeTeleport(bloopCtx.huntEntity, { x: candidateX, y: water.spawnY, z: candidateZ });
  bloopCtx.huntRepositionCooldown = bloopCtx.HUNT_REPOSITION_COOLDOWN;
}
function isChunkLoaded(player, pos) {
  return safeGetBlock(player.dimension, { x: Math.floor(pos.x), y: Math.floor(pos.y), z: Math.floor(pos.z) }) !== void 0;
}
function selectHuntSpawnPosition(player) {
  const playerPos = player.location;
  const ATTEMPTS = 12;
  for (const [minDist, maxDist] of [[64, 96], [32, 64]]) {
    for (let i = 0; i < ATTEMPTS; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const cx = playerPos.x + Math.cos(angle) * dist;
      const cz = playerPos.z + Math.sin(angle) * dist;
      if (!isChunkLoaded(player, { x: cx, y: playerPos.y, z: cz })) continue;
      const water = checkWaterColumn(player, cx, cz);
      if (water.valid) {
        return { x: cx, y: water.spawnY, z: cz };
      }
    }
  }
  return null;
}
function spawnHuntEntity(player, transitionTo) {
  const spawnPos = selectHuntSpawnPosition(player);
  if (!spawnPos) {
    transitionTo("standby" /* Standby */, player);
    return;
  }
  const spawned = safeSpawnEntity(player.dimension, ENTITY_BLOOP_HUNT, spawnPos);
  if (!spawned) {
    bloopCtx.huntEntity = null;
    transitionTo("standby" /* Standby */, player);
    return;
  }
  bloopCtx.huntEntity = spawned;
  player.addTag(TAG_BLOOP_HUNT_TARGET);
  bloopCtx.huntEntity.triggerEvent("mythicus_blp:attack");
  bloopCtx.huntEntitySpawned = true;
}
world18.afterEvents.entityLoad.subscribe((e) => {
  if (e.entity.typeId !== ENTITY_BLOOP_HUNT) return;
  if (bloopCtx.currentState !== "hunt" /* Hunt */) {
    e.entity.remove();
  }
});

// data/modules/the_bloop/bloop/bloop_state_machine/states/roar.ts
import { world as world19 } from "@minecraft/server";
var roarHandlers = {
  onEnter(player, _transitionTo) {
    if (TheBloop.isFollowingSpline) {
      TheBloop.clearSpline();
    }
    bloopCtx.fadeOutStarted = false;
    bloopCtx.fadeOutTimer = 0;
    bloopCtx.diveStarted = false;
    bloopCtx.diveTimer = 0;
    TheBloop.increaseAggression(15);
    const bloopPos = TheBloop.position;
    for (const p of world19.getAllPlayers()) {
      if (!p.isValid) continue;
      if (p.dimension.id !== MinecraftDimensionTypes.Overworld) continue;
      const dx = p.location.x - bloopPos.x;
      const dy = p.location.y - bloopPos.y;
      const dz = p.location.z - bloopPos.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance > bloopCtx.HAUNT_AGGRESSION_RADIUS) continue;
      if (p.dimension.isChunkLoaded(p.location)) {
        p.dimension.playSound(SOUND_ROAR_KNOCKBACK, p.location, {
          volume: 2,
          pitch: 1
        });
      }
      applyScreenShake2(p, 1, 1.5);
    }
  },
  onExit(_player, _transitionTo) {
    bloopCtx.roarPlayerTimers.clear();
    bloopCtx.fadeOutStarted = false;
    bloopCtx.fadeOutTimer = 0;
    bloopCtx.diveStarted = false;
    bloopCtx.diveTimer = 0;
    TheBloop.clearSpline();
    for (const player of world19.getAllPlayers()) {
      TheBloop.updateEntityRelativeToPlayer(player);
    }
  },
  onUpdate(player, transitionTo) {
    const deltaTime = 0.05;
    if (!bloopCtx.diveStarted && !bloopCtx.fadeOutStarted) {
      TheBloop.facePlayer(player);
      TheBloop.updateEntityRelativeToPlayer(player);
      applyRoarEffects(deltaTime);
      if (bloopCtx.fsmContext.timeInState >= bloopCtx.ROAR_DURATION) {
        bloopCtx.diveStarted = true;
        bloopCtx.diveTimer = 0;
        TheBloop.startSubmerging();
      }
      return;
    }
    if (bloopCtx.diveStarted && !bloopCtx.fadeOutStarted) {
      TheBloop.updateEntityRelativeToPlayer(player);
      bloopCtx.diveTimer += deltaTime;
      TheBloop.splinePhaseTimer = TheBloop.splinePhaseTimer + deltaTime;
      if (bloopCtx.diveTimer >= bloopCtx.ROAR_DIVE_FADE_DELAY) {
        bloopCtx.fadeOutStarted = true;
        bloopCtx.fadeOutTimer = 0;
        TheBloop.startFadeOut();
      }
      return;
    }
    bloopCtx.fadeOutTimer += deltaTime;
    if (bloopCtx.fadeOutTimer >= bloopCtx.FADE_OUT_TIME) {
      TheBloop.endHaunt();
      transitionTo("standby" /* Standby */, player);
    }
  }
};
function applyRoarEffects(deltaTime) {
  for (const player of world19.getAllPlayers()) {
    if (!player.isValid) continue;
    if (player.dimension.id !== MinecraftDimensionTypes.Overworld) continue;
    const bloopPos = TheBloop.position;
    const dx = player.location.x - bloopPos.x;
    const dy = player.location.y - bloopPos.y;
    const dz = player.location.z - bloopPos.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (distance > bloopCtx.HAUNT_AGGRESSION_RADIUS) continue;
    let timers = bloopCtx.roarPlayerTimers.get(player.id);
    if (!timers) {
      timers = { damageTimer: 0, shakeTimer: 0 };
      bloopCtx.roarPlayerTimers.set(player.id, timers);
    }
    timers.damageTimer += deltaTime;
    timers.shakeTimer += deltaTime;
    if (timers.damageTimer >= bloopCtx.HAUNT_AGGRESSION_DAMAGE_INTERVAL) {
      timers.damageTimer = 0;
      player.applyDamage(bloopCtx.HAUNT_AGGRESSION_DAMAGE);
    }
    if (timers.shakeTimer >= bloopCtx.HAUNT_AGGRESSION_SHAKE_INTERVAL) {
      timers.shakeTimer = 0;
      applyScreenShake2(player, 0.6, 1);
    }
  }
}
function applyScreenShake2(player, intensity, duration) {
  applyCameraShake(player, intensity, duration);
}

// data/modules/the_bloop/bloop/bloop_state_machine/states/standby.ts
import { GameMode as GameMode2 } from "@minecraft/server";
var standbyHandlers = {
  onEnter(_player, _transitionTo) {
    TheBloop.isVisible = false;
    if (_player.hasTag("mythicus_blp:bloop_fog")) _player.removeTag("mythicus_blp:bloop_fog");
  },
  onExit(_player, _transitionTo) {
  },
  onUpdate(player, transitionTo) {
    if (BloopManager.isBloopDead) return;
    if (bloopCtx.genericCooldownTimer > 0) return;
    if (player.getGameMode() === GameMode2.Creative || player.getGameMode() === GameMode2.Spectator) return;
    let rollChance;
    switch (bloopCtx.currentActivityLevel) {
      case "none" /* None */:
        return;
      case "low" /* Low */:
        rollChance = 0.4;
        break;
      case "medium" /* Medium */:
        rollChance = 0.8;
        break;
      case "high" /* High */:
        rollChance = 1;
        break;
    }
    if (Math.random() >= rollChance) return;
    const target = getTargetBehavior(TheBloop.aggression);
    if (target === "haunt") {
      transitionTo(pickHauntState(), player);
      return;
    }
    if (!hasValidSpawnLocation(player)) return;
    if (target === "hunt") {
      transitionTo(pickHuntState(player), player);
    } else {
      transitionTo(pickThreatenState(player), player);
    }
  }
};

// data/modules/the_bloop/bloop/bloop_state_machine/states/threaten_bloop_mirage.ts
import { world as world20 } from "@minecraft/server";
var threatenBloopMirageHandlers = {
  onEnter(player, _transitionTo) {
    bloopCtx.threatenTimer = 0;
    bloopCtx.threatenPreSpawnTimer = 0;
    bloopCtx.threatenVisible = false;
    bloopCtx.threatenPosition = null;
    bloopCtx.threatenMirageFading = false;
    bloopCtx.threatenMirageFogTimer = 0;
    bloopCtx.threatenFogPlayers = [];
    bloopCtx.threatenPhase = "pre";
    bloopCtx.threatenPhaseTimer = 0;
    TheBloop.endHaunt();
    if (!TheBloop.isSpawned) {
      TheBloop.spawn(player);
    }
    if (TheBloop.entity?.isValid) {
      safeTeleport(TheBloop.entity, player.location);
    }
    const nearbyNodes = SplineNetwork.getNodesInRange(player, 48, 64);
    bloopCtx.threatenPosition = nearbyNodes.length > 0 ? pickMiragePosition(player, nearbyNodes) : null;
    if (bloopCtx.threatenPosition == null) {
      _transitionTo("standby" /* Standby */, player);
    }
  },
  onExit(_player, _transitionTo) {
    bloopCtx.threatenTimer = 0;
    bloopCtx.threatenPreSpawnTimer = 0;
    bloopCtx.threatenPosition = null;
    bloopCtx.threatenVisible = false;
    bloopCtx.threatenMirageFading = false;
    bloopCtx.threatenMirageFogTimer = 0;
    bloopCtx.threatenPhase = "pre";
    bloopCtx.threatenPhaseTimer = 0;
    TheBloop.fadeDuration = 0.7;
    TheBloop.endHaunt();
    for (const p of bloopCtx.threatenFogPlayers) {
      if (p.isValid) p.removeTag("mythicus_blp:bloop_fog");
    }
    bloopCtx.threatenFogPlayers = [];
  },
  onUpdate(player, transitionTo) {
    const deltaTime = 0.05;
    bloopCtx.threatenTimer += deltaTime;
    if (!bloopCtx.threatenVisible) {
      bloopCtx.threatenPreSpawnTimer += deltaTime;
      if (bloopCtx.threatenPreSpawnTimer < bloopCtx.PRE_SPAWN_DELAY) {
        return;
      }
      const spawnPos = bloopCtx.threatenPosition;
      if (!spawnPos) {
        transitionTo("standby" /* Standby */, player);
        return;
      }
      if (!TheBloop.entity?.isValid) {
        transitionTo("standby" /* Standby */, player);
        return;
      }
      TheBloop.position = spawnPos;
      TheBloop.fadeDuration = bloopCtx.MIRAGE_FADE_DURATION;
      TheBloop.updateEntityRelativeToPlayer(player);
      bloopCtx.threatenVisible = true;
      bloopCtx.threatenPhase = "emerging";
      bloopCtx.threatenPhaseTimer = 0;
      return;
    }
    if (bloopCtx.threatenPhase === "emerging") {
      bloopCtx.threatenPhaseTimer += deltaTime;
      if (!TheBloop.entity?.isValid) {
        transitionTo("standby" /* Standby */, player);
        return;
      }
      if (bloopCtx.threatenPhaseTimer >= bloopCtx.THREATEN_FADE_START_DELAY && !TheBloop.isVisible) {
        TheBloop.isVisible = true;
      }
      TheBloop.updateEntityRelativeToPlayer(player);
      if (bloopCtx.threatenPhaseTimer === deltaTime) {
        const origin = player.location;
        const radiusSq = bloopCtx.THREATEN_FOG_RADIUS * bloopCtx.THREATEN_FOG_RADIUS;
        for (const p of world20.getAllPlayers()) {
          const dx2 = p.location.x - origin.x;
          const dz2 = p.location.z - origin.z;
          if (dx2 * dx2 + dz2 * dz2 <= radiusSq) {
            p.addTag("mythicus_blp:bloop_fog");
            bloopCtx.threatenFogPlayers.push(p);
            p.playSound("mythicus_blp:bloop.threaten.mirage");
          }
        }
        const bystanderPhraseKeys = [
          "ui.mythicus_blp.villager_boat.bystander.0",
          "ui.mythicus_blp.villager_boat.bystander.1",
          "ui.mythicus_blp.villager_boat.bystander.2",
          "ui.mythicus_blp.villager_boat.bystander.3",
          "ui.mythicus_blp.villager_boat.bystander.4",
          "ui.mythicus_blp.villager_boat.bystander.5"
        ];
        sendBystanderMessage(player, bloopCtx.threatenFogPlayers, bystanderPhraseKeys);
      }
      if (bloopCtx.threatenPhaseTimer >= bloopCtx.THREATEN_FADE_START_DELAY) {
        bloopCtx.threatenPhase = "active";
      }
      return;
    }
    if (bloopCtx.threatenPhase !== "active") {
      return;
    }
    if (!bloopCtx.threatenMirageFading && !TheBloop.entity?.isValid) {
      transitionTo("standby" /* Standby */, player);
      return;
    }
    const bloopPos = TheBloop.position;
    const nearestPlayer = findNearestPlayerToPosition(bloopPos, player) ?? player;
    const dx = nearestPlayer.location.x - bloopPos.x;
    const dz = nearestPlayer.location.z - bloopPos.z;
    const dy = nearestPlayer.location.y - bloopPos.y;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const distY = Math.abs(dy);
    const stepY = Math.min(
      bloopCtx.MIRAGE_Y_ALIGN_SPEED * deltaTime,
      distY
    );
    const newY = distY > 0.01 ? clampNumber(bloopPos.y + dy / distY * stepY, -52, 62) : bloopPos.y;
    if (dist > 0.1) {
      const step = Math.min(
        bloopCtx.MIRAGE_MOVE_SPEED * deltaTime,
        dist
      );
      TheBloop.position = {
        x: bloopPos.x + dx / dist * step,
        y: newY,
        z: bloopPos.z + dz / dist * step
      };
    } else if (distY > 0.01) {
      TheBloop.position = {
        x: bloopPos.x,
        y: newY,
        z: bloopPos.z
      };
    }
    const targetYaw = Math.atan2(
      nearestPlayer.location.x - bloopPos.x,
      nearestPlayer.location.z - bloopPos.z
    ) * (180 / Math.PI);
    const yawDiff = ((targetYaw - TheBloop.yaw) % 360 + 540) % 360 - 180;
    const maxYawStep = bloopCtx.HUNT_ENTITY_YAW_SPEED * deltaTime;
    TheBloop.yaw = TheBloop.yaw + Math.max(-maxYawStep, Math.min(maxYawStep, yawDiff));
    const near = TheBloop.fade >= 1 && dist <= bloopCtx.THREATEN_MIRAGE_FADE_RADIUS;
    if (near && !bloopCtx.threatenMirageFading) {
      bloopCtx.threatenMirageFading = true;
      bloopCtx.threatenMirageFogTimer = 0;
      TheBloop.startFadeOut();
    }
    TheBloop.updateEntityRelativeToPlayer(player);
    if (bloopCtx.threatenMirageFading) {
      bloopCtx.threatenMirageFogTimer += deltaTime;
      if (TheBloop.fade <= 0) {
        TheBloop.endHaunt();
        transitionTo("standby" /* Standby */, player);
        return;
      }
      if (bloopCtx.threatenMirageFogTimer >= bloopCtx.MIRAGE_FOG_FADE_DELAY) {
        for (const p of bloopCtx.threatenFogPlayers) {
          if (p.isValid) {
            p.removeTag("mythicus_blp:bloop_fog");
          }
        }
        bloopCtx.threatenFogPlayers = [];
        transitionTo("standby" /* Standby */, player);
      }
      return;
    }
    if (bloopCtx.threatenTimer >= bloopCtx.THREATEN_DURATION) {
      bloopCtx.threatenMirageFading = true;
      bloopCtx.threatenMirageFogTimer = 0;
      TheBloop.startFadeOut();
    }
  }
};
function pickMiragePosition(player, nodes) {
  const TARGET_DIST = 96;
  const MIN_DIST = 64;
  const yawRad = player.getRotation().y * (Math.PI / 180);
  const fwdX = -Math.sin(yawRad);
  const fwdZ = Math.cos(yawRad);
  const px = player.location.x;
  const pz = player.location.z;
  let bestNode = null;
  let bestScore = -Infinity;
  for (const node of nodes) {
    const dx = node.x - px;
    const dz = node.z - pz;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < MIN_DIST) {
      continue;
    }
    const dot = dx / dist * fwdX + dz / dist * fwdZ;
    const distPenalty = Math.abs(dist - TARGET_DIST) / TARGET_DIST;
    const score = dot - distPenalty * 2;
    if (score > bestScore) {
      bestScore = score;
      bestNode = node;
    }
  }
  if (bestNode === null) {
    return {
      x: player.location.x + fwdX * TARGET_DIST,
      y: player.location.y,
      z: player.location.z + fwdZ * TARGET_DIST
    };
  }
  return {
    x: bestNode.x,
    y: bestNode.y,
    z: bestNode.z
  };
}
function findNearestPlayerToPosition(pos, contextPlayer) {
  let nearest = null;
  let nearestDistSq = Infinity;
  for (const p of contextPlayer.dimension.getPlayers()) {
    if (!p.isValid) continue;
    const dx = p.location.x - pos.x;
    const dy = p.location.y - pos.y;
    const dz = p.location.z - pos.z;
    const distSq2 = dx * dx + dy * dy + dz * dz;
    if (distSq2 < nearestDistSq) {
      nearestDistSq = distSq2;
      nearest = p;
    }
  }
  return nearest;
}

// data/modules/the_bloop/bloop/bloop_state_machine/states/threaten_grumble_haunt.ts
import { world as world21 } from "@minecraft/server";
var threatenGrumbleHauntHandlers = {
  onEnter(player, _transitionTo) {
    bloopCtx.threatenPreSpawnTimer = 0;
    bloopCtx.threatenGrumbleSoundPlayed = false;
    bloopCtx.threatenGrumbleSecondSoundPlayed = false;
    bloopCtx.threatenGrumbleSecondSoundTimer = 0;
    bloopCtx.threatenGrumbleFogTimer = 0;
    bloopCtx.threatenFogPlayers = [];
    const origin = player.location;
    const radiusSq = bloopCtx.THREATEN_FOG_RADIUS * bloopCtx.THREATEN_FOG_RADIUS;
    for (const p of world21.getAllPlayers()) {
      const dx = p.location.x - origin.x;
      const dz = p.location.z - origin.z;
      if (dx * dx + dz * dz <= radiusSq) {
        p.addTag("mythicus_blp:bloop_fog");
        bloopCtx.threatenFogPlayers.push(p);
      }
    }
    for (const p of bloopCtx.threatenFogPlayers) {
      if (p.isValid) p.playSound("mythicus_blp:bloop.threaten.bloop", { volume: 1, pitch: randomPitchRange(0.95, 1.05) });
    }
    TheBloop.endHaunt();
  },
  onExit(_player, _transitionTo) {
    bloopCtx.threatenPreSpawnTimer = 0;
    bloopCtx.threatenGrumbleSoundPlayed = false;
    bloopCtx.threatenGrumbleSecondSoundPlayed = false;
    bloopCtx.threatenGrumbleSecondSoundTimer = 0;
    bloopCtx.threatenGrumbleFogTimer = 0;
    for (const p of bloopCtx.threatenFogPlayers) {
      if (p.isValid) p.removeTag("mythicus_blp:bloop_fog");
    }
    bloopCtx.threatenFogPlayers = [];
  },
  onUpdate(player, transitionTo) {
    const deltaTime = 0.05;
    bloopCtx.threatenPreSpawnTimer += deltaTime;
    if (!bloopCtx.threatenGrumbleSoundPlayed) {
      if (bloopCtx.threatenPreSpawnTimer < bloopCtx.PRE_SPAWN_DELAY) return;
      const angle = Math.random() * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      for (const p of bloopCtx.threatenFogPlayers) {
        if (!p.isValid) continue;
        p.playSound(SOUND_BLOOP_GRUMBLE, {
          volume: 8,
          pitch: randomPitchRange(0.95, 1.05),
          location: {
            x: p.location.x + cosA * bloopCtx.GRUMBLE_SOUND_DISTANCE,
            y: p.location.y,
            z: p.location.z + sinA * bloopCtx.GRUMBLE_SOUND_DISTANCE
          }
        });
      }
      bloopCtx.threatenGrumbleSoundPlayed = true;
      bloopCtx.threatenGrumbleSecondSoundTimer = 0;
      return;
    }
    if (!bloopCtx.threatenGrumbleSecondSoundPlayed) {
      bloopCtx.threatenGrumbleSecondSoundTimer += deltaTime;
      if (bloopCtx.threatenGrumbleSecondSoundTimer >= 5) {
        const angle2 = Math.random() * Math.PI * 2;
        const cosA2 = Math.cos(angle2);
        const sinA2 = Math.sin(angle2);
        for (const p of bloopCtx.threatenFogPlayers) {
          if (!p.isValid) continue;
          p.playSound(SOUND_BLOOP_GRUMBLE2, {
            volume: 8,
            location: {
              x: p.location.x + cosA2 * bloopCtx.GRUMBLE_SOUND_DISTANCE,
              y: p.location.y,
              z: p.location.z + sinA2 * bloopCtx.GRUMBLE_SOUND_DISTANCE
            }
          });
        }
        bloopCtx.threatenGrumbleSecondSoundPlayed = true;
      }
      return;
    }
    bloopCtx.threatenGrumbleFogTimer += deltaTime;
    if (bloopCtx.threatenGrumbleFogTimer >= bloopCtx.GRUMBLE_FOG_FADE_DELAY) {
      for (const p of bloopCtx.threatenFogPlayers) {
        if (p.isValid) p.removeTag("mythicus_blp:bloop_fog");
      }
      bloopCtx.threatenFogPlayers = [];
      transitionTo("standby" /* Standby */, player);
    }
  }
};

// data/modules/the_bloop/bloop/bloop_state_machine/states/threaten_villager_boat.ts
import { system as system11, world as world23 } from "@minecraft/server";

// data/modules/the_bloop/bloop/bloop_state_machine/mouth_check.ts
import { EntityHealthComponent as EntityHealthComponent2, world as world22 } from "@minecraft/server";
var MOUTH_RADIUS = 5;
function checkMouthEat(yOffset = 0) {
  if (!TheBloop.entity?.isValid) return;
  const bloopPos = TheBloop.position;
  const radiusSq = MOUTH_RADIUS * MOUTH_RADIUS;
  for (const player of world22.getAllPlayers()) {
    const health = player.getComponent(EntityHealthComponent2.componentId);
    if (!health || health.currentValue <= 0) continue;
    const playerPos = player.location;
    const dx = bloopPos.x - playerPos.x;
    const dy = bloopPos.y + yOffset - playerPos.y;
    const dz = bloopPos.z - playerPos.z;
    if (dx * dx + dy * dy + dz * dz <= radiusSq) {
      BloopManager.teleportPlayerToBloopArena(player, false);
    }
  }
}

// data/modules/the_bloop/bloop/bloop_state_machine/states/threaten_villager_boat.ts
var VILLAGER_SPAWN_DELAY = 0.01;
var BLOOP_APPEAR_DELAY = 10;
var SPLASH_TIME = 15;
var STRIKE_TIME2 = 16;
var HIDE_TIME = 17;
var STANDBY_TIME = 19;
var SPAWN_RADIUS = 25;
var MIN_WATER_DEPTH = 15;
var MAX_POSITION_ATTEMPTS = 8;
var ATTACK_RADIUS = 6;
var VILLAGER_SPAWN_Y = 62.7;
function checkWaterDepth(player, x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const hit = safeGetBlockFromRay(
    player.dimension,
    { x: ix + 0.5, y: 100, z: iz + 0.5 },
    { x: 0, y: -1, z: 0 },
    { includeLiquidBlocks: false, includePassableBlocks: false, maxDistance: 150 }
  );
  if (!hit) return null;
  const floorY = Math.floor(hit.block.location.y) + 1;
  const waterCheck = safeGetBlock(player.dimension, { x: ix, y: floorY, z: iz });
  if (!waterCheck || waterCheck.typeId !== MinecraftBlockTypes.Water && !waterCheck.isLiquid) return null;
  let depth = 0;
  for (let y = floorY; y < floorY + 80; y++) {
    const block = safeGetBlock(player.dimension, { x: ix, y, z: iz });
    if (!block) break;
    if (block.typeId !== MinecraftBlockTypes.Water && !block.isLiquid) break;
    depth++;
  }
  return depth;
}
var threatenVillagerBoatHandlers = {
  onEnter(player, transitionTo) {
    bloopCtx.threatenVisible = false;
    bloopCtx.threatenFogPlayers = [];
    const rotation = player.getRotation();
    const yawRad = rotation.y * (Math.PI / 180);
    let foundX = 0;
    let foundZ = 0;
    let found = false;
    for (let attempt = 0; attempt < MAX_POSITION_ATTEMPTS; attempt++) {
      const angleOffset = attempt === 0 ? (Math.random() - 0.5) * 0.5 : Math.random() * Math.PI * 2 - Math.PI;
      const testYaw = yawRad + angleOffset;
      const testX = player.location.x - Math.sin(testYaw) * SPAWN_RADIUS;
      const testZ = player.location.z + Math.cos(testYaw) * SPAWN_RADIUS;
      const depth = checkWaterDepth(player, testX, testZ);
      if (depth !== null && depth >= MIN_WATER_DEPTH) {
        foundX = testX;
        foundZ = testZ;
        found = true;
        break;
      }
    }
    if (!found) {
      transitionTo("standby" /* Standby */, player);
      return;
    }
    bloopCtx.threatenTargetPosition = { x: foundX, y: 62, z: foundZ };
    TheBloop.position = { ...bloopCtx.threatenTargetPosition };
    TheBloop.updateEntityRelativeToPlayer(player);
    const origin = player.location;
    for (const p of world23.getAllPlayers()) {
      const dx = p.location.x - origin.x;
      const dz = p.location.z - origin.z;
      if (dx * dx + dz * dz <= bloopCtx.THREATEN_FOG_RADIUS * bloopCtx.THREATEN_FOG_RADIUS) {
        p.addTag("mythicus_blp:bloop_villager_fog");
        bloopCtx.threatenFogPlayers.push(p);
      }
    }
    const bystanderPhraseKeys = [
      "ui.mythicus_blp.villager_boat.bystander.0",
      "ui.mythicus_blp.villager_boat.bystander.1",
      "ui.mythicus_blp.villager_boat.bystander.2",
      "ui.mythicus_blp.villager_boat.bystander.3",
      "ui.mythicus_blp.villager_boat.bystander.4",
      "ui.mythicus_blp.villager_boat.bystander.5"
    ];
    sendBystanderMessage(player, bloopCtx.threatenFogPlayers, bystanderPhraseKeys);
    TheBloop.endHaunt();
    const targetPos = bloopCtx.threatenTargetPosition;
    if (targetPos) {
      system11.run(() => {
        safePlaySound(player.dimension, "mythicus_blp:bloop.threaten.boat.local", targetPos, { volume: 3 });
      });
    }
    safePlaySound(player.dimension, "mythicus_blp:bloop.threaten.boat.stereo", player.location, { volume: 1 });
    TheBloop.updateEntityRelativeToPlayer(player);
  },
  onExit(_player, _transitionTo) {
    if (bloopCtx.threatenVillagerEntity?.isValid) bloopCtx.threatenVillagerEntity.remove();
    if (bloopCtx.threatenBoatEntity?.isValid) bloopCtx.threatenBoatEntity.remove();
    bloopCtx.threatenVillagerEntity = null;
    bloopCtx.threatenBoatEntity = null;
    bloopCtx.threatenTargetPosition = null;
    bloopCtx.threatenVisible = false;
    for (const p of bloopCtx.threatenFogPlayers) {
      if (p.isValid) p.removeTag("mythicus_blp:bloop_villager_fog");
    }
    bloopCtx.threatenFogPlayers = [];
    TheBloop.isBreaching = false;
    TheBloop.isVisible = false;
  },
  onUpdate(player, _transitionTo) {
    if (bloopCtx.threatenVisible && TheBloop.entity?.isValid) {
      TheBloop.updateEntityRelativeToPlayer(player);
    }
  },
  Timeline: [
    {
      time: VILLAGER_SPAWN_DELAY,
      action(player, _transitionTo) {
        if (!bloopCtx.threatenTargetPosition) return;
        const target = bloopCtx.threatenTargetPosition;
        if (!player.dimension.isChunkLoaded(target)) return;
        system11.runTimeout(() => {
          if (!bloopCtx.threatenTargetPosition) return;
          const villagerPos = { x: target.x, y: VILLAGER_SPAWN_Y, z: target.z };
          const villagerEntity = safeSpawnEntity(player.dimension, "mythicus_blp:villager_sacrifice", villagerPos);
          if (!villagerEntity?.isValid) return;
          bloopCtx.threatenVillagerEntity = villagerEntity;
        }, 5);
      }
    },
    {
      time: BLOOP_APPEAR_DELAY,
      action(player, _transitionTo) {
        if (!bloopCtx.threatenTargetPosition) return;
        if (!TheBloop.isSpawned) TheBloop.spawn(player);
        if (TheBloop.entity?.isValid) safeTeleport(TheBloop.entity, player.location);
        TheBloop.position = { ...bloopCtx.threatenTargetPosition };
        TheBloop.isBreaching = true;
        TheBloop.updateEntityRelativeToPlayer(player);
        system11.runTimeout(() => {
          TheBloop.isVisible = true;
          bloopCtx.threatenVisible = true;
        }, 2);
      }
    },
    {
      time: SPLASH_TIME,
      action(player, _transitionTo) {
        const target = bloopCtx.threatenTargetPosition;
        const dimension = player.dimension;
        if (target) {
          splash_vfx(target, dimension);
        }
      }
    },
    {
      time: STRIKE_TIME2,
      action(player, _transitionTo) {
        const target = bloopCtx.threatenTargetPosition;
        const villager = bloopCtx.threatenVillagerEntity;
        if (target && villager?.isValid && isEntityInLoadedChunk(villager)) {
          const vPos = villager.location;
          const dx = vPos.x - target.x;
          const dz = vPos.z - target.z;
          if (dx * dx + dz * dz <= ATTACK_RADIUS * ATTACK_RADIUS) {
            villager.remove();
            if (bloopCtx.threatenBoatEntity?.isValid) bloopCtx.threatenBoatEntity.remove();
            bloopCtx.threatenVillagerEntity = null;
            bloopCtx.threatenBoatEntity = null;
          }
        }
        if (target) {
          checkMouthEat();
        }
      }
    },
    {
      time: STRIKE_TIME2 + 1,
      action(player, _transitionTo) {
        const target = bloopCtx.threatenTargetPosition;
        const dimension = player.dimension;
        if (target) {
          const splashLocation = { x: target.x, y: target.y, z: target.z + 10 };
          splash_vfx(splashLocation, dimension);
        }
      }
    },
    {
      time: HIDE_TIME,
      action(_player, _transitionTo) {
        TheBloop.startFadeOut();
      }
    },
    {
      time: STANDBY_TIME,
      action(player, transitionTo) {
        TheBloop.isBreaching = false;
        transitionTo("standby" /* Standby */, player);
      }
    }
  ]
};

// data/modules/the_bloop/bloop/bloop_state_machine/states/village_demolish.ts
import { system as system14, world as world26 } from "@minecraft/server";

// data/lib/cache/dimension.ts
import { system as system13, world as world25 } from "@minecraft/server";

// data/lib/cache/players.ts
import { system as system12, world as world24 } from "@minecraft/server";
var playerList;
function registerEvents() {
  world24.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
    if (initialSpawn) {
      playerList.push(player);
    }
  });
  world24.beforeEvents.playerLeave.subscribe(({ player }) => {
    playerList = playerList.filter((p) => p !== player);
  });
}
function getAllPlayers() {
  if (!playerList) {
    playerList = world24.getAllPlayers();
    system12.run(registerEvents);
  }
  return playerList;
}

// data/lib/cache/dimension.ts
var cache = /* @__PURE__ */ new Map();
function getDimension(id) {
  let dimension = cache.get(id);
  if (!dimension) {
    dimension = world25.getDimension(id);
    cache.set(id, dimension);
  }
  return dimension;
}

// data/modules/the_bloop/bloop/bloop_state_machine/states/village_demolish.ts
var demolishRoarTimer = 0;
var demolishCharging = false;
var demolishRoarSoundPlayed = false;
var chargingRoarSoundPlayed = false;
var midSwimSound1Played = false;
var midSwimSound2Played = false;
var descendSoundPlayed = false;
function computeDemolishSpeed(progress) {
  const min = bloopCtx.VILLAGE_DEMOLISH_MIN_SPEED;
  const peak = bloopCtx.VILLAGE_DEMOLISH_PEAK_SPEED;
  if (progress >= 0.2) return peak;
  const t = progress / 0.2;
  return min + (peak - min) * (t * t * t);
}
var villageDemolishHandlers = {
  onEnter(player, transitionTo) {
    bloopCtx.villageDemolishSelected = null;
    bloopCtx.villageDemolishExitPoint = null;
    const locations = getVillageLocations();
    const playerPos = player.location;
    const radiusSq = bloopCtx.VILLAGE_SEARCH_RADIUS * bloopCtx.VILLAGE_SEARCH_RADIUS;
    const nearby = locations.filter((v) => {
      const dx2 = v.x - playerPos.x;
      const dz2 = v.z - playerPos.z;
      const distSq2 = dx2 * dx2 + dz2 * dz2;
      if (distSq2 > radiusSq) {
        return false;
      }
      const loaded = isChunkLoaded2(player, { x: v.x, y: bloopCtx.VILLAGE_DEMOLISH_SURFACE_Y, z: v.z });
      return loaded;
    });
    if (nearby.length === 0) {
      transitionTo("standby" /* Standby */, player);
      return;
    }
    const village = nearby[Math.floor(Math.random() * nearby.length)];
    let entryX = 0, entryZ = 0, exitX = 0, exitZ = 0;
    let angleFound = false;
    for (let attempt = 0; attempt < bloopCtx.VILLAGE_DEMOLISH_MAX_ANGLE_TRIES; attempt++) {
      const theta = Math.random() * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const dist = bloopCtx.VILLAGE_APPROACH_DIST;
      const ex = village.x + cosT * dist;
      const ez = village.z + sinT * dist;
      const ox = village.x - cosT * dist;
      const oz = village.z - sinT * dist;
      if (!isWaterAtSurface(player, ex, ez)) continue;
      if (!isWaterAtSurface(player, ox, oz)) continue;
      entryX = ex;
      entryZ = ez;
      exitX = ox;
      exitZ = oz;
      angleFound = true;
      break;
    }
    if (!angleFound) {
      transitionTo("standby" /* Standby */, player);
      return;
    }
    bloopCtx.villageDemolishSelected = { x: village.x, z: village.z };
    bloopCtx.villageDemolishExitPoint = { x: exitX, z: exitZ };
    const bloopY = bloopCtx.VILLAGE_DEMOLISH_SURFACE_Y + bloopCtx.VILLAGE_DEMOLISH_BLOOP_Y_OFFSET;
    const entryPoint = { x: entryX, y: bloopY, z: entryZ };
    if (!TheBloop.isSpawned) {
      TheBloop.spawn(player);
    }
    if (!TheBloop.entity?.isValid) {
      transitionTo("standby" /* Standby */, player);
      return;
    }
    safeTeleport(TheBloop.entity, entryPoint);
    TheBloop.position = entryPoint;
    const ext = 10;
    const dx = entryX - village.x;
    const dz = entryZ - village.z;
    const len = Math.sqrt(dx * dx + dz * dz);
    const ux = len > 0 ? dx / len : 1;
    const uz = len > 0 ? dz / len : 0;
    const spline = new SplinePath({
      controlPoints: [
        { x: entryX + ux * ext, y: bloopY, z: entryZ + uz * ext },
        { x: entryX, y: bloopY, z: entryZ },
        { x: exitX, y: bloopY, z: exitZ },
        { x: exitX - ux * ext, y: bloopY, z: exitZ - uz * ext }
      ]
    });
    const tickingAreaOptions = {
      dimension: TheBloop.entity.dimension,
      from: { x: entryX + ux * ext, y: bloopY, z: entryZ + uz * ext },
      to: { x: exitX - ux * ext, y: bloopY, z: exitZ - uz * ext }
    };
    world26.tickingAreaManager.createTickingArea("demolish_area", tickingAreaOptions);
    TheBloop.setSpline(spline, 2, 3);
    TheBloop.isVisible = true;
    demolishRoarTimer = 0;
    demolishCharging = false;
    demolishRoarSoundPlayed = false;
    chargingRoarSoundPlayed = false;
    midSwimSound1Played = false;
    midSwimSound2Played = false;
    descendSoundPlayed = false;
    bloopCtx.fadeOutStarted = false;
    bloopCtx.fadeOutTimer = 0;
    TheBloop.entity?.setProperty(PROP_IS_ROARING, false);
  },
  onExit(_player, _transitionTo) {
    TheBloop.splineSpeed = 0.25;
    if (TheBloop.isFollowingSpline) {
      TheBloop.clearSpline();
    }
    TheBloop.endHaunt();
    if (TheBloop.entityBlockBreaker?.isValid) {
      TheBloop.entityBlockBreaker.remove();
    }
    world26.tickingAreaManager.removeAllTickingAreas();
    TheBloop.entityBlockBreaker = null;
    bloopCtx.villageDemolishSelected = null;
    bloopCtx.villageDemolishExitPoint = null;
    TheBloop.entity?.setProperty(PROP_IS_ROARING, false);
  },
  onUpdate(player, transitionTo) {
    checkMouthEat(5);
    const deltaTime = 0.05;
    if (TheBloop.isFollowingSpline) {
      if (TheBloop.splineState === "emerging") {
        TheBloop.updateSplineMovement(deltaTime);
        TheBloop.updateEntityRelativeToPlayer(player);
        if (!demolishRoarSoundPlayed) {
          player.playSound("mythicus_blp:bloop.threaten.munch", { volume: 1, pitch: 1 });
          if (TheBloop.entity) {
            safePlaySound(TheBloop.entity.dimension, "mythicus_blp:bloop.threaten.localized", TheBloop.position, { volume: 7, pitch: 1 });
          }
          applyCameraShake(player, 0.75, 4);
          demolishRoarSoundPlayed = true;
          TheBloop.entity?.setProperty(PROP_IS_ROARING, true);
        }
        return;
      }
      if (TheBloop.splineState === "swimming" && !demolishCharging) {
        TheBloop.updateSplineMovement(0);
        TheBloop.updateEntityRelativeToPlayer(player);
        demolishRoarTimer += deltaTime;
        if (demolishRoarTimer >= bloopCtx.VILLAGE_DEMOLISH_ROAR_DURATION) {
          demolishCharging = true;
          TheBloop.entity?.setProperty(PROP_IS_ROARING, false);
          TheBloop.splineSpeed = bloopCtx.VILLAGE_DEMOLISH_MIN_SPEED;
          const overworld = getDimension(MinecraftDimensionTypes.Overworld);
          if (TheBloop.entityBlockBreaker == null) {
            const blockBreaker = safeSpawnEntity(overworld, ENTITY_BLOCK_BREAKER, TheBloop.position);
            if (blockBreaker) {
              blockBreaker.addTag(TAG_CIVILIZATION_BLOCK_BREAKER);
              TheBloop.entityBlockBreaker = blockBreaker;
            }
          }
        }
        return;
      }
      if (TheBloop.splineState === "swimming" && demolishCharging) {
        TheBloop.splineSpeed = computeDemolishSpeed(TheBloop.splineProgress);
        const pos = TheBloop.updateSplineMovement(deltaTime);
        TheBloop.updateEntityRelativeToPlayer(player);
        if (!chargingRoarSoundPlayed) {
          if (TheBloop.entity) {
            safePlaySound(TheBloop.entity.dimension, "mythicus_blp:bloop.threaten.charge_roar", TheBloop.position, { volume: 7, pitch: 1 });
          }
          applyCameraShake(player, 0.8, 3.5);
          chargingRoarSoundPlayed = true;
        }
        if (!midSwimSound1Played && TheBloop.splineProgress >= 0.2) {
          if (TheBloop.entity) {
            safePlaySound(TheBloop.entity.dimension, "mythicus_blp:bloop.threaten.munch_midroar1", TheBloop.position, {
              volume: 7,
              pitch: randomPitchRange(0.95, 1.05)
            });
          }
          midSwimSound1Played = true;
        }
        if (!midSwimSound2Played && TheBloop.splineProgress >= 0.6) {
          if (TheBloop.entity) {
            safePlaySound(TheBloop.entity.dimension, "mythicus_blp:bloop.threaten.munch_midroar2", TheBloop.position, {
              volume: 7,
              pitch: randomPitchRange(0.95, 1.05)
            });
          }
          midSwimSound2Played = true;
        }
        if (pos !== null && TheBloop.entityBlockBreaker?.isValid) {
          safeTeleport(TheBloop.entityBlockBreaker, pos);
        }
        return;
      }
      if (TheBloop.splineState === "submerging") {
        const pos = TheBloop.updateSplineMovement(deltaTime);
        if (pos !== null) {
          TheBloop.updateEntityRelativeToPlayer(player);
          if (TheBloop.entityBlockBreaker?.isValid) {
            safeTeleport(TheBloop.entityBlockBreaker, pos);
          }
        }
        if (!descendSoundPlayed) {
          if (TheBloop.entity) {
            const diveDimension = TheBloop.entity.dimension;
            const diveLocation = { x: TheBloop.position.x, y: TheBloop.position.y, z: TheBloop.position.z };
            safePlaySound(diveDimension, "mythicus_blp:bloop.threaten.descend", diveLocation, { volume: 7, pitch: 1 });
            splash_vfx(diveLocation, diveDimension);
            system14.runTimeout(() => {
              splash_vfx(diveLocation, diveDimension);
            }, Math.round(bloopCtx.VILLAGE_DEMOLISH_SECOND_SPLASH_DELAY * 20));
          }
          descendSoundPlayed = true;
        }
        if (!bloopCtx.fadeOutStarted && TheBloop.splinePhaseTimer >= 2) {
          bloopCtx.fadeOutStarted = true;
          bloopCtx.fadeOutTimer = 0;
          TheBloop.startFadeOut();
        }
        return;
      }
      TheBloop.updateSplineMovement(deltaTime);
      TheBloop.updateEntityRelativeToPlayer(player);
      if (!bloopCtx.fadeOutStarted) {
        bloopCtx.fadeOutStarted = true;
        bloopCtx.fadeOutTimer = 0;
        TheBloop.startFadeOut();
      }
      return;
    }
    if (bloopCtx.fadeOutStarted) {
      bloopCtx.fadeOutTimer += deltaTime;
      if (bloopCtx.fadeOutTimer >= bloopCtx.FADE_OUT_TIME) {
        if (bloopCtx.villageDemolishSelected) {
          removeVillageLocation(bloopCtx.villageDemolishSelected.x, bloopCtx.villageDemolishSelected.z);
        }
        TheBloop.endHaunt();
        transitionTo("standby" /* Standby */, player);
      }
    }
  }
};
function isChunkLoaded2(player, pos) {
  const block = safeGetBlock(player.dimension, { x: Math.floor(pos.x), y: Math.floor(pos.y), z: Math.floor(pos.z) });
  return block !== void 0;
}
function isWaterAtSurface(player, x, z) {
  const block = safeGetBlock(player.dimension, { x: Math.floor(x), y: bloopCtx.VILLAGE_DEMOLISH_SURFACE_Y, z: Math.floor(z) });
  if (!block) return false;
  return block.isLiquid;
}

// data/modules/the_bloop/bloop/bloop_state_machine/index.ts
var BLOOP_STATE_TO_MODE = {
  ["standby" /* Standby */]: "none",
  ["haunt" /* Haunt */]: "haunt",
  ["audio_haunt" /* AudioHaunt */]: "audio",
  ["threaten_villager_boat" /* ThreatenVillagerBoat */]: "villager",
  ["threaten_bloop_mirage" /* ThreatenBloopMirage */]: "mirage",
  ["threaten_grumble_haunt" /* ThreatenGrumbleHaunt */]: "grumble",
  ["village_demolish" /* VillageDemolish */]: "village",
  ["hunt" /* Hunt */]: "hunt",
  ["cinematic_hunt" /* CinematicHunt */]: "cinematic",
  ["roar" /* Roar */]: "haunt"
};
var DEEP_OCEAN_DEPTH_Y_THRESHOLD = -16;
var BloopStateMachine = class _BloopStateMachine {
  static _fsm = new FiniteStateMachine();
  static _handlers = /* @__PURE__ */ new Map();
  static register(state, handlers, transitionFn) {
    _BloopStateMachine._handlers.set(state, handlers);
    _BloopStateMachine._fsm.registerState(state, {
      onEnter: (_e, ctx) => handlers.onEnter(ctx.memory.player, transitionFn),
      onExit: (_e, ctx) => handlers.onExit(ctx.memory.player, transitionFn),
      onUpdate: (_e, ctx) => handlers.onUpdate(ctx.memory.player, transitionFn)
    });
  }
  static {
    const transitionFn = (state, player) => _BloopStateMachine.transitionTo(state, player);
    _BloopStateMachine.register("standby" /* Standby */, standbyHandlers, transitionFn);
    _BloopStateMachine.register("haunt" /* Haunt */, hauntHandlers, transitionFn);
    _BloopStateMachine.register("audio_haunt" /* AudioHaunt */, audioHauntHandlers, transitionFn);
    _BloopStateMachine.register("threaten_villager_boat" /* ThreatenVillagerBoat */, threatenVillagerBoatHandlers, transitionFn);
    _BloopStateMachine.register("threaten_bloop_mirage" /* ThreatenBloopMirage */, threatenBloopMirageHandlers, transitionFn);
    _BloopStateMachine.register("threaten_grumble_haunt" /* ThreatenGrumbleHaunt */, threatenGrumbleHauntHandlers, transitionFn);
    _BloopStateMachine.register("hunt" /* Hunt */, huntHandlers, transitionFn);
    _BloopStateMachine.register("cinematic_hunt" /* CinematicHunt */, cinematicHuntHandlers, transitionFn);
    _BloopStateMachine.register("village_demolish" /* VillageDemolish */, villageDemolishHandlers, transitionFn);
    _BloopStateMachine.register("roar" /* Roar */, roarHandlers, transitionFn);
  }
  static get currentState() {
    return bloopCtx.currentState;
  }
  static get stateTime() {
    return bloopCtx.fsmContext.timeInState;
  }
  static get currentAction() {
    return bloopCtx.currentAction;
  }
  static get hasRevealedBloop() {
    return bloopCtx.hasRevealedBloop;
  }
  static get currentActivityLevel() {
    return bloopCtx.currentActivityLevel;
  }
  static get config() {
    return { ...bloopCtx.config };
  }
  static setConfig(config) {
    bloopCtx.config = { ...bloopCtx.config, ...config };
  }
  static update(player, deltaSeconds = 0.05) {
    if (!player?.isValid) return;
    if (!isValidLocation(player.location, player.dimension)) return;
    const prevTime = bloopCtx.fsmContext.timeInState;
    bloopCtx.fsmContext.timeInState += deltaSeconds;
    TheBloop.stateTime = bloopCtx.fsmContext.timeInState;
    bloopCtx.currentActivityLevel = BloopActivityFactors.getActivityLevel(player);
    if (bloopCtx.currentState !== "standby" /* Standby */) {
      const decayRate = BloopActivityFactors.getAggressionDecayRate(bloopCtx.currentActivityLevel);
      TheBloop.decreaseAggression(decayRate * deltaSeconds);
    }
    const anyPlayerDeep = world27.getAllPlayers().some(
      (p) => p.isValid && isDeepOcean(p) && p.location.y <= DEEP_OCEAN_DEPTH_Y_THRESHOLD
    );
    if (anyPlayerDeep) {
      TheBloop.increaseAggression(bloopCtx.DEEP_OCEAN_AGGRESSION_RATE * deltaSeconds);
    }
    const anyPlayerInSubmarine = world27.getAllPlayers().some(
      (p) => p.isValid && BloopAggressionFactors.isInSubmarine(p)
    );
    if (anyPlayerInSubmarine) {
      TheBloop.increaseAggression(bloopCtx.SUBMARINE_MOVING_AGGRESSION_RATE * deltaSeconds);
    }
    if (bloopCtx.currentState === "standby" /* Standby */ && bloopCtx.genericCooldownTimer > 0) {
      bloopCtx.genericCooldownTimer = Math.max(0, bloopCtx.genericCooldownTimer - deltaSeconds);
    }
    bloopCtx.fsmContext.memory.player = player;
    this._fsm.getState(bloopCtx.currentState)?.onUpdate?.(player, bloopCtx.fsmContext);
    const curTime = bloopCtx.fsmContext.timeInState;
    const handlers = _BloopStateMachine._handlers.get(bloopCtx.currentState);
    if (handlers?.Timeline) {
      const transitionFn = (state, p) => _BloopStateMachine.transitionTo(state, p ?? player);
      for (const entry2 of handlers.Timeline) {
        if (prevTime < entry2.time && curTime >= entry2.time) {
          entry2.action(player, transitionFn);
        }
      }
    }
  }
  static pickThreatenState(player) {
    return pickThreatenState(player);
  }
  static transitionTo(newState, player) {
    const oldState = bloopCtx.currentState;
    if (TheBloop.debugMode) {
      console.warn(`[Bloop] State: ${oldState} \u2192 ${newState}`);
    }
    if (player) {
      this.onStateExit(oldState, player);
    }
    if (oldState !== "standby" /* Standby */ && newState === "standby" /* Standby */) {
      const cooldownRanges = {
        ["high" /* High */]: { min: bloopCtx.GENERIC_COOLDOWN_HIGH_MIN, max: bloopCtx.GENERIC_COOLDOWN_HIGH_MAX },
        ["medium" /* Medium */]: { min: bloopCtx.GENERIC_COOLDOWN_MEDIUM_MIN, max: bloopCtx.GENERIC_COOLDOWN_MEDIUM_MAX },
        ["low" /* Low */]: { min: bloopCtx.GENERIC_COOLDOWN_LOW_MIN, max: bloopCtx.GENERIC_COOLDOWN_LOW_MAX },
        ["none" /* None */]: { min: bloopCtx.GENERIC_COOLDOWN_NONE_MIN, max: bloopCtx.GENERIC_COOLDOWN_NONE_MAX }
      };
      const { min, max } = cooldownRanges[bloopCtx.currentActivityLevel];
      bloopCtx.genericCooldownTimer = min + Math.random() * (max - min);
    }
    bloopCtx.currentState = newState;
    bloopCtx.currentAction = null;
    bloopCtx.fsmContext.timeInState = 0;
    TheBloop.bloopMode = BLOOP_STATE_TO_MODE[newState] ?? "none";
    if (player) {
      this.onStateEnter(newState, player);
    }
  }
  static onStateEnter(state, player) {
    bloopCtx.fsmContext.memory.player = player;
    this._fsm.getState(state)?.onEnter?.(player, bloopCtx.fsmContext);
  }
  static onStateExit(state, player) {
    bloopCtx.fsmContext.memory.player = player;
    this._fsm.getState(state)?.onExit?.(player, bloopCtx.fsmContext);
  }
  static reset() {
    bloopCtx.currentState = "standby" /* Standby */;
    bloopCtx.fsmContext = { timeInState: 0, memory: {} };
    bloopCtx.currentActivityLevel = "none" /* None */;
    bloopCtx.currentAction = null;
    bloopCtx.hasRevealedBloop = false;
    bloopCtx.genericCooldownTimer = 0;
    bloopCtx.isAggravatedDuringHaunt = false;
    bloopCtx.hauntAggressionDamageTimer = 0;
    bloopCtx.hauntAggressionShakeTimer = 0;
    bloopCtx.roarPlayerTimers.clear();
    bloopCtx.retargetTo = null;
    TheBloop.endHaunt();
    bloopCtx.threatenTimer = 0;
    bloopCtx.threatenPreSpawnTimer = 0;
    bloopCtx.threatenVisible = false;
    bloopCtx.threatenPosition = null;
    bloopCtx.threatenMirageFading = false;
    bloopCtx.threatenMirageFogTimer = 0;
    bloopCtx.forcedThreatenState = null;
    bloopCtx.threatenFogPlayers = [];
    bloopCtx.cinematicHuntCenter = null;
    bloopCtx.cinematicHuntTimer = 0;
    bloopCtx.cinematicHuntStruck = false;
    bloopCtx.villageDemolishSelected = null;
    bloopCtx.villageDemolishExitPoint = null;
    if (bloopCtx.huntEntity?.isValid) {
      bloopCtx.huntEntity.remove();
    }
    bloopCtx.huntEntity = null;
    bloopCtx.huntSpawnPosition = null;
    bloopCtx.huntTimer = 0;
    bloopCtx.huntPreSpawnTimer = 0;
    bloopCtx.huntEntitySpawned = false;
    bloopCtx.huntFogPlayers = [];
    if (bloopCtx.threatenVillagerEntity?.isValid) bloopCtx.threatenVillagerEntity.remove();
    if (bloopCtx.threatenBoatEntity?.isValid) bloopCtx.threatenBoatEntity.remove();
    bloopCtx.threatenVillagerEntity = null;
    bloopCtx.threatenBoatEntity = null;
    bloopCtx.threatenTargetPosition = null;
    TheBloop.isVisible = false;
  }
  static fullReset() {
    this.reset();
  }
  static forceState(state) {
    this.transitionTo(state);
  }
};

// data/modules/debug.ts
var BloopDebug = class {
  static initialize() {
    system15.afterEvents.scriptEventReceive.subscribe((event) => {
      const player = event.sourceEntity;
      if (!player || !(player instanceof Player22)) return;
      switch (event.id) {
        case `${SCRIPTEVENT_NAMESPACE}:spawn_arena`:
          this.handleSpawnArenaCommand(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:spawn_bloop_core_dim`:
          void this.handleSpawnBloopCoreDimCommand(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:force_hunt`:
          this.handleForceHuntState(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:force_cinematic_hunt`:
          this.handleForceCinematicHunt(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:force_mirage`:
          this.handleForceMirage(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:force_audio_haunt`:
          this.handleForceAudioHaunt(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:force_haunt`:
          this.handleForceHaunt(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:trigger_villager`:
          this.handleTriggerVillagerAttack(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:force_threaten`:
          this.handleForceThreat(player, event.message);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:force_village_demolish`:
          this.handleForceVillageDemolish(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:set_aggression`:
          this.handleSetAggression(player, event.message);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:status`:
          this.handleStatusCommand(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:config`:
          this.handleConfigCommand(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:revive`:
          this.handleReviveCommand(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:kill`:
          this.handleKillCommand(player);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:debug`:
          this.handleDebugCommand(player, event.message);
          break;
        case `${SCRIPTEVENT_NAMESPACE}:jigsaw_test`:
          world28.structureManager.placeJigsaw(
            STRUCTURE_DUNGEON,
            STRUCTURE_DUNGEON,
            20,
            event.sourceEntity.dimension,
            event.sourceEntity.location
          );
          break;
        case `${SCRIPTEVENT_NAMESPACE}:dev_world`:
          const dev = world28.getDynamicProperty("mythicus_blp:dev_world");
          if (dev === null) {
            world28.setDynamicProperty("mythicus_blp:dev_world", true);
            console.warn("Dev property initialized");
          } else {
            world28.setDynamicProperty("mythicus_blp:dev_world", !dev);
            console.warn("Dev world set to", !dev);
          }
          break;
      }
    });
  }
  static forceDebugSetup(player, state, aggression) {
    if (!BloopManager.isBloopActive) {
      BloopManager.activateBloop();
    }
    TheBloop.aggression = aggression;
    BloopStateMachine.transitionTo(state, player);
  }
  static isCommandBlocked(player) {
    if (BloopManager.isBloopDead) {
      player.sendMessage("\xA7c[Bloop] 命令被阻止：Bloop已死。");
      return true;
    }
    if (player.getGameMode() === GameMode3.Creative) {
      player.sendMessage("\xA7c[Bloop] 命令被阻止：无法在创造模式下运行。");
      return true;
    }
    return false;
  }
  static handleSpawnArenaCommand(player) {
    const coreDimension = world28.getDimension(DIMENSION_BLOOP_CORE);
    player.tryTeleport(DUNGEON_LOCATION, { dimension: coreDimension });
    const MAX_WAIT_TICKS = 200;
    let waited = 0;
    const pollInterval = system15.runInterval(() => {
      waited += 5;
      if (!player.isValid || waited >= MAX_WAIT_TICKS) {
        system15.clearRun(pollInterval);
        return;
      }
      if (!coreDimension.isChunkLoaded(DUNGEON_LOCATION)) return;
      try {
        world28.structureManager.placeJigsaw(
          STRUCTURE_DUNGEON,
          STRUCTURE_DUNGEON,
          20,
          coreDimension,
          DUNGEON_LOCATION
        );
      } catch (e) {
        if (!(e instanceof LocationInUnloadedChunkError2)) throw e;
        return;
      }
      system15.clearRun(pollInterval);
      InnerBloopManager.onPlayerArrived(player);
    }, 5);
  }
  static async handleSpawnBloopCoreDimCommand(player) {
    const dim = world28.getDimension(DIMENSION_BLOOP_CORE);
    await ensurePlatformBuilt({
      dimensionId: DIMENSION_BLOOP_CORE,
      blockId: "minecraft:deepslate",
      radius: 8,
      center: { x: 0, y: 64, z: 0 }
    });
    player.tryTeleport({ x: 0, y: 66, z: 0 }, { dimension: dim });
    player.sendMessage("\xA7a[Bloop] 已传送至Bloop核心维度。");
  }
  static handleReviveCommand(player) {
    if (!BloopManager.isBloopDead) {
      player.sendMessage("\xA7e[Bloop] Bloop还活着！");
      return;
    }
    world28.setDynamicProperty(PROP_BOSS_EXIT_OPEN, false);
    world28.setDynamicProperty(PROP_BLOOP_ALIVE, true);
    TheBloop.aggression = 0;
    BloopStateMachine.reset();
    player.sendMessage("\xA7a[Bloop] Bloop已复活！攻击性重置为 0。");
  }
  static handleKillCommand(player) {
    if (BloopManager.isBloopDead) {
      player.sendMessage("\xA7e[Bloop] Bloop已经死了！");
      return;
    }
    world28.setDynamicProperty(PROP_BLOOP_ALIVE, false);
    world28.setDynamicProperty(PROP_BOSS_EXIT_OPEN, true);
    DungeonProgress.notifyBossDefeated();
    TheBloop.aggression = 0;
    BloopStateMachine.reset();
    TheBloop.despawnAll();
    player.sendMessage("\xA7a[Bloop] Bloop已被击杀。");
  }
  static handleDebugCommand(player, message) {
    const args = message.trim().split(/\s+/);
    const subCommand = args[0]?.toLowerCase();
    if (!subCommand || subCommand === "on") {
      TheBloop.debugMode = true;
      player.sendMessage("\xA7a[Bloop] Debug mode ENABLED. Bloop will follow your view direction and cycle fade.");
      player.sendMessage(`\xA77Distance: ${TheBloop.debugDistance} blocks, Cycle time: ${TheBloop.debugFadeCycleTime}s`);
    } else if (subCommand === "off") {
      TheBloop.debugMode = false;
      player.sendMessage("\xA7e[Bloop] Debug mode DISABLED. Normal behavior resumed.");
    } else if (subCommand === "distance") {
      const value = parseFloat(args[1]);
      if (isNaN(value)) {
        player.sendMessage("\xA7c[Bloop] Usage: /scriptevent mythicus_blp:debug distance <blocks>");
        return;
      }
      TheBloop.debugDistance = value;
      player.sendMessage(`\xA7a[Bloop] Debug distance set to ${TheBloop.debugDistance} blocks`);
    } else if (subCommand === "cycle") {
      const value = parseFloat(args[1]);
      if (isNaN(value)) {
        player.sendMessage("\xA7c[Bloop] Usage: /scriptevent mythicus_blp:debug cycle <seconds>");
        return;
      }
      TheBloop.debugFadeCycleTime = value;
      player.sendMessage(`\xA7a[Bloop] Fade cycle time set to ${TheBloop.debugFadeCycleTime}s`);
    } else if (subCommand === "splines") {
      BloopManager.debugSplines = !BloopManager.debugSplines;
      if (BloopManager.debugSplines) {
        player.sendMessage(
          `\xA7a[Bloop] Spline network visualization ENABLED. ${SplineNetwork.nodeCount} nodes, ${SplineNetwork.edgeCount} edges, ${SplineNetwork.queuedConnections} queued.`
        );
      } else {
        player.sendMessage("\xA7e[Bloop] Spline visualization DISABLED.");
      }
    } else {
      player.sendMessage("\xA7e[Bloop] Debug commands:");
      player.sendMessage("\xA77  /scriptevent mythicus_blp:debug on - Enable debug mode");
      player.sendMessage("\xA77  /scriptevent mythicus_blp:debug off - Disable debug mode");
      player.sendMessage("\xA77  /scriptevent mythicus_blp:debug distance <blocks> - Set distance");
      player.sendMessage("\xA77  /scriptevent mythicus_blp:debug cycle <seconds> - Set fade cycle time");
      player.sendMessage("\xA77  /scriptevent mythicus_blp:debug splines - Toggle spline visualization");
    }
  }
  static handleForceAudioHaunt(player) {
    if (this.isCommandBlocked(player)) return;
    bloopCtx.genericCooldownTimer = 0;
    if (!BloopManager.isBloopActive) {
      BloopManager.activateBloop();
    }
    BloopStateMachine.transitionTo("audio_haunt" /* AudioHaunt */, player);
    player.sendMessage("\xA7a[Bloop] 强制音频萦绕 —— 咆哮声在 96 格外响起。");
  }
  static handleForceHaunt(player) {
    if (this.isCommandBlocked(player)) return;
    bloopCtx.genericCooldownTimer = 0;
    if (!BloopManager.isBloopActive) {
      BloopManager.activateBloop();
    }
    BloopStateMachine.transitionTo("haunt" /* Haunt */, player);
    player.sendMessage("\xA7a[Bloop] Forced spline haunt.");
  }
  static handleForceHuntState(player) {
    if (this.isCommandBlocked(player)) return;
    this.forceDebugSetup(player, "hunt" /* Hunt */, 35);
    player.sendMessage("\xA7a[Bloop] Forced to HUNT state. Aggression: 35");
  }
  static handleForceMirage(player) {
    if (this.isCommandBlocked(player)) return;
    bloopCtx.genericCooldownTimer = 0;
    if (!BloopManager.isBloopActive) BloopManager.activateBloop();
    TheBloop.aggression = 50;
    BloopStateMachine.transitionTo("threaten_bloop_mirage" /* ThreatenBloopMirage */, player);
    player.sendMessage("\xA7a[Bloop] 强制幻影威胁。");
  }
  static handleForceCinematicHunt(player) {
    if (this.isCommandBlocked(player)) return;
    bloopCtx.genericCooldownTimer = 0;
    bloopCtx.forceCinematicHunt = true;
    if (!BloopManager.isBloopActive) BloopManager.activateBloop();
    TheBloop.aggression = 90;
    BloopStateMachine.transitionTo("cinematic_hunt" /* CinematicHunt */, player);
    player.sendMessage("\xA7a[Bloop] Forced cinematic hunt \u2014 surface check bypassed.");
  }
  static handleForceThreat(player, message) {
    if (this.isCommandBlocked(player)) return;
    const arg = message.trim().toLowerCase();
    const stateMap = {
      villager: "threaten_villager_boat" /* ThreatenVillagerBoat */,
      mirage: "threaten_bloop_mirage" /* ThreatenBloopMirage */,
      grumble: "threaten_grumble_haunt" /* ThreatenGrumbleHaunt */,
      village: "village_demolish" /* VillageDemolish */
    };
    if (arg && !stateMap[arg]) {
      player.sendMessage("\xA7c[Bloop] Unknown threaten action. Use: villager | mirage | grumble | village");
      return;
    }
    const targetState = stateMap[arg] ?? BloopStateMachine.pickThreatenState(player);
    bloopCtx.genericCooldownTimer = 0;
    if (!BloopManager.isBloopActive) BloopManager.activateBloop();
    TheBloop.aggression = 50;
    BloopStateMachine.transitionTo(targetState, player);
    player.sendMessage(`\xA7a[Bloop] Forced threaten \u2014 action: \xA7f${targetState}`);
  }
  static handleForceVillageDemolish(player) {
    if (this.isCommandBlocked(player)) return;
    const pos = player.location;
    const locations = getVillageLocations();
    const radiusSq = bloopCtx.VILLAGE_SEARCH_RADIUS * bloopCtx.VILLAGE_SEARCH_RADIUS;
    const hasNearby = locations.some((v) => {
      const dx = v.x - pos.x, dz = v.z - pos.z;
      return dx * dx + dz * dz <= radiusSq;
    });
    if (!hasNearby) {
      player.sendMessage(`\xA7c[Bloop] No registered village within ${bloopCtx.VILLAGE_SEARCH_RADIUS} blocks. Summon a village marker first.`);
      return;
    }
    bloopCtx.genericCooldownTimer = 0;
    if (!BloopManager.isBloopActive) BloopManager.activateBloop();
    TheBloop.aggression = 50;
    BloopStateMachine.transitionTo("village_demolish" /* VillageDemolish */, player);
    player.sendMessage("\xA7a[Bloop] Forced VillageDemolish. \xA77(State will fallback to Standby if entry/exit blocks are not water at Y=63)");
  }
  static handleTriggerVillagerAttack(player) {
    if (this.isCommandBlocked(player)) return;
    this.forceDebugSetup(player, "threaten_villager_boat" /* ThreatenVillagerBoat */, 35);
    player.sendMessage("\xA7a[Bloop] Villager boat attack triggered! Look for the villager in a boat.");
  }
  static handleSetAggression(player, message) {
    const value = parseFloat(message);
    if (isNaN(value)) {
      player.sendMessage("\xA7c[Bloop] Usage: /scriptevent mythicus_blp:set_aggression <0-100>");
      return;
    }
    TheBloop.aggression = Math.max(0, Math.min(100, value));
    player.sendMessage(`\xA7a[Bloop] Aggression set to ${TheBloop.aggression.toFixed(1)}`);
  }
  static handleStatusCommand(player) {
    const isDead = BloopManager.isBloopDead;
    const isActive = BloopManager.isBloopActive;
    const state = BloopStateMachine.currentState;
    const stateTime = BloopStateMachine.stateTime;
    const aggression = TheBloop.aggression;
    const activityLevel = BloopStateMachine.currentActivityLevel;
    const villages = getVillageLocations();
    player.sendMessage("\xA7e=== Bloop 状态 ===");
    player.sendMessage(`\xA77永久死亡: ${isDead ? "\xA7cYES" : "\xA7aNo"}`);
    player.sendMessage(`\xA77Active: \xA7f${isActive}`);
    player.sendMessage(`\xA77状态: \xA7f${state} (${stateTime.toFixed(1)}s)`);
    player.sendMessage(`\xA77攻击性: \xA7f${aggression.toFixed(1)}/100`);
    player.sendMessage(`\xA77活动等级: \xA7f${activityLevel}`);
    player.sendMessage(`\xA77村庄 (${villages.length}): \xA7f${villages.map((v) => `(${v.x}, ${v.z})`).join(", ") || "none"}`);
    player.sendMessage(`\xA77你的坐标: \xA7f${Math.round(player.location.x)}, ${Math.round(player.location.z)}`);
  }
  static handleConfigCommand(player) {
    const cfg = bloopCtx.config;
    player.sendMessage("\xA7e=== 当前Bloop配置 ===");
    player.sendMessage(`\xA77萦绕->威胁: \xA7f${cfg.hauntToThreatenThreshold}  \xA77威胁->狩猎: \xA7f${cfg.threatenToHuntThreshold}`);
    player.sendMessage(
      `\xA77邻近伤害: \xA7f${bloopCtx.HAUNT_AGGRESSION_DAMAGE}  \xA77凝视攻击性: \xA7f${bloopCtx.HAUNT_GAZE_AGGRESSION_ENABLED} (${bloopCtx.HAUNT_GAZE_AGGRESSION_RATE}x)`
    );
    player.sendMessage(
      `\xA77冷却时间: \xA7f高 ${bloopCtx.GENERIC_COOLDOWN_HIGH_MIN}-${bloopCtx.GENERIC_COOLDOWN_HIGH_MAX}s  中 ${bloopCtx.GENERIC_COOLDOWN_MEDIUM_MIN}-${bloopCtx.GENERIC_COOLDOWN_MEDIUM_MAX}s  低 ${bloopCtx.GENERIC_COOLDOWN_LOW_MIN}-${bloopCtx.GENERIC_COOLDOWN_LOW_MAX}s`
    );
    player.sendMessage(`\xA77村庄摧毁: \xA7f${bloopCtx.enableVillageDemolish}  \xA77电影式狩猎: \xA7f${bloopCtx.enableCinematicHunt}`);
    player.sendMessage(`\xA77村民船: \xA7f${bloopCtx.enableVillagerBoat}  \xA77音频萦绕: \xA7f${bloopCtx.enableAudioHaunt}`);
  }
};

// data/modules/deep_sea_armor/deep_sea_armor.ts
import { EntityEquippableComponent, EquipmentSlot, system as system16 } from "@minecraft/server";
var DeepSeaArmor = class {
  static _tickCallback = null;
  static _maxWaterGravityStrength = 0.1;
  static _gravityBuildupRate = 5e-3;
  static _breathingIntervalMin = 100;
  // ~5s
  static _breathingIntervalMax = 260;
  // ~13s
  static _playerGravityState = /* @__PURE__ */ new Map();
  static get maxWaterGravityStrength() {
    return this._maxWaterGravityStrength;
  }
  static set maxWaterGravityStrength(value) {
    this._maxWaterGravityStrength = Math.max(0, value);
  }
  static initialize() {
    this.startTickLoop();
  }
  static startTickLoop() {
    this._tickCallback = system16.runInterval(() => {
      this.tick();
    }, 1);
  }
  static randomBreathingInterval() {
    return Math.floor(
      this._breathingIntervalMin + Math.random() * (this._breathingIntervalMax - this._breathingIntervalMin)
    );
  }
  static tick() {
    for (const player of getAllPlayers()) {
      const wearingFullSet = this.isWearingFullDeepSeaArmor(player);
      const isInWater = this.isPlayerInWater(player);
      this.applyWaterGravity(player, wearingFullSet, isInWater);
      this.applyWaterBreathing(player, wearingFullSet);
      this.applyBreathingSound(player, wearingFullSet, isInWater);
    }
  }
  static getPlayerState(player) {
    let state = this._playerGravityState.get(player.id);
    if (!state) {
      state = {
        currentGravity: 0,
        wasJumping: false,
        wasInWater: false,
        breathingCooldown: this.randomBreathingInterval()
      };
      this._playerGravityState.set(player.id, state);
    }
    return state;
  }
  static isWearingFullDeepSeaArmor(player) {
    const equip = player.getComponent(EntityEquippableComponent.componentId);
    if (!equip) return false;
    const helmet = equip.getEquipment(EquipmentSlot.Head);
    const chest = equip.getEquipment(EquipmentSlot.Chest);
    const legs = equip.getEquipment(EquipmentSlot.Legs);
    const boots = equip.getEquipment(EquipmentSlot.Feet);
    return helmet?.typeId === ITEM_DEEP_SEA_HELMET && chest?.typeId === ITEM_DEEP_SEA_CHESTPLATE && legs?.typeId === ITEM_DEEP_SEA_LEGGINGS && boots?.typeId === ITEM_DEEP_SEA_BOOTS;
  }
  static isPlayerInWater(player) {
    if (!isValidLocation(player.location, player.dimension)) return false;
    const feetPos = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y),
      z: Math.floor(player.location.z)
    };
    const block = safeGetBlock(player.dimension, feetPos);
    if (!block) return false;
    return block.typeId === MinecraftBlockTypes.Water || block.isLiquid;
  }
  static applyWaterGravity(player, wearingFullSet, isInWater) {
    const state = this.getPlayerState(player);
    const isJumping = player.isJumping;
    if (!wearingFullSet) {
      state.currentGravity = 0;
      state.wasJumping = isJumping;
      state.wasInWater = isInWater;
      return;
    }
    if (isJumping) {
      state.currentGravity = 0;
      state.wasJumping = isJumping;
      state.wasInWater = isInWater;
      return;
    }
    if (isInWater && !state.wasInWater) {
      state.currentGravity = 0;
    }
    if (state.wasJumping && !isJumping) {
      state.currentGravity = 0;
    }
    if (isInWater) {
      if (state.currentGravity < this._maxWaterGravityStrength) {
        state.currentGravity = Math.min(
          state.currentGravity + this._gravityBuildupRate,
          this._maxWaterGravityStrength
        );
      }
      player.applyImpulse({ x: 0, y: -state.currentGravity, z: 0 });
    } else {
      state.currentGravity = 0;
    }
    state.wasJumping = isJumping;
    state.wasInWater = isInWater;
  }
  static applyBreathingSound(player, wearingFullSet, isInWater) {
    if (!wearingFullSet) return;
    if (!isInWater) return;
    const state = this.getPlayerState(player);
    state.breathingCooldown--;
    if (state.breathingCooldown <= 0) {
      player.playSound("mythicus_blp:dive_suit.random.breathe", { volume: 0.7, pitch: randomPitchRange(0.9, 1.1) });
      state.breathingCooldown = this.randomBreathingInterval();
    }
  }
  static applyWaterBreathing(player, wearingFullSet) {
    if (!wearingFullSet || !player.isInWater) return;
    player.addEffect(MinecraftEffectTypes.WaterBreathing, 40, { amplifier: 0, showParticles: false });
  }
  static shutdown() {
    if (this._tickCallback !== null) {
      system16.clearRun(this._tickCallback);
      this._tickCallback = null;
    }
    this._playerGravityState.clear();
  }
};

// data/modules/submarine/submarine_controls.ts
import { BlockPermutation as BlockPermutation4, EasingType, EntityRideableComponent, Player as Player25, system as system18, world as world30 } from "@minecraft/server";

// data/modules/submarine/submarine_hit.ts
import { Player as Player24, system as system17, world as world29 } from "@minecraft/server";
var BREAK_RECOVERY_TIMEOUT_TICKS = 40;
var breakingSubmarines = /* @__PURE__ */ new Map();
function handleSubmarineHit(submarine) {
  if (!submarine.isValid) return;
  const submarineId = submarine.id;
  const existing = breakingSubmarines.get(submarineId);
  if (existing) {
    system17.clearRun(existing.timeoutId);
    breakingSubmarines.delete(submarineId);
    submarine.triggerEvent(EVENT_SUBMARINE_DESPAWN);
    return;
  }
  submarine.triggerEvent(EVENT_SUBMARINE_START_SHAKING);
  const timeoutId = system17.runTimeout(() => {
    breakingSubmarines.delete(submarineId);
    if (submarine.isValid) {
      submarine.triggerEvent(EVENT_SUBMARINE_STOP_SHAKING);
    }
  }, BREAK_RECOVERY_TIMEOUT_TICKS);
  breakingSubmarines.set(submarineId, { timeoutId });
}
world29.afterEvents.entityHitEntity.subscribe((event) => {
  const target = event.hitEntity;
  if (!target?.isValid) return;
  if (target.typeId !== "mythicus_blp:submarine") return;
  if (!(event.damagingEntity instanceof Player24)) return;
  handleSubmarineHit(target);
});

// data/modules/submarine/submarine_flashlight.ts
import { BlockPermutation as BlockPermutation3 } from "@minecraft/server";
var FLASHLIGHT_RANGE = 24;
var LIGHT_LEVEL_MAX = 15;
var LIGHT_LEVEL_MIN = 15;
var BEAM_STEP = 1;
function makeFlashlightState() {
  return { lightPositions: [] };
}
function updateFlashlight(submarine, state, sideOffset, beamDirection) {
  const dim = submarine.dimension;
  const origin = submarine.location;
  const yawRad = submarine.getRotation().y * Math.PI / 180;
  const subForward = {
    x: -Math.sin(yawRad),
    y: 0,
    z: Math.cos(yawRad)
  };
  const rayOrigin = {
    x: origin.x + Math.cos(yawRad) * sideOffset + subForward.x,
    y: origin.y - 1,
    z: origin.z + Math.sin(yawRad) * sideOffset + subForward.z
  };
  clearFlashlight(dim, state);
  const hit = safeGetBlockFromRay(dim, rayOrigin, beamDirection, {
    includeLiquidBlocks: false,
    includePassableBlocks: false,
    maxDistance: FLASHLIGHT_RANGE
  });
  const marchEnd = hit ? (() => {
    const h = hit.block.location;
    const dx = h.x - rayOrigin.x;
    const dy = h.y - rayOrigin.y;
    const dz = h.z - rayOrigin.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  })() : FLASHLIGHT_RANGE;
  let lastX = NaN, lastY = NaN, lastZ = NaN;
  for (let d = 0; d <= marchEnd; d += BEAM_STEP) {
    const bx = Math.floor(rayOrigin.x + beamDirection.x * d);
    const by = Math.floor(rayOrigin.y + beamDirection.y * d);
    const bz = Math.floor(rayOrigin.z + beamDirection.z * d);
    if (bx === lastX && by === lastY && bz === lastZ) continue;
    lastX = bx;
    lastY = by;
    lastZ = bz;
    const t = 1 - d / FLASHLIGHT_RANGE;
    const level = Math.round(LIGHT_LEVEL_MIN + (LIGHT_LEVEL_MAX - LIGHT_LEVEL_MIN) * t * t);
    addLightBlock(dim, { x: bx, y: by, z: bz }, level, state);
  }
}
function addLightBlock(dim, pos, level, state) {
  const block = safeGetBlock(dim, pos);
  if (!block?.isLiquid) return;
  state.lightPositions.push(pos);
  safeSetBlockPermutation(
    dim,
    pos,
    BlockPermutation3.resolve("minecraft:light_block", {
      block_light_level: level
    })
  );
}
function clearFlashlight(dim, state) {
  const waterPerm = BlockPermutation3.resolve(MinecraftBlockTypes.Water);
  for (const pos of state.lightPositions) {
    safeSetBlockPermutation(dim, pos, waterPerm);
  }
  state.lightPositions = [];
}

// data/modules/submarine/submarine_controls.ts
var ACCELERATION = 0.02;
var DRAG = 0.8;
var MAX_SPEED = 0.2;
var GRAVITY_IMPULSE = -0.05;
var LIGHT_SIDE_OFFSET = 1.094;
var CAM_DISTANCE = 8;
var CAM_HEIGHT = 5;
var CAM_PITCH = 30;
var CAM_PITCH_RANGE = 25;
var CAM_EASE_TIME = 0.2;
var CAM_CLEAR_REASSERT_TICKS = 5;
var SUBMARINE_AGGRO_DROP_RADIUS = 16;
var DEEP_SEA_TARGET_LOST_EVENTS = {
  "mythicus_blp:anglerfish": "mythicus_blp:target_lost",
  "mythicus_blp:deep_sea_dolphin": "mythicus_blp:on_calm",
  "mythicus_blp:deep_sea_drowned": "mythicus_blp:lost_target",
  "mythicus_blp:deep_sea_nautilus": "mythicus_blp:target_lost",
  "mythicus_blp:deep_sea_pufferfish": "mythicus_blp:target_lost",
  "mythicus_blp:deep_sea_salmon": "mythicus_blp:target_lost",
  "mythicus_blp:deep_sea_turtle": "mythicus_blp:start_crab_to_turtle"
};
function computeBeamDirection(player, submarine) {
  const playerRotation = player.getRotation();
  const submarineYaw = submarine.getRotation().y;
  let relativeYaw = playerRotation.y - submarineYaw;
  relativeYaw = ((relativeYaw + 180) % 360 + 360) % 360 - 180;
  const clampedYaw = clampNumber(relativeYaw, -30, 30);
  const clampedPitch = clampNumber(playerRotation.x, -30, 30);
  const absoluteYawRad = (submarineYaw + clampedYaw) * Math.PI / 180;
  const pitchRad = clampedPitch * Math.PI / 180;
  const direction = {
    x: -Math.sin(absoluteYawRad) * Math.cos(pitchRad),
    y: -Math.sin(pitchRad),
    z: Math.cos(absoluteYawRad) * Math.cos(pitchRad)
  };
  return { direction, clampedYaw, clampedPitch };
}
var SubmarineController = class {
  static _activeSubmarines = /* @__PURE__ */ new Map();
  static initialize() {
    world30.afterEvents.dataDrivenEntityTrigger.subscribe((e) => {
      if (e.entity.typeId !== ENTITY_SUBMARINE) return;
      if (e.eventId === EVENT_SUBMARINE_RIDER_ENTER) {
        this.onRiderEnter(e.entity);
      } else if (e.eventId === EVENT_SUBMARINE_RIDER_EXIT) {
        this.onRiderExit(e.entity);
      }
    });
    world30.beforeEvents.playerLeave.subscribe((event) => {
      for (const [submarineId, state] of this._activeSubmarines) {
        if (state.player.id !== event.player.id) continue;
        this._activeSubmarines.delete(submarineId);
        return;
      }
    });
    world30.afterEvents.playerSpawn.subscribe((e) => {
      this.clearStaleSubmarineTag(e.player);
    });
    system18.runInterval(() => {
      this.tick();
    }, 1);
  }
  static onRiderEnter(submarine) {
    const rideable = submarine.getComponent(EntityRideableComponent.componentId);
    if (!rideable) return;
    const riders = rideable.getRiders();
    const player = riders.find((r) => r instanceof Player25);
    if (!player) return;
    const leftRaw = submarine.getDynamicProperty("mythicus_blp:flashlight_left");
    const rightRaw = submarine.getDynamicProperty("mythicus_blp:flashlight_right");
    this._activeSubmarines.set(submarine.id, {
      submarine,
      player,
      velocity: { x: 0, y: 0, z: 0 },
      yaw: submarine.getRotation().y,
      flashlightLeft: leftRaw ? { lightPositions: JSON.parse(leftRaw) } : makeFlashlightState(),
      flashlightRight: rightRaw ? { lightPositions: JSON.parse(rightRaw) } : makeFlashlightState()
    });
    player.addTag(TAG_IN_SUBMARINE);
    this.dropNearbyDeepSeaAggro(player);
  }
  static onRiderExit(submarine) {
    const state = this._activeSubmarines.get(submarine.id);
    this._activeSubmarines.delete(submarine.id);
    if (!state) return;
    clearFlashlight(submarine.dimension, state.flashlightLeft);
    clearFlashlight(submarine.dimension, state.flashlightRight);
    submarine.setDynamicProperty("mythicus_blp:flashlight_left", void 0);
    submarine.setDynamicProperty("mythicus_blp:flashlight_right", void 0);
    state.player.removeTag(TAG_IN_SUBMARINE);
    this.clearRiderCamera(state.player);
    submarine.setProperty("mythicus_blp:speed", 0);
    submarine.setProperty("mythicus_blp:light_yaw", 0);
    submarine.setProperty("mythicus_blp:light_pitch", 0);
    const airLocation = state.player.getHeadLocation();
    const originalBlock = safeGetBlock(submarine.dimension, airLocation);
    const wasWater = originalBlock?.typeId === MinecraftBlockTypes.Water;
    safeSetBlockPermutation(submarine.dimension, airLocation, BlockPermutation4.resolve(MinecraftBlockTypes.Air));
    if (wasWater) {
      system18.runTimeout(() => {
        safeSetBlockPermutation(submarine.dimension, airLocation, BlockPermutation4.resolve(MinecraftBlockTypes.Water));
      }, 1);
    }
  }
  static clearRiderCamera(player) {
    if (player.isValid) {
      player.camera.clear();
    }
    for (let tickOffset = 1; tickOffset <= CAM_CLEAR_REASSERT_TICKS; tickOffset++) {
      system18.runTimeout(() => {
        if (!player.isValid) return;
        if (player.hasTag(TAG_IN_SUBMARINE)) return;
        player.camera.clear();
      }, tickOffset);
    }
  }
  static tick() {
    for (const [id, state] of this._activeSubmarines) {
      const submarineValid = state.submarine.isValid;
      const playerValid = state.player.isValid;
      if (!submarineValid || !playerValid) {
        if (playerValid) {
          state.player.removeTag(TAG_IN_SUBMARINE);
          this.clearRiderCamera(state.player);
        }
        if (submarineValid) {
          clearFlashlight(state.submarine.dimension, state.flashlightLeft);
          clearFlashlight(state.submarine.dimension, state.flashlightRight);
        }
        this._activeSubmarines.delete(id);
        continue;
      }
      const rideable = state.submarine.getComponent(EntityRideableComponent.componentId);
      const isRiding = rideable?.getRiders().some((r) => r.id === state.player.id) ?? false;
      if (!isRiding) {
        state.player.removeTag(TAG_IN_SUBMARINE);
        this.clearRiderCamera(state.player);
        clearFlashlight(state.submarine.dimension, state.flashlightLeft);
        clearFlashlight(state.submarine.dimension, state.flashlightRight);
        state.submarine.setProperty("mythicus_blp:speed", 0);
        state.submarine.setProperty("mythicus_blp:light_yaw", 0);
        state.submarine.setProperty("mythicus_blp:light_pitch", 0);
        this._activeSubmarines.delete(id);
        continue;
      }
      this.updateSubmarine(state);
    }
  }
  static dropNearbyDeepSeaAggro(player) {
    for (const typeId in DEEP_SEA_TARGET_LOST_EVENTS) {
      const event = DEEP_SEA_TARGET_LOST_EVENTS[typeId];
      const nearby = safeGetEntities(player.dimension, {
        type: typeId,
        location: player.location,
        maxDistance: SUBMARINE_AGGRO_DROP_RADIUS
      });
      for (const entity of nearby) {
        try {
          entity.triggerEvent(event);
        } catch {
        }
      }
    }
  }
  static clearStaleSubmarineTag(player) {
    if (!player.hasTag(TAG_IN_SUBMARINE)) return;
    for (const state of this._activeSubmarines.values()) {
      if (state.player.id === player.id) return;
    }
    player.removeTag(TAG_IN_SUBMARINE);
  }
  static updateSubmarine(state) {
    const { player, submarine } = state;
    if (!submarine.isInWater) {
      submarine.applyImpulse({ x: 0, y: GRAVITY_IMPULSE, z: 0 });
      return;
    }
    const moveInput = player.inputInfo.getMovementVector();
    if (moveInput.y > 0) {
      const viewDir = player.getViewDirection();
      const dirX = viewDir.x * moveInput.y;
      const dirY = viewDir.y * moveInput.y;
      const dirZ = viewDir.z * moveInput.y;
      const dirLen = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);
      if (dirLen > 1e-3) {
        const nx = dirX / dirLen;
        const ny = dirY / dirLen;
        const nz = dirZ / dirLen;
        const currentSpeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.y ** 2 + state.velocity.z ** 2);
        const newSpeed = currentSpeed + ACCELERATION;
        state.velocity.x = nx * newSpeed;
        state.velocity.y = ny * newSpeed;
        state.velocity.z = nz * newSpeed;
      }
    }
    state.velocity.x *= DRAG;
    state.velocity.y *= DRAG;
    state.velocity.z *= DRAG;
    const speed = Math.sqrt(state.velocity.x ** 2 + state.velocity.y ** 2 + state.velocity.z ** 2);
    if (speed < 1e-3) {
      state.velocity.x = 0;
      state.velocity.y = 0;
      state.velocity.z = 0;
    }
    if (speed > MAX_SPEED) {
      const scale = MAX_SPEED / speed;
      state.velocity.x *= scale;
      state.velocity.y *= scale;
      state.velocity.z *= scale;
    }
    submarine.applyImpulse(state.velocity);
    const existingWaterBreathing = player.getEffect(MinecraftEffectTypes.WaterBreathing);
    if (!existingWaterBreathing || existingWaterBreathing.duration <= 2) {
      player.addEffect(MinecraftEffectTypes.WaterBreathing, 5, { amplifier: 255, showParticles: false });
    }
    const beam = computeBeamDirection(player, submarine);
    submarine.setProperty("mythicus_blp:light_yaw", beam.clampedYaw);
    submarine.setProperty("mythicus_blp:light_pitch", beam.clampedPitch);
    updateFlashlight(submarine, state.flashlightLeft, +LIGHT_SIDE_OFFSET, beam.direction);
    updateFlashlight(submarine, state.flashlightRight, -LIGHT_SIDE_OFFSET, beam.direction);
    submarine.setDynamicProperty("mythicus_blp:flashlight_left", JSON.stringify(state.flashlightLeft.lightPositions));
    submarine.setDynamicProperty("mythicus_blp:flashlight_right", JSON.stringify(state.flashlightRight.lightPositions));
    if (speed > 0.01) {
      const motionYaw = -Math.atan2(state.velocity.x, state.velocity.z) * (180 / Math.PI);
      submarine.setRotation({ x: 0, y: motionYaw });
    }
    const subYaw = submarine.getRotation().y;
    const yawRad = subYaw * Math.PI / 180;
    const forwardX = -Math.sin(yawRad);
    const forwardZ = Math.cos(yawRad);
    const signedSpeed = state.velocity.x * forwardX + state.velocity.z * forwardZ;
    submarine.setProperty("mythicus_blp:speed", signedSpeed);
    player.camera.setCamera("minecraft:free", {
      easeOptions: { easeTime: CAM_EASE_TIME, easeType: EasingType.Linear },
      location: {
        x: submarine.location.x + Math.sin(yawRad) * CAM_DISTANCE,
        y: submarine.location.y + CAM_HEIGHT,
        z: submarine.location.z - Math.cos(yawRad) * CAM_DISTANCE
      },
      rotation: { x: CAM_PITCH - state.velocity.y / MAX_SPEED * CAM_PITCH_RANGE, y: subYaw }
    });
  }
};

// data/modules/submarine/submarine_repulsion.ts
import { system as system19, world as world31 } from "@minecraft/server";
var REPULSION_RADIUS = 8;
var REPULSION_HORIZONTAL_STRENGTH = 0.6;
var REPULSION_INTERVAL_TICKS = 10;
var HOSTILE_FAMILIES = ["monster"];
function initializeSubmarineRepulsion() {
  system19.runInterval(tick, REPULSION_INTERVAL_TICKS);
}
function tick() {
  for (const player of world31.getPlayers()) {
    if (!player.hasTag(TAG_IN_SUBMARINE)) continue;
    if (!player.isInWater) continue;
    repelHostilesAround(player);
  }
}
function repelHostilesAround(player) {
  const origin = player.location;
  const dim = player.dimension;
  const candidates = safeGetEntities(dim, {
    families: HOSTILE_FAMILIES,
    location: origin,
    maxDistance: REPULSION_RADIUS
  });
  for (const mob of candidates) {
    if (!mob.isValid) continue;
    const dx = mob.location.x - origin.x;
    const dz = mob.location.z - origin.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) continue;
    const nx = dx / dist;
    const nz = dz / dist;
    mob.applyImpulse({
      x: nx * REPULSION_HORIZONTAL_STRENGTH,
      y: 0,
      z: nz * REPULSION_HORIZONTAL_STRENGTH
    });
  }
}

// data/modules/world_init.ts
import { system as system20, world as world32 } from "@minecraft/server";
system20.run(() => {
  world32.gameRules.showTags = false;
  if (world32.getDynamicProperty("mythicus_blp:dev_world") === void 0) {
    world32.setDynamicProperty("mythicus_blp:dev_world", false);
  }
});

// data/modules/bloop_altar/altar.ts
import { EntityItemComponent, system as system21, world as world33 } from "@minecraft/server";
var SUMMON_ITEM_ID = "mythicus_blp:fishy_offering";
system21.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("mythicus_blp:bloop_altar", {
    onPlayerInteract({ player }) {
      if (!player?.isValid) return;
      player.onScreenDisplay.setActionBar({ translate: "mythicus_blp.bloop_altar.action.interact" });
    },
    onEntityFallOn(B, C) {
      if (!B.entity?.isValid) return;
      if (B.entity.typeId !== "minecraft:item") return;
      const item = B.entity.getComponent(EntityItemComponent.componentId);
      if (item?.itemStack?.typeId != SUMMON_ITEM_ID) return;
      item.entity.remove();
      if (BloopManager.isBloopDead) {
        world33.setDynamicProperty(PROP_BOSS_EXIT_OPEN, false);
        world33.setDynamicProperty(PROP_BLOOP_ALIVE, true);
        world33.sendMessage({ translate: "mythicus_blp.bloop_altar.summoned" });
        const particleLocation = Vector3Utils.add(B.block.location, { x: 0.5, y: 0.9, z: 0.5 });
        safeSpawnParticle(B.dimension, "mythicus_blp:bloop_summon_emitter", particleLocation);
        safePlaySound(B.dimension, "mythicus_blp:bloop.resummon", particleLocation, { volume: 1, pitch: 1 });
      } else {
        TheBloop.aggression = 100;
        const nearestPlayer = B.block.dimension.getPlayers({ location: B.block.location, maxDistance: 10 })[0];
        nearestPlayer?.sendMessage({ translate: "mythicus_blp.bloop_altar.still_alive" });
        const particleLocation = Vector3Utils.add(B.block.location, { x: 0.5, y: 0.9, z: 0.5 });
        safeSpawnParticle(B.dimension, "mythicus_blp:bloop_anger_emitter", particleLocation);
        safePlaySound(B.dimension, "mythicus_blp:bloop.altar_alive", particleLocation, { volume: 1, pitch: 1 });
      }
    }
  });
});

// data/modules/player/player_management.ts
import { EntityHealthComponent as EntityHealthComponent6, system as system28, world as world39 } from "@minecraft/server";

// data/modules/bosses/bloop_core/states/death.ts
import { EntityComponentTypes as EntityComponentTypes2, ItemStack as ItemStack2, TicksPerSecond, world as world35 } from "@minecraft/server";

// data/modules/bosses/bloop_core/movement_helper.ts
import { system as system22, world as world34 } from "@minecraft/server";
var MovementHelper = class {
  runId;
  currentTick = 0;
  constructor(entity, target, durationTicks, onDone) {
    const start = { ...entity.location };
    this.runId = system22.runInterval(() => {
      this.currentTick++;
      const t = Math.min(this.currentTick / durationTicks, 1);
      if (entity.isValid) {
        entity.tryTeleport({
          x: start.x + (target.x - start.x) * t,
          y: start.y + (target.y - start.y) * t,
          z: start.z + (target.z - start.z) * t
        });
        setHeightProperty(entity);
      }
      if (this.currentTick >= durationTicks) {
        this.stop();
        onDone?.();
      }
    }, 1);
  }
  stop() {
    system22.clearRun(this.runId);
  }
};
function moveEntityTo(entity, target) {
  if (!entity.isValid) return;
  entity.tryTeleport(target);
  setHeightProperty(entity);
}
var ARENA_BLOCK_TYPES = /* @__PURE__ */ new Set([
  "mythicus_blp:bloop_wall_1",
  "mythicus_blp:bloop_wall_2",
  "mythicus_blp:bloop_wall_3",
  "mythicus_blp:bloop_wall_4",
  "mythicus_blp:bloop_spine_ground"
]);
function computeArenaCenter(dimension, origin) {
  const MAX_DIST = 25;
  const northHit = safeGetBlockFromRay(dimension, origin, { x: 0, y: 0, z: -1 }, { maxDistance: MAX_DIST });
  const southHit = safeGetBlockFromRay(dimension, origin, { x: 0, y: 0, z: 1 }, { maxDistance: MAX_DIST });
  const eastHit = safeGetBlockFromRay(dimension, origin, { x: 1, y: 0, z: 0 }, { maxDistance: MAX_DIST });
  const westHit = safeGetBlockFromRay(dimension, origin, { x: -1, y: 0, z: 0 }, { maxDistance: MAX_DIST });
  const northZ = northHit && ARENA_BLOCK_TYPES.has(northHit.block.typeId) ? northHit.block.location.z : origin.z;
  const southZ = southHit && ARENA_BLOCK_TYPES.has(southHit.block.typeId) ? southHit.block.location.z : origin.z;
  const eastX = eastHit && ARENA_BLOCK_TYPES.has(eastHit.block.typeId) ? eastHit.block.location.x : origin.x;
  const westX = westHit && ARENA_BLOCK_TYPES.has(westHit.block.typeId) ? westHit.block.location.x : origin.x;
  return {
    x: (eastX + westX) / 2 + 0.5,
    y: origin.y,
    z: (northZ + southZ) / 2 + 0.5
  };
}
var cachedCoreLocationRaw;
var cachedCorePos = null;
function getCorePos() {
  const raw = world34.getDynamicProperty(PROP_BLOOP_CORE_LOCATION);
  if (!raw) return null;
  if (raw !== cachedCoreLocationRaw) {
    cachedCoreLocationRaw = raw;
    cachedCorePos = JSON.parse(raw);
  }
  return cachedCorePos;
}
function setHeightProperty(entity) {
  if (!entity.isValid) return;
  const height = entity.getProperty("mythicus_blp:height") ?? null;
  if (height == null) return;
  const corePos = getCorePos();
  if (!corePos) return;
  const heightDifference = corePos.y - entity.location.y;
  entity.setProperty("mythicus_blp:height", heightDifference ?? 0);
}

// data/modules/bosses/bloop_core/states/death.ts
var DEATH_DURATION = TicksPerSecond * 5;
var TELEPORT_DELAY = TicksPerSecond * 5;
var XP_BASE_LEVELS = 30;
var XP_ORBS_PER_LEVEL = 30;
var XP_KILL_COUNT_CAP = 12;
var XP_ORBS_PER_TICK = 10;
var XP_RAIN_HEIGHT_MIN = 8;
var XP_RAIN_HEIGHT_MAX = 22;
var XP_RAIN_RADIUS = 4;
var deathState = {
  onEnter(entity, context) {
    entity.setProperty(PROP_HEART_STATE, "death");
    context.memory.deathComplete = false;
    world35.setDynamicProperty(PROP_BLOOP_ALIVE, false);
    InnerBloopManager.onBossDefeated();
    const players = entity.dimension.getPlayers({
      location: entity.location,
      maxDistance: 100
    });
    if (players.length > 0) {
      context.memory.killerName = players[0].name;
      players[0].sendMessage("\xA7c\xA7lThe Bloop's core has been destroyed!");
      players[0].sendMessage("\xA77The Bloop trembles...");
    }
    safePlaySound(entity.dimension, SOUND_HEART_DEATH, entity.location, {
      volume: 5.5,
      pitch: 1
    });
  },
  onUpdate(entity, context) {
    if (!entity.isValid) return;
    const remaining = context.memory.xpOrbsRemaining;
    if (remaining === void 0 || remaining <= 0) return;
    const batch = Math.min(remaining, XP_ORBS_PER_TICK);
    const center = entity.location;
    const dimension = entity.dimension;
    for (let i = 0; i < batch; i++) {
      const angle = Math.random() * 2 * Math.PI;
      const radius = Math.random() * XP_RAIN_RADIUS;
      safeSpawnEntity(dimension, MinecraftEntityTypes.XpOrb, {
        x: center.x + radius * Math.cos(angle),
        y: center.y + XP_RAIN_HEIGHT_MIN + Math.random() * (XP_RAIN_HEIGHT_MAX - XP_RAIN_HEIGHT_MIN),
        z: center.z + radius * Math.sin(angle)
      });
    }
    context.memory.xpOrbsRemaining = remaining - batch;
  },
  Timeline: [
    {
      time: 0,
      action(entity, context) {
        for (const player of getPlayersInRadius(entity, 100)) {
          applyCameraShake(player, 1, 1, "positional");
        }
      }
    },
    {
      time: 1 * TicksPerSecond,
      action(entity, context) {
        for (const player of getPlayersInRadius(entity, 100)) {
          applyCameraShake(player, 0.5, 1, "positional");
        }
      }
    },
    {
      time: 2 * TicksPerSecond,
      action(entity, context) {
        for (const player of getPlayersInRadius(entity, 100)) {
          applyCameraShake(player, 0.33, 1, "positional");
        }
      }
    },
    {
      time: 3 * TicksPerSecond,
      action(entity, context) {
        for (const player of getPlayersInRadius(entity, 100)) {
          applyCameraShake(player, 0.15, 1, "positional");
        }
        const floor = context.memory.dungeonFloor;
        if (!floor) return;
        moveEntityTo(entity, { x: entity.location.x, y: floor.y, z: entity.location.z });
      }
    },
    {
      time: DEATH_DURATION,
      action(entity, context) {
        if (entity.getDynamicProperty("bloop_loot_dropped")) return;
        entity.setDynamicProperty("bloop_loot_dropped", true);
        entity.addEffect(MinecraftEffectTypes.Invisibility, 999, { amplifier: 1, showParticles: false });
        dropLoot(entity);
        xpExplosionBurst(entity);
        initXpOrbDrop(entity, context);
        world35.setDynamicProperty(PROP_BOSS_EXIT_OPEN, true);
      }
    },
    {
      time: DEATH_DURATION + TELEPORT_DELAY,
      action(entity, context) {
        entity.remove();
      }
    }
  ]
};
function initXpOrbDrop(entity, context) {
  if (!entity.isValid) return;
  const levels = XP_BASE_LEVELS + Math.min(BloopStats.killCount, XP_KILL_COUNT_CAP);
  context.memory.xpOrbsRemaining = levels * XP_ORBS_PER_LEVEL;
}
function xpExplosionBurst(entity) {
  if (!entity.isValid) return;
  const { x, y, z } = entity.location;
  const dimension = entity.dimension;
  safeSpawnParticle(dimension, "minecraft:huge_explosion_emitter", { x, y: y + 1, z });
  safeSpawnParticle(dimension, "minecraft:huge_explosion_emitter", { x, y: y + XP_RAIN_HEIGHT_MIN, z });
  safePlaySound(dimension, "random.explode", { x, y: y + 1, z }, { volume: 4, pitch: 0.7 });
}
function dropLoot(entity) {
  if (!entity.isValid) return;
  const location = entity.location;
  const dimension = entity.dimension;
  if (!dimension.isChunkLoaded(location)) return;
  for (const player of getPlayersInRadius(entity, 100)) {
    giveOrDrop(player, new ItemStack2("mythicus_blp:ancient_soul", 1));
    giveOrDrop(player, new ItemStack2("mythicus_blp:ancient_anchor", 1));
  }
}
function giveOrDrop(player, item) {
  const inventory = player.getComponent(EntityComponentTypes2.Inventory);
  if (!inventory?.container) {
    safeSpawnItem(player.dimension, item, player.location);
    return;
  }
  const leftover = inventory.container.addItem(item);
  if (leftover) {
    safeSpawnItem(player.dimension, leftover, player.location);
  }
}
function getPlayersInRadius(entity, radius) {
  return entity.dimension.getPlayers({
    location: entity.location,
    maxDistance: radius
  });
}

// data/modules/bosses/bloop_core/shockwave_attack.ts
import { MolangVariableMap as MolangVariableMap3, system as system23 } from "@minecraft/server";
var RING_WIDTH = 1;
var JUMP_CLEAR_HEIGHT = 0.5;
var ShockwaveAttack = class {
  constructor(entity, expandRate, maxRadius, damage, knockback, enraged) {
    this.entity = entity;
    this.expandRate = expandRate;
    this.maxRadius = maxRadius;
    this.damage = damage;
    this.knockback = knockback;
    this.enraged = enraged;
    const loc = entity.location;
    this.origin = { x: loc.x, y: loc.y, z: loc.z };
    this.dimension = entity.dimension;
    this.runId = system23.runInterval(() => this.tick(), 2);
  }
  currentRadius = 0;
  hitPlayers = [];
  runId;
  origin;
  dimension;
  tick() {
    if (!this.entity.isValid) {
      this.stop();
      return;
    }
    if (this.currentRadius <= this.maxRadius) {
      this.currentRadius += this.expandRate;
      this.spawnParticles();
      this.checkHits();
    } else {
      if (this.entity.isValid) this.entity.setProperty(PROP_IS_ATTACKING, false);
      this.stop();
    }
  }
  stop() {
    system23.clearRun(this.runId);
  }
  spawnParticles() {
    const o = this.origin;
    const molang = new MolangVariableMap3();
    molang.setFloat("variable.distance", this.currentRadius);
    safeSpawnParticle(this.dimension, PARTICLE_SHOCKWAVE, o, molang);
    for (let i = 0; i < 4; i++) {
      const angle = i * (Math.PI / 2);
      const soundPos = {
        x: o.x + Math.cos(angle) * this.currentRadius,
        y: o.y,
        z: o.z + Math.sin(angle) * this.currentRadius
      };
      safePlaySound(this.dimension, "mythicus_blp:core.slam_ripple", soundPos, { volume: 1, pitch: randomPitchRange(0.95, 1.05) });
    }
  }
  checkHits() {
    const r = this.currentRadius;
    const o = this.origin;
    const players = this.dimension.getPlayers({
      location: o,
      maxDistance: r + RING_WIDTH + 2
    });
    for (const player of players) {
      if (this.hitPlayers.includes(player.id)) continue;
      if (!player.isValid) continue;
      const dx = player.location.x - o.x;
      const dz = player.location.z - o.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < r - RING_WIDTH || dist > r + RING_WIDTH) continue;
      const playerAboveFloor = player.location.y - o.y;
      if (!player.isOnGround && playerAboveFloor > JUMP_CLEAR_HEIGHT) continue;
      this.hitPlayers.push(player.id);
      player.applyDamage(this.damage);
      if (dist > 0.1) {
        const nx = dx / dist;
        const nz = dz / dist;
        player.applyKnockback({ x: nx * this.knockback, z: nz * this.knockback }, 0.5);
      }
      applyCameraShake(player, this.enraged ? 0.8 : 0.5, 0.3);
    }
  }
};

// data/modules/bosses/bloop_core/states/double_shockwave.ts
var CHARGE_TIME = 30;
var SLAM_DELAY = 2;
var TRANSITION_OFFSET = 5;
var BOUNCE_DELAY = 0;
var ASCENT_GAME_TICKS = 7;
var ASCENT_FSM_UPDATES = 7;
var DESCENT_GAME_TICKS = 7;
var DESCENT_FSM_UPDATES = 7;
var T_BOUNCE_START = CHARGE_TIME + SLAM_DELAY + BOUNCE_DELAY;
var T_DESCENT_START = T_BOUNCE_START + ASCENT_FSM_UPDATES;
var T_SECOND_SLAM = T_DESCENT_START + DESCENT_FSM_UPDATES;
var EXPAND_RATE = 1;
var EXPAND_RATE_ENRAGED = 1.5;
var SHOCKWAVE_RADIUS = 20;
var SHOCKWAVE_RADIUS_ENRAGED = 20;
var SHOCKWAVE_DAMAGE = 8;
var KNOCKBACK_STRENGTH = 1.5;
var KNOCKBACK_STRENGTH_ENRAGED = 2.5;
var doubleShockwaveState = {
  onEnter(entity, context) {
    const enraged = entity.hasTag("heart_enraged");
    entity.setProperty(PROP_HEART_STATE, "shockwave");
    entity.setProperty(PROP_IS_CHARGING, true);
    context.memory.expandRate = enraged ? EXPAND_RATE_ENRAGED : EXPAND_RATE;
    context.memory.maxRadius = enraged ? SHOCKWAVE_RADIUS_ENRAGED : SHOCKWAVE_RADIUS;
    context.memory.damage = SHOCKWAVE_DAMAGE;
    context.memory.knockback = enraged ? KNOCKBACK_STRENGTH_ENRAGED : KNOCKBACK_STRENGTH;
    context.memory.enraged = enraged;
    context.memory.endAt = T_SECOND_SLAM + SLAM_DELAY + TRANSITION_OFFSET;
    const arenaCenter = context.memory.arenaCenter ?? entity.location;
    if (!context.memory.dungeonFloor) {
      const floorBlock = safeGetBlockBelow(entity.dimension, { x: arenaCenter.x, y: entity.location.y, z: arenaCenter.z }, {
        excludeTypes: ["minecraft:air", "minecraft:light_block"]
      });
      if (floorBlock) {
        context.memory.dungeonFloor = { x: arenaCenter.x, y: floorBlock.y + 1, z: arenaCenter.z };
      }
    }
    const floor = context.memory.dungeonFloor;
    context.memory.bounceMidpoint = floor ? { x: arenaCenter.x, y: (floor.y + arenaCenter.y) / 2, z: arenaCenter.z } : void 0;
    safePlaySound(entity.dimension, SOUND_HEART_CHARGE, entity.location, {
      volume: 2,
      pitch: enraged ? 0.7 : 0.8
    });
  },
  Timeline: [
    {
      time: CHARGE_TIME,
      action(entity, context) {
        entity.setProperty(PROP_IS_CHARGING, false);
        safePlaySound(entity.dimension, SOUND_HEART_SHOCKWAVE, entity.location, {
          volume: 3.5,
          pitch: context.memory.enraged ? 0.5 : 0.7
        });
        if (context.memory.dungeonFloor) {
          moveEntityTo(entity, context.memory.dungeonFloor);
        }
        entity.setProperty(PROP_IS_ATTACKING, true);
        const slamPlayers = entity.dimension.getPlayers({
          location: entity.location,
          maxDistance: context.memory.maxRadius + 10
        });
        for (const player of slamPlayers) {
          if (!player?.isValid) continue;
          applyProximityCameraShake(player, entity.location, 20, 0.5, 1.5, 1, "positional");
        }
      }
    },
    {
      time: CHARGE_TIME + 2,
      action(entity, context) {
        if (context.memory.dungeonFloor) new MovementHelper(entity, context.memory.dungeonFloor, 3);
      }
    },
    {
      time: CHARGE_TIME + SLAM_DELAY,
      action(entity, context) {
        new ShockwaveAttack(
          entity,
          context.memory.expandRate,
          context.memory.maxRadius,
          context.memory.damage,
          context.memory.knockback,
          context.memory.enraged
        );
      }
    },
    {
      time: T_BOUNCE_START,
      action(entity, context) {
        entity.setProperty(PROP_IS_CHARGING, true);
        if (context.memory.bounceMidpoint) new MovementHelper(entity, context.memory.bounceMidpoint, ASCENT_GAME_TICKS);
      }
    },
    {
      time: T_DESCENT_START,
      action(entity, context) {
        entity.setProperty(PROP_IS_CHARGING, false);
        if (context.memory.dungeonFloor) new MovementHelper(entity, context.memory.dungeonFloor, DESCENT_GAME_TICKS);
      }
    },
    {
      time: T_SECOND_SLAM,
      action(entity, context) {
        safePlaySound(entity.dimension, SOUND_HEART_SHOCKWAVE, entity.location, {
          volume: 4,
          pitch: randomPitchRange(0.95, 1.05)
        });
        if (context.memory.dungeonFloor) moveEntityTo(entity, context.memory.dungeonFloor);
        const slamPlayers = entity.dimension.getPlayers({
          location: entity.location,
          maxDistance: context.memory.maxRadius + 10
        });
        for (const player of slamPlayers) {
          if (!player?.isValid) continue;
          player.runCommand(
            `camerashake add @s ${context.memory.enraged ? 1.2 : 0.8} 0.4 positional`
          );
        }
      }
    },
    {
      time: T_SECOND_SLAM + SLAM_DELAY,
      action(entity, context) {
        new ShockwaveAttack(
          entity,
          context.memory.expandRate,
          context.memory.maxRadius,
          context.memory.damage,
          context.memory.knockback,
          context.memory.enraged
        );
      }
    }
  ],
  onExit(entity) {
    safePlaySound(entity.dimension, "mythicus_blp:core.slide_move", entity.location, { volume: 4, pitch: randomPitchRange(0.95, 1.05) });
  },
  transitions: [
    {
      to: "Idle",
      condition: (_, context) => context.timeInState > (context.memory.endAt ?? 82)
    }
  ]
};

// data/modules/bosses/bloop_core/states/heartbeat_shockwave.ts
import { system as system24 } from "@minecraft/server";
var SHOCKWAVE_COUNT = 5;
var SHOCKWAVE_COUNT_ENRAGED = 8;
var GAME_TICKS_PER_FSM_STEP = 2;
var INITIAL_DELAY = 12;
var ASCENT = 2;
var DESCENT = 2;
var SLAM_DELAY2 = 2;
var TRANSITION_OFFSET2 = 5;
var GAP_MIN = 0;
var GAP_MAX = 10;
var EXPAND_RATE2 = 1;
var EXPAND_RATE_ENRAGED2 = 1.5;
var SHOCKWAVE_RADIUS2 = 20;
var SHOCKWAVE_RADIUS_ENRAGED2 = 20;
var SHOCKWAVE_DAMAGE2 = 8;
var KNOCKBACK_STRENGTH2 = 1.5;
var KNOCKBACK_STRENGTH_ENRAGED2 = 2.5;
var WALL_KNOCKBACK = 8;
var WALL_KNOCKBACK_VERTICAL = 0.4;
var HEARTBEAT_PULSE_TICKS = 5;
function buildSchedule(count) {
  const cycles = [];
  let t = INITIAL_DELAY;
  for (let i = 0; i < count; i++) {
    const ascendAt = t;
    const descendAt = ascendAt + ASCENT;
    const slamAt = descendAt + DESCENT;
    const shockwaveAt = slamAt + SLAM_DELAY2;
    cycles.push({ ascendAt, descendAt, slamAt, shockwaveAt });
    const gap = GAP_MIN + Math.floor(Math.random() * (GAP_MAX - GAP_MIN + 1));
    t = shockwaveAt + gap;
  }
  return cycles;
}
function knockPlayersToWall(entity, arenaCenter, force, maxDistance) {
  const players = entity.dimension.getPlayers({ location: arenaCenter, maxDistance });
  for (const player of players) {
    if (!player?.isValid) continue;
    applyProximityCameraShake(player, arenaCenter, 25, 0.6, 2, 1.2, "positional");
    const dx = player.location.x - arenaCenter.x;
    const dz = player.location.z - arenaCenter.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 0.1) continue;
    const nx = dx / dist;
    const nz = dz / dist;
    player.applyKnockback({ x: nx * force, z: nz * force }, WALL_KNOCKBACK_VERTICAL);
  }
}
var heartbeatShockwaveState = {
  onEnter(entity, context) {
    const enraged = entity.hasTag("heart_enraged");
    entity.setProperty(PROP_HEART_STATE, "shockwave");
    entity.setProperty(PROP_IS_CHARGING, true);
    context.memory.expandRate = enraged ? EXPAND_RATE_ENRAGED2 : EXPAND_RATE2;
    context.memory.maxRadius = enraged ? SHOCKWAVE_RADIUS_ENRAGED2 : SHOCKWAVE_RADIUS2;
    context.memory.damage = SHOCKWAVE_DAMAGE2;
    context.memory.knockback = enraged ? KNOCKBACK_STRENGTH_ENRAGED2 : KNOCKBACK_STRENGTH2;
    context.memory.enraged = enraged;
    const arenaCenter = context.memory.arenaCenter ?? entity.location;
    if (!context.memory.dungeonFloor) {
      const floorBlock = safeGetBlockBelow(entity.dimension, { x: arenaCenter.x, y: entity.location.y, z: arenaCenter.z }, {
        excludeTypes: ["minecraft:air", "minecraft:light_block"]
      });
      if (floorBlock) {
        context.memory.dungeonFloor = { x: arenaCenter.x, y: floorBlock.y + 1, z: arenaCenter.z };
      }
    }
    const floor = context.memory.dungeonFloor;
    context.memory.bounceMidpoint = floor ? { x: arenaCenter.x, y: (floor.y + arenaCenter.y) / 2, z: arenaCenter.z } : void 0;
    const cycles = buildSchedule(enraged ? SHOCKWAVE_COUNT_ENRAGED : SHOCKWAVE_COUNT);
    context.memory.cycles = cycles;
    context.memory.endAt = cycles[cycles.length - 1].shockwaveAt + SLAM_DELAY2 + TRANSITION_OFFSET2;
    entity.setProperty(PROP_HEARTBEAT, true);
    system24.runTimeout(() => {
      if (!entity.isValid) return;
      entity.setProperty(PROP_HEARTBEAT, false);
    }, HEARTBEAT_PULSE_TICKS);
    safePlaySound(entity.dimension, "mythicus_blp:core.stunned_heartbeat", entity.location, { volume: 5 });
    safePlaySound(entity.dimension, SOUND_HEART_SHOCKWAVE, entity.location, {
      volume: 4,
      pitch: enraged ? 0.5 : 0.7
    });
    safePlaySound(entity.dimension, SOUND_HEART_CHARGE, entity.location, {
      volume: 2,
      pitch: enraged ? 0.7 : 0.8
    });
    knockPlayersToWall(
      entity,
      arenaCenter,
      WALL_KNOCKBACK,
      context.memory.maxRadius + 10
    );
  },
  onUpdate(entity, context) {
    const cycles = context.memory.cycles;
    if (!cycles) return;
    const t = context.timeInState;
    for (const cycle of cycles) {
      if (t === cycle.ascendAt) {
        entity.setProperty(PROP_IS_CHARGING, true);
        if (context.memory.bounceMidpoint) new MovementHelper(entity, context.memory.bounceMidpoint, ASCENT * GAME_TICKS_PER_FSM_STEP);
      } else if (t === cycle.descendAt) {
        entity.setProperty(PROP_IS_CHARGING, false);
        if (context.memory.dungeonFloor) new MovementHelper(entity, context.memory.dungeonFloor, DESCENT * GAME_TICKS_PER_FSM_STEP);
      } else if (t === cycle.slamAt) {
        safePlaySound(entity.dimension, SOUND_HEART_SHOCKWAVE, entity.location, {
          volume: 4,
          pitch: randomPitchRange(0.95, 1.05)
        });
        if (context.memory.dungeonFloor) moveEntityTo(entity, context.memory.dungeonFloor);
        entity.setProperty(PROP_IS_ATTACKING, true);
        const slamPlayers = entity.dimension.getPlayers({
          location: entity.location,
          maxDistance: context.memory.maxRadius + 10
        });
        for (const player of slamPlayers) {
          if (!player?.isValid) continue;
          applyProximityCameraShake(player, entity.location, 20, 0.5, 1.5, 1, "positional");
        }
      } else if (t === cycle.shockwaveAt) {
        new ShockwaveAttack(
          entity,
          context.memory.expandRate,
          context.memory.maxRadius,
          context.memory.damage,
          context.memory.knockback,
          context.memory.enraged
        );
      }
    }
  },
  onExit(entity) {
    safePlaySound(entity.dimension, "mythicus_blp:core.slide_move", entity.location, { volume: 4, pitch: randomPitchRange(0.95, 1.05) });
  },
  transitions: [
    {
      to: "Rest",
      condition: (_, context) => context.timeInState > (context.memory.endAt ?? 120)
    }
  ]
};

// data/modules/bosses/bloop_core/states/idle.ts
import { EntityHealthComponent as EntityHealthComponent3 } from "@minecraft/server";
var idleState = {
  onEnter(entity, context) {
    entity.setProperty(PROP_HEART_STATE, "idle");
    const enraged = entity.hasTag("heart_enraged");
    context.memory.idleDuration = enraged ? 10 : 20;
    const livingLouse = safeGetEntities(entity.dimension, {
      type: ENTITY_BLOOP_LOUSE,
      location: entity.location,
      maxDistance: 50
    });
    const hasLivingLouse = livingLouse.length > 0;
    if (enraged && BloopStats.killCount >= 0 && !context.memory.hasHealed) {
      context.memory.nextAttack = "Heal";
    } else {
      if (!Array.isArray(context.memory.attackPattern) || context.memory.attackPattern.length === 0) {
        context.memory.attackPattern = ["shockwaveGroup", "tripleShootProjectile", "heartbeatShockwave"];
      }
      const pattern = context.memory.attackPattern;
      if (BloopStats.killCount >= 0 && !pattern.includes("radialShoot")) {
        pattern.push("radialShoot");
      }
      const step = pattern.shift();
      pattern.push(step);
      if (step === "shockwaveGroup") {
        context.memory.nextAttack = hasLivingLouse ? "Shockwaves" : Math.random() < 0.5 ? "Shockwaves" : "DoubleShockwave";
      } else if (step === "radialShoot") {
        context.memory.nextAttack = "RadialShootProjectile";
      } else if (step === "heartbeatShockwave") {
        context.memory.nextAttack = "HeartbeatShockwave";
      } else {
        context.memory.nextAttack = "TripleShootProjectile";
      }
    }
    const arenaCenter = context.memory.arenaCenter;
    if (arenaCenter) new MovementHelper(entity, arenaCenter, 7);
  },
  transitions: [
    {
      to: "Intro",
      condition: (entity, context) => {
        if (context.timeInState <= context.memory.idleDuration) return false;
        const nearby = entity.dimension.getPlayers({
          maxDistance: 25,
          location: entity.location
        });
        const hasAlivePlayer = nearby.some((player) => {
          if (!player.isValid) return false;
          return (player.getComponent(EntityHealthComponent3.componentId)?.currentValue ?? 0) > 0;
        });
        return !hasAlivePlayer;
      }
    },
    {
      to: "Shockwaves",
      condition: (_, context) => context.timeInState > context.memory.idleDuration && context.memory.nextAttack === "Shockwaves"
    },
    {
      to: "DoubleShockwave",
      condition: (_, context) => context.timeInState > context.memory.idleDuration && context.memory.nextAttack === "DoubleShockwave"
    },
    {
      to: "HeartbeatShockwave",
      condition: (_, context) => context.timeInState > context.memory.idleDuration && context.memory.nextAttack === "HeartbeatShockwave"
    },
    {
      to: "TripleShootProjectile",
      condition: (_, context) => context.timeInState > context.memory.idleDuration && context.memory.nextAttack === "TripleShootProjectile"
    },
    {
      to: "RadialShootProjectile",
      condition: (_, context) => context.timeInState > context.memory.idleDuration && context.memory.nextAttack === "RadialShootProjectile"
    },
    {
      to: "Heal",
      condition: (_, context) => context.timeInState > context.memory.idleDuration && context.memory.nextAttack === "Heal"
    }
  ]
};

// data/modules/bosses/bloop_core/states/intro.ts
import { EntityHealthComponent as EntityHealthComponent4, world as world36 } from "@minecraft/server";
var ACTIVATION_RADIUS = 18;
var introState = {
  onEnter(entity, context) {
    entity.setProperty(PROP_HEART_STATE, "intro");
    const killCount = Math.min(BloopStats.killCount, 12);
    entity.triggerEvent(`mythicus_blp:set_boss_name_${killCount}`);
    const health = entity.getComponent(EntityHealthComponent4.componentId);
    if (health) health.setCurrentValue(health.defaultValue);
    entity.removeTag("heart_enraged");
    context.memory.enraged = false;
    context.memory.hasHealed = false;
    const raw = world36.getDynamicProperty(PROP_BLOOP_CORE_LOCATION);
    if (typeof raw === "string") {
      const loc = JSON.parse(raw);
      safeTeleport(entity, loc);
    }
  },
  onUpdate(entity) {
    const raw = world36.getDynamicProperty(PROP_BLOOP_CORE_LOCATION);
    if (typeof raw !== "string") return;
    const loc = JSON.parse(raw);
    safeTeleport(entity, loc);
  },
  onExit(entity, context) {
    const raw = world36.getDynamicProperty(PROP_BLOOP_CORE_LOCATION);
    if (typeof raw === "string") {
      const loc = JSON.parse(raw);
      safeTeleport(entity, loc);
    }
    const spawnLoc = entity.location;
    const dim = entity.dimension;
    const floorBlock = safeGetBlockBelow(dim, spawnLoc, { excludeTypes: ["minecraft:air", "minecraft:light_block"] });
    const floorY = floorBlock ? floorBlock.y : spawnLoc.y - 20;
    const midY = floorY + 10;
    const arenaCenter = computeArenaCenter(dim, { x: spawnLoc.x, y: midY, z: spawnLoc.z });
    const homeY = floorBlock ? floorBlock.y + 6 : midY;
    context.memory.arenaCenter = { x: arenaCenter.x, y: homeY, z: arenaCenter.z };
    const killCount = Math.min(BloopStats.killCount, 12);
    entity.triggerEvent(`mythicus_blp:set_boss_name_${killCount}`);
    if (floorBlock) {
      context.memory.dungeonFloor = { x: arenaCenter.x, y: floorBlock.y + 1, z: arenaCenter.z };
    }
  },
  transitions: [
    {
      to: "Idle",
      condition: (entity) => {
        const nearby = entity.dimension.getPlayers({
          maxDistance: ACTIVATION_RADIUS,
          location: entity.location
        });
        return nearby.some((player) => {
          if (!player.isValid) return false;
          const health = player.getComponent(EntityHealthComponent4.componentId);
          return health !== void 0 && health.currentValue > 0;
        });
      }
    }
  ]
};

// data/modules/bosses/bloop_core/states/rest.ts
var LOUSE_COUNT_NORMAL = 3;
var LOUSE_COUNT_ENRAGED = 6;
var LOUSE_SPAWN_RADIUS = 9;
var restState = {
  onEnter(entity, context) {
    entity.setProperty(PROP_HEART_STATE, "rest");
    const enraged = entity.hasTag("heart_enraged");
    context.memory.restDuration = enraged ? 35 : 60;
    safePlaySound(entity.dimension, "mythicus_blp:core.enter_stun", { x: entity.location.x, y: entity.location.y + 5, z: entity.location.z }, {
      volume: 6,
      pitch: randomPitchRange(0.8, 1.05)
    });
  },
  onExit(entity, context) {
    entity.dimension.runCommand(`stopsound @a mythicus_blp:core.stunned_heartbeat`);
    safePlaySound(entity.dimension, "mythicus_blp:core.slide_move", entity.location, { volume: 4, pitch: randomPitchRange(0.95, 1.05) });
    safePlaySound(entity.dimension, "mythicus_blp:core.exit_stun", { x: entity.location.x, y: entity.location.y + 7, z: entity.location.z }, {
      volume: 6,
      pitch: randomPitchRange(0.8, 1.05)
    });
    const floor = context.memory.dungeonFloor;
    if (!floor) return;
    const enraged = entity.hasTag("heart_enraged");
    const cap = enraged ? LOUSE_COUNT_ENRAGED : LOUSE_COUNT_NORMAL;
    const tracked = (context.memory.spawnedLouse ?? []).filter((l) => l.isValid);
    const toSpawn = Math.max(0, cap - tracked.length);
    for (let i = 0; i < toSpawn; i++) {
      const angle = i / cap * Math.PI * 2;
      const spawnPos = {
        x: floor.x + Math.cos(angle) * LOUSE_SPAWN_RADIUS,
        y: floor.y + 22,
        z: floor.z + Math.sin(angle) * LOUSE_SPAWN_RADIUS
      };
      const louse = safeSpawnEntity(entity.dimension, ENTITY_BLOOP_LOUSE, spawnPos);
      if (louse) tracked.push(louse);
    }
    context.memory.spawnedLouse = tracked;
  },
  transitions: [
    {
      to: "Idle",
      condition: (_, ctx) => ctx.timeInState > ctx.memory.restDuration
    }
  ]
};

// data/modules/bosses/bloop_core/states/shockwave.ts
var CHARGE_TIME2 = 30;
var SLAM_DELAY3 = 2;
var TRANSITION_OFFSET3 = 5;
var EXPAND_RATE3 = 1;
var EXPAND_RATE_ENRAGED3 = 1.5;
var SHOCKWAVE_RADIUS3 = 20;
var SHOCKWAVE_RADIUS_ENRAGED3 = 20;
var SHOCKWAVE_DAMAGE3 = 8;
var KNOCKBACK_STRENGTH3 = 1.5;
var KNOCKBACK_STRENGTH_ENRAGED3 = 2.5;
var shockwavesState = {
  onEnter(entity, context) {
    const enraged = entity.hasTag("heart_enraged");
    entity.setProperty(PROP_HEART_STATE, "shockwave");
    entity.setProperty(PROP_IS_CHARGING, true);
    context.memory.expandRate = enraged ? EXPAND_RATE_ENRAGED3 : EXPAND_RATE3;
    context.memory.maxRadius = enraged ? SHOCKWAVE_RADIUS_ENRAGED3 : SHOCKWAVE_RADIUS3;
    context.memory.damage = SHOCKWAVE_DAMAGE3;
    context.memory.knockback = enraged ? KNOCKBACK_STRENGTH_ENRAGED3 : KNOCKBACK_STRENGTH3;
    context.memory.enraged = enraged;
    if (!context.memory.dungeonFloor) {
      const arenaCenter = context.memory.arenaCenter ?? entity.location;
      const floorBlock = safeGetBlockBelow(entity.dimension, { x: arenaCenter.x, y: entity.location.y, z: arenaCenter.z }, {
        excludeTypes: ["minecraft:air", "minecraft:light_block"]
      });
      if (floorBlock) {
        context.memory.dungeonFloor = { x: arenaCenter.x, y: floorBlock.y + 1, z: arenaCenter.z };
      }
    }
    context.memory.endAt = CHARGE_TIME2 + SLAM_DELAY3 + TRANSITION_OFFSET3;
    safePlaySound(entity.dimension, SOUND_HEART_CHARGE, entity.location, {
      volume: 2,
      pitch: enraged ? 0.7 : 0.8
    });
  },
  Timeline: [
    {
      time: CHARGE_TIME2,
      action(entity, context) {
        entity.setProperty(PROP_IS_CHARGING, false);
        safePlaySound(entity.dimension, SOUND_HEART_SHOCKWAVE, entity.location, {
          volume: 4,
          pitch: randomPitchRange(0.95, 1.05)
        });
        if (context.memory.dungeonFloor) {
          moveEntityTo(entity, context.memory.dungeonFloor);
        }
        entity.setProperty(PROP_IS_ATTACKING, true);
        const slamPlayers = entity.dimension.getPlayers({
          location: entity.location,
          maxDistance: context.memory.maxRadius + 10
        });
        for (const player of slamPlayers) {
          if (!player?.isValid) continue;
          applyProximityCameraShake(player, entity.location, 20, 0.5, 1.5, 1, "positional");
        }
      }
    },
    {
      time: CHARGE_TIME2 + 2,
      action(entity, context) {
        if (context.memory.dungeonFloor) new MovementHelper(entity, context.memory.dungeonFloor, 3);
      }
    },
    {
      time: CHARGE_TIME2 + SLAM_DELAY3,
      action(entity, context) {
        new ShockwaveAttack(
          entity,
          context.memory.expandRate,
          context.memory.maxRadius,
          context.memory.damage,
          context.memory.knockback,
          context.memory.enraged
        );
      }
    }
  ],
  onExit(entity) {
    safePlaySound(entity.dimension, "mythicus_blp:core.slide_move", entity.location, { volume: 4, pitch: randomPitchRange(0.95, 1.05) });
  },
  transitions: [
    {
      to: "Idle",
      condition: (_, context) => context.timeInState > (context.memory.endAt ?? 50)
    }
  ]
};

// data/modules/bosses/bloop_core/projectile_attack.ts
import { system as system25, world as world37 } from "@minecraft/server";

// data/lib/projectile.ts
import {
  EntityComponentTypes as EntityComponentTypes3,
  EquipmentSlot as EquipmentSlot2,
  GameMode as GameMode4,
  ItemDurabilityComponent,
  ItemStack as ItemStack3
} from "@minecraft/server";
function normalizeVector(vector) {
  const length = Math.hypot(vector.x, vector.y, vector.z);
  if (length === 0) {
    return { x: 0, y: 0, z: 0 };
  }
  return {
    x: vector.x / length,
    y: vector.y / length,
    z: vector.z / length
  };
}
function giveItemToPlayer(player, itemTypeId, amount = 1) {
  const inventory = player.getComponent(EntityComponentTypes3.Inventory);
  const container = inventory?.container;
  if (!container) return false;
  const remainder = container.addItem(new ItemStack3(itemTypeId, amount));
  return remainder === void 0;
}
function isWithinPickupRange(player, entity, range) {
  const feetLocation = player.location;
  const bodyMidPoint = {
    x: feetLocation.x,
    y: (feetLocation.y + player.getHeadLocation().y) / 2,
    z: feetLocation.z
  };
  return Vector3Utils.distance(bodyMidPoint, entity.location) <= range;
}
function isCreative(player) {
  return player.getGameMode() === GameMode4.Creative;
}
function consumeItem(player, itemTypeId) {
  if (isCreative(player)) return true;
  const equippable = player.getComponent(EntityComponentTypes3.Equippable);
  const offhand = equippable?.getEquipment(EquipmentSlot2.Offhand);
  if (equippable && offhand?.typeId === itemTypeId) {
    if (offhand.amount <= 1) {
      equippable.setEquipment(EquipmentSlot2.Offhand, void 0);
    } else {
      offhand.amount -= 1;
      equippable.setEquipment(EquipmentSlot2.Offhand, offhand);
    }
    return true;
  }
  const inventory = player.getComponent(EntityComponentTypes3.Inventory);
  const container = inventory?.container;
  if (!container) return false;
  for (let slot = 0; slot < container.size; slot++) {
    const stack = container.getItem(slot);
    if (!stack || stack.typeId !== itemTypeId) continue;
    if (stack.amount <= 1) {
      container.setItem(slot, void 0);
    } else {
      stack.amount -= 1;
      container.setItem(slot, stack);
    }
    return true;
  }
  return false;
}
function damageMainhand(player, amount) {
  if (isCreative(player)) return;
  const equippable = player.getComponent(EntityComponentTypes3.Equippable);
  if (!equippable) return;
  const mainhand = equippable.getEquipment(EquipmentSlot2.Mainhand);
  if (!mainhand) return;
  const durability = mainhand.getComponent(ItemDurabilityComponent.componentId);
  if (!durability) return;
  const newDamage = durability.damage + amount;
  if (newDamage >= durability.maxDurability) {
    equippable.setEquipment(EquipmentSlot2.Mainhand, void 0);
    player.playSound("random.break");
    return;
  }
  durability.damage = newDamage;
  equippable.setEquipment(EquipmentSlot2.Mainhand, mainhand);
}
function shootProjectile(shooter, projectileTypeId, options) {
  if (!shooter.isValid) return void 0;
  const {
    power,
    direction = shooter.getViewDirection(),
    location = Vector3Utils.add(shooter.getHeadLocation(), shooter.getViewDirection())
  } = options;
  const dimension = shooter.dimension;
  const projectile = safeSpawnEntity(dimension, projectileTypeId, location);
  if (!projectile?.isValid) return void 0;
  const projectileComponent = projectile.getComponent(EntityComponentTypes3.Projectile);
  if (!projectileComponent) {
    projectile.remove();
    return void 0;
  }
  projectileComponent.owner = shooter;
  projectileComponent.shoot(Vector3Utils.scale(direction, power));
  return projectile;
}

// data/modules/bosses/bloop_core/projectile_attack.ts
var MIN_PROJECTILE_SPEED = 0.2;
var MAX_PROJECTILE_SPEED = 1.7;
var CLOSE_DISTANCE = 3;
var FAR_DISTANCE = 18;
function computeProjectileSpeed(distanceToTarget) {
  const t = clampNumber((distanceToTarget - CLOSE_DISTANCE) / (FAR_DISTANCE - CLOSE_DISTANCE), 0, 1);
  return MIN_PROJECTILE_SPEED + (MAX_PROJECTILE_SPEED - MIN_PROJECTILE_SPEED) * t;
}
var ProjectileAttack = class {
  constructor(sourceEntity, dirX, dirZ, speed = MIN_PROJECTILE_SPEED) {
    if (!sourceEntity.isValid) return;
    const FORWARD_OFFSET = 3;
    const spawnLocation = Vector3Utils.add(
      { x: dirX * FORWARD_OFFSET, y: 2, z: dirZ * FORWARD_OFFSET },
      sourceEntity.location
    );
    const direction = { x: dirX, y: 0, z: dirZ };
    const velocity = { x: dirX * speed, y: 0, z: dirZ * speed };
    system25.run(() => {
      if (!sourceEntity.isValid) return;
      const projectile = shootProjectile(sourceEntity, ENTITY_BLOOP_PROJECTILE, {
        direction,
        location: spawnLocation,
        power: speed
      });
      if (!projectile) return;
      projectile.clearVelocity();
      projectile.applyImpulse(velocity);
    });
  }
};
function spawnGoop(dimension, location) {
  const goop = safeSpawnEntity(dimension, ENTITY_BLOOP_GOOP, location);
  if (!goop) return;
  safeTeleport(goop, {
    x: Math.floor(goop.location.x) + 0.5,
    y: goop.location.y,
    z: Math.floor(goop.location.z) + 0.5
  });
}
world37.afterEvents.projectileHitEntity.subscribe((e) => {
  const { projectile } = e;
  if (!projectile.isValid) return;
  if (projectile.typeId !== ENTITY_BLOOP_PROJECTILE) return;
  const { dimension, location } = projectile;
  const hitEntity = e.getEntityHit()?.entity;
  if (hitEntity?.isValid) {
    hitEntity.addEffect("slowness", 30, { amplifier: 2, showParticles: false });
  }
  spawnGoop(dimension, location);
  projectile.remove();
});
world37.afterEvents.projectileHitBlock.subscribe((e) => {
  const { projectile } = e;
  if (!projectile.isValid) return;
  if (projectile.typeId !== ENTITY_BLOOP_PROJECTILE) return;
  const { dimension, location } = projectile;
  spawnGoop(dimension, location);
  projectile.remove();
});

// data/modules/bosses/bloop_core/states/shoot_projectile.ts
var CHARGE_TIME3 = 20;
var TRANSITION_OFFSET4 = 10;
var shootProjectileState = {
  onEnter(entity, context) {
    const enraged = entity.hasTag("heart_enraged");
    entity.setProperty(PROP_HEART_STATE, "shoot_projectile");
    entity.setProperty(PROP_IS_CHARGING, true);
    entity.setProperty(PROP_IS_ATTACKING, false);
    context.memory.tracking = true;
    context.memory.enraged = enraged;
    context.memory.endAt = CHARGE_TIME3 + TRANSITION_OFFSET4;
    const arenaCenter = context.memory.arenaCenter ?? entity.location;
    const floor = safeGetBlockBelow(entity.dimension, { x: arenaCenter.x, y: entity.location.y, z: arenaCenter.z }, { excludeTypes: ["minecraft:air", "minecraft:light_block"] });
    if (floor) moveEntityTo(entity, { x: arenaCenter.x, y: floor.y + 1, z: arenaCenter.z });
    safePlaySound(entity.dimension, SOUND_HEART_CHARGE, entity.location, {
      volume: 4,
      pitch: randomPitchRange(0.95, 1.05)
    });
  },
  onUpdate(entity, context) {
    if (!context.memory.tracking) return;
    const players = entity.dimension.getPlayers({
      location: entity.location,
      maxDistance: 100
    });
    if (players.length === 0) return;
    let target = players[0];
    let nearestSq = Infinity;
    for (const player of players) {
      const dx2 = player.location.x - entity.location.x;
      const dy2 = player.location.y - entity.location.y;
      const dz2 = player.location.z - entity.location.z;
      const distSq2 = dx2 * dx2 + dy2 * dy2 + dz2 * dz2;
      if (distSq2 < nearestSq) {
        nearestSq = distSq2;
        target = player;
      }
    }
    context.memory.nearestDistSq = nearestSq;
    const eLoc = entity.location;
    const pLoc = target.location;
    const dx = pLoc.x - eLoc.x;
    const dy = pLoc.y - eLoc.y;
    const dz = pLoc.z - eLoc.z;
    const horizDist = Math.sqrt(dx * dx + dz * dz);
    const yaw = Math.atan2(-dx, dz) * (180 / Math.PI);
    const pitch = Math.atan2(-dy, horizDist) * (180 / Math.PI);
    safeTeleport(entity, entity.location, { rotation: { x: pitch, y: yaw } });
  },
  Timeline: [
    {
      time: CHARGE_TIME3,
      action(entity, context) {
        context.memory.tracking = false;
        entity.setProperty(PROP_IS_CHARGING, false);
        entity.setProperty(PROP_IS_ATTACKING, true);
        const rotation = entity.getRotation();
        const yawRad = rotation.y * Math.PI / 180;
        context.memory.dirX = -Math.sin(yawRad);
        context.memory.dirZ = Math.cos(yawRad);
        const nearestDistSq = context.memory.nearestDistSq ?? Infinity;
        context.memory.projectileSpeed = computeProjectileSpeed(Math.sqrt(nearestDistSq));
      }
    },
    {
      time: CHARGE_TIME3 + 3,
      action(entity, context) {
        safePlaySound(entity.dimension, "mythicus_blp:core.shoot", entity.location, { volume: 2, pitch: randomPitchRange(0.95, 1.05) });
        new ProjectileAttack(entity, context.memory.dirX, context.memory.dirZ, context.memory.projectileSpeed);
      }
    }
  ],
  onExit(entity) {
    entity.setProperty(PROP_IS_ATTACKING, false);
    safePlaySound(entity.dimension, "mythicus_blp:core.slide_move", entity.location, { volume: 4, pitch: randomPitchRange(0.95, 1.05) });
  },
  transitions: [
    {
      to: "Idle",
      condition: (_, context) => context.timeInState > (context.memory.endAt ?? 35)
    }
  ]
};

// data/modules/bosses/bloop_core/states/triple_shoot_projectile.ts
var CHARGE_TIME4 = 10;
var TRANSITION_OFFSET5 = CHARGE_TIME4 * 3 + 5;
var tripleShootProjectileState = {
  onEnter(entity, context) {
    const enraged = entity.hasTag("heart_enraged");
    entity.setProperty(PROP_HEART_STATE, "shoot_projectile");
    entity.setProperty(PROP_IS_CHARGING, true);
    entity.setProperty(PROP_IS_ATTACKING, false);
    context.memory.tracking = true;
    context.memory.enraged = enraged;
    context.memory.endAt = CHARGE_TIME4 + TRANSITION_OFFSET5;
    const arenaCenter = context.memory.arenaCenter ?? entity.location;
    const floor = safeGetBlockBelow(entity.dimension, { x: arenaCenter.x, y: entity.location.y, z: arenaCenter.z }, { excludeTypes: ["minecraft:air", "minecraft:light_block"] });
    if (floor) moveEntityTo(entity, { x: arenaCenter.x, y: floor.location.y + 1, z: arenaCenter.z });
    safePlaySound(entity.dimension, SOUND_HEART_CHARGE, entity.location, {
      volume: 4,
      pitch: randomPitchRange(0.95, 1.05)
    });
  },
  onUpdate(entity, context) {
    if (!context.memory.tracking) return;
    const players = entity.dimension.getPlayers({
      location: entity.location,
      maxDistance: 100
    });
    if (players.length === 0) return;
    let target = players[0];
    let nearestSq = Infinity;
    for (const player of players) {
      const dx2 = player.location.x - entity.location.x;
      const dy = player.location.y - entity.location.y;
      const dz2 = player.location.z - entity.location.z;
      const distSq2 = dx2 * dx2 + dy * dy + dz2 * dz2;
      if (distSq2 < nearestSq) {
        nearestSq = distSq2;
        target = player;
      }
    }
    context.memory.nearestDistSq = nearestSq;
    const eLoc = entity.location;
    const pLoc = target.location;
    const dx = pLoc.x - eLoc.x;
    const dz = pLoc.z - eLoc.z;
    const yaw = Math.atan2(dx, dz) * (180 / Math.PI);
    context.memory.yaw = yaw;
    entity.setProperty(PROP_YAW, yaw);
  },
  Timeline: [
    {
      time: CHARGE_TIME4,
      action(entity, context) {
        context.memory.tracking = false;
        entity.setProperty(PROP_IS_CHARGING, false);
        entity.setProperty(PROP_IS_ATTACKING, true);
        const yawDeg = context.memory.yaw ?? 0;
        const yawRad = yawDeg * Math.PI / 180;
        context.memory.dirX = Math.sin(yawRad);
        context.memory.dirZ = Math.cos(yawRad);
        const nearestDistSq = context.memory.nearestDistSq ?? Infinity;
        context.memory.projectileSpeed = computeProjectileSpeed(Math.sqrt(nearestDistSq));
      }
    },
    {
      time: CHARGE_TIME4 + 3,
      action(entity, context) {
        safePlaySound(entity.dimension, "mythicus_blp:core.shoot", entity.location, { volume: 2, pitch: randomPitchRange(0.95, 1.05) });
        new ProjectileAttack(entity, context.memory.dirX, context.memory.dirZ, context.memory.projectileSpeed);
      }
    },
    {
      time: CHARGE_TIME4 + 4,
      action(entity, context) {
        context.memory.tracking = true;
        entity.setProperty(PROP_IS_CHARGING, true);
        entity.setProperty(PROP_IS_ATTACKING, false);
      }
    },
    {
      time: CHARGE_TIME4 * 2,
      action(entity, context) {
        context.memory.tracking = false;
        entity.setProperty(PROP_IS_CHARGING, false);
        entity.setProperty(PROP_IS_ATTACKING, true);
        const yawDeg = context.memory.yaw ?? 0;
        const yawRad = yawDeg * Math.PI / 180;
        context.memory.dirX = Math.sin(yawRad);
        context.memory.dirZ = Math.cos(yawRad);
        const nearestDistSq = context.memory.nearestDistSq ?? Infinity;
        context.memory.projectileSpeed = computeProjectileSpeed(Math.sqrt(nearestDistSq));
      }
    },
    {
      time: CHARGE_TIME4 * 2 + 3,
      action(entity, context) {
        safePlaySound(entity.dimension, "mythicus_blp:core.shoot", entity.location, { volume: 2, pitch: randomPitchRange(0.95, 1.05) });
        new ProjectileAttack(entity, context.memory.dirX, context.memory.dirZ, context.memory.projectileSpeed);
      }
    },
    {
      time: CHARGE_TIME4 * 2 + 4,
      action(entity, context) {
        context.memory.tracking = true;
        entity.setProperty(PROP_IS_CHARGING, true);
        entity.setProperty(PROP_IS_ATTACKING, false);
      }
    },
    {
      time: CHARGE_TIME4 * 3,
      action(entity, context) {
        context.memory.tracking = false;
        entity.setProperty(PROP_IS_CHARGING, false);
        entity.setProperty(PROP_IS_ATTACKING, true);
        const yawDeg = context.memory.yaw ?? 0;
        const yawRad = yawDeg * Math.PI / 180;
        context.memory.dirX = Math.sin(yawRad);
        context.memory.dirZ = Math.cos(yawRad);
        const nearestDistSq = context.memory.nearestDistSq ?? Infinity;
        context.memory.projectileSpeed = computeProjectileSpeed(Math.sqrt(nearestDistSq));
      }
    },
    {
      time: CHARGE_TIME4 * 3 + 3,
      action(entity, context) {
        safePlaySound(entity.dimension, "mythicus_blp:core.shoot", entity.location, { volume: 2, pitch: randomPitchRange(0.95, 1.05) });
        new ProjectileAttack(entity, context.memory.dirX, context.memory.dirZ, context.memory.projectileSpeed);
      }
    },
    {
      time: CHARGE_TIME4 * 3 + 4,
      action(entity, context) {
        context.memory.tracking = false;
        entity.setProperty(PROP_IS_CHARGING, false);
        entity.setProperty(PROP_IS_ATTACKING, false);
      }
    }
  ],
  onExit(entity) {
    entity.setProperty(PROP_IS_ATTACKING, false);
    safePlaySound(entity.dimension, "mythicus_blp:core.slide_move", entity.location, { volume: 4, pitch: randomPitchRange(0.95, 1.05) });
  },
  transitions: [
    {
      to: "Idle",
      condition: (_, context) => context.timeInState > (context.memory.endAt ?? 35)
    }
  ]
};

// data/modules/bosses/bloop_core/states/radial_shoot_projectile.ts
var CHARGE_TIME5 = 10;
var TRANSITION_OFFSET6 = 10;
var SHOT_INTERVAL = 4;
var ROTATION_STEP_NORMAL = 45;
var ROTATION_STEP_ENRAGED = 30;
function fireShot(entity, context, isFinal) {
  safePlaySound(entity.dimension, "mythicus_blp:core.shoot", entity.location, { volume: 2, pitch: randomPitchRange(0.95, 1.05) });
  const angleDeg = context.memory.currentAngle;
  const angleRad = angleDeg * Math.PI / 180;
  let yaw = angleDeg % 360;
  if (yaw > 180) yaw -= 360;
  else if (yaw < -180) yaw += 360;
  entity.setProperty(PROP_YAW, yaw);
  new ProjectileAttack(entity, Math.sin(angleRad), Math.cos(angleRad), context.memory.projectileSpeed);
  if (!isFinal) context.memory.currentAngle = angleDeg + context.memory.rotationStep;
}
var radialShootProjectileState = {
  onEnter(entity, context) {
    const enraged = entity.hasTag("heart_enraged");
    entity.setProperty(PROP_HEART_STATE, "shoot_projectile");
    entity.setProperty(PROP_IS_CHARGING, true);
    entity.setProperty(PROP_IS_ATTACKING, false);
    context.memory.enraged = enraged;
    context.memory.tracking = true;
    context.memory.endAt = CHARGE_TIME5 + 3 + SHOT_INTERVAL * 11 + TRANSITION_OFFSET6;
    const arenaCenter = context.memory.arenaCenter ?? entity.location;
    const floor = safeGetBlockBelow(entity.dimension, { x: arenaCenter.x, y: entity.location.y, z: arenaCenter.z }, { excludeTypes: ["minecraft:air", "minecraft:light_block"] });
    if (floor) moveEntityTo(entity, { x: arenaCenter.x, y: floor.location.y + 1, z: arenaCenter.z });
    safePlaySound(entity.dimension, SOUND_HEART_CHARGE, entity.location, {
      volume: 4,
      pitch: randomPitchRange(0.95, 1.05)
    });
  },
  onUpdate(entity, context) {
    if (!context.memory.tracking) return;
    const players = entity.dimension.getPlayers({
      location: entity.location,
      maxDistance: 100
    });
    if (players.length === 0) return;
    let target = players[0];
    let nearestSq = Infinity;
    for (const player of players) {
      const dx2 = player.location.x - entity.location.x;
      const dy = player.location.y - entity.location.y;
      const dz2 = player.location.z - entity.location.z;
      const distSq2 = dx2 * dx2 + dy * dy + dz2 * dz2;
      if (distSq2 < nearestSq) {
        nearestSq = distSq2;
        target = player;
      }
    }
    const dx = target.location.x - entity.location.x;
    const dz = target.location.z - entity.location.z;
    const yaw = Math.atan2(dx, dz) * (180 / Math.PI);
    context.memory.startYaw = yaw;
  },
  Timeline: [
    {
      time: CHARGE_TIME5,
      action(entity, context) {
        context.memory.tracking = false;
        entity.setProperty(PROP_IS_CHARGING, false);
        entity.setProperty(PROP_IS_ATTACKING, true);
        context.memory.currentAngle = context.memory.startYaw ?? 0;
        context.memory.rotationStep = context.memory.enraged ? ROTATION_STEP_ENRAGED : ROTATION_STEP_NORMAL;
        context.memory.projectileSpeed = 1;
      }
    },
    { time: CHARGE_TIME5 + 3, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 1, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 2, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 3, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 4, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 5, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 6, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 7, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 8, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 9, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 10, action: (e, c) => fireShot(e, c, false) },
    { time: CHARGE_TIME5 + 3 + SHOT_INTERVAL * 11, action: (e, c) => fireShot(e, c, true) }
  ],
  onExit(entity) {
    entity.setProperty(PROP_IS_ATTACKING, false);
    safePlaySound(entity.dimension, "mythicus_blp:core.slide_move", entity.location, { volume: 4, pitch: randomPitchRange(0.95, 1.05) });
  },
  transitions: [
    {
      to: "Idle",
      condition: (_, context) => context.timeInState > (context.memory.endAt ?? 67)
    }
  ]
};

// data/modules/bosses/bloop_core/states/heal.ts
import { TicksPerSecond as TicksPerSecond2 } from "@minecraft/server";
var healState = {
  onEnter(entity, context) {
    entity.setProperty(PROP_HEART_STATE, "heal");
    const arenaCenter = context.memory.arenaCenter;
    if (arenaCenter) new MovementHelper(entity, arenaCenter, 7);
  },
  Timeline: [
    {
      time: 20,
      action(entity, context) {
        entity.addEffect(MinecraftEffectTypes.Regeneration, TicksPerSecond2 * 5, { amplifier: 5 });
        safeSpawnParticle(entity.dimension, "mythicus_blp:core_heal", entity.location);
        context.memory.hasHealed = true;
      }
    }
  ],
  onExit(entity) {
    safePlaySound(entity.dimension, "mythicus_blp:core.slide_move", entity.location, {
      volume: 4,
      pitch: randomPitchRange(0.95, 1.05)
    });
  },
  transitions: [
    {
      to: "Idle",
      condition: (_, context) => context.timeInState > 80
    }
  ]
};

// data/modules/bosses/bloop_core/bloop_core.ts
var BLOOP_CORE_TYPE_ID = ENTITY_BLOOP_CORE;
function createBloopCoreStateMachine() {
  const fsm = new FiniteStateMachine();
  fsm.registerState("Intro", introState);
  fsm.registerState("Idle", idleState);
  fsm.registerState("Rest", restState);
  fsm.registerState("Shockwaves", shockwavesState);
  fsm.registerState("DoubleShockwave", doubleShockwaveState);
  fsm.registerState("HeartbeatShockwave", heartbeatShockwaveState);
  fsm.registerState("ShootProjectile", shootProjectileState);
  fsm.registerState("TripleShootProjectile", tripleShootProjectileState);
  fsm.registerState("RadialShootProjectile", radialShootProjectileState);
  fsm.registerState("Heal", healState);
  fsm.registerState("Death", deathState);
  return fsm;
}
function initBloopCore(entity, fsm) {
  const context = { timeInState: 0, memory: {} };
  entity.setDynamicProperty("fsm_state", "Intro");
  const state = fsm.getState("Intro");
  if (state?.onEnter) state.onEnter(entity, context);
  setContext(entity, context);
}

// data/modules/bosses/bloop_core_runtime.ts
import { system as system26, world as world38 } from "@minecraft/server";

// data/modules/bosses/bloop_core/global_state.ts
import { EntityHealthComponent as EntityHealthComponent5 } from "@minecraft/server";
var bloopCoreGlobalState = {
  onUpdate(entity, context, fsm) {
    const health = entity.getComponent(EntityHealthComponent5.componentId);
    if (!health) return;
    const current = entity.getDynamicProperty("fsm_state");
    if (health.currentValue <= 1) {
      health.setCurrentValue(2);
      if (current !== "Death") {
        fsm.transition(entity, current, "Death");
      }
      return;
    }
    if (!context.memory.enraged && health.currentValue / health.defaultValue <= 0.5) {
      context.memory.enraged = true;
      entity.addTag("heart_enraged");
      entity.setProperty(PROP_IS_ENRAGED, true);
    }
  }
};

// data/modules/bosses/bloop_core_runtime.ts
var bloopCoreFSM = createBloopCoreStateMachine();
bloopCoreFSM.setGlobalState(bloopCoreGlobalState);
world38.afterEvents.entitySpawn.subscribe((e) => {
  if (!e.entity.isValid) return;
  if (e.entity.typeId !== BLOOP_CORE_TYPE_ID) return;
  initBloopCore(e.entity, bloopCoreFSM);
  const { x, y, z } = e.entity.location;
  world38.setDynamicProperty(PROP_BLOOP_CORE_LOCATION, JSON.stringify({ x, y, z }));
});
world38.afterEvents.dataDrivenEntityTrigger.subscribe((e) => {
  if (!e.entity.isValid) return;
  if (e.eventId !== "mythicus_blp:fatal_boss_damage") return;
  const currentState = e.entity.getDynamicProperty("fsm_state");
  if (currentState === "Death") return;
  bloopCoreFSM.transition(e.entity, currentState, "Death");
});
world38.afterEvents.entityLoad.subscribe((e) => {
  if (!e.entity.isValid) return;
  if (e.entity.typeId !== BLOOP_CORE_TYPE_ID) return;
  const state = e.entity.getDynamicProperty("fsm_state");
  const lootDropped = e.entity.getDynamicProperty("bloop_loot_dropped");
  if (state === "Death" && lootDropped) {
    e.entity.remove();
    return;
  }
  if (!state) {
    initBloopCore(e.entity, bloopCoreFSM);
    const { x, y, z } = e.entity.location;
    world38.setDynamicProperty(PROP_BLOOP_CORE_LOCATION, JSON.stringify({ x, y, z }));
  }
});
world38.afterEvents.entityHurt.subscribe((e) => {
  if (!e.hurtEntity.isValid) return;
  if (e.damageSource.damagingEntity?.typeId !== ENTITY_BLOOP_GOOP) return;
  e.hurtEntity.addEffect("slowness", 30, { amplifier: 2, showParticles: false });
});
system26.runInterval(() => {
  const dim = world38.getDimension(DIMENSION_BLOOP_CORE);
  for (const entity of dim.getEntities({ type: BLOOP_CORE_TYPE_ID })) {
    if (!entity?.isValid) continue;
    bloopCoreFSM.updateEntity(entity);
  }
}, 2);
world38.afterEvents.entityHurt.subscribe((e) => {
  if (e.hurtEntity.typeId !== BLOOP_CORE_TYPE_ID) return;
  if (e.damageSource.damagingEntity?.typeId !== MinecraftEntityTypes.Player) return;
  const core = e.hurtEntity;
  const player = e.damageSource.damagingEntity;
  system26.runTimeout(() => {
    if (!core.isValid) return;
    if (!player.isValid) return;
    const state = core.getDynamicProperty("fsm_state");
    if (state === "Rest" || state === "Death") return;
    safePlaySound(core.dimension, "mythicus_blp:core.stunned_heartbeat", core.location, { volume: 4 });
    safePlaySound(core.dimension, "mythicus_blp:core.ground_slam", core.location, { volume: 4 });
    core.setProperty(PROP_HEARTBEAT, true);
    system26.runTimeout(() => {
      if (!core.isValid) return;
      core.setProperty(PROP_HEARTBEAT, false);
    }, 5);
    const dx = player.location.x - core.location.x;
    const dz = player.location.z - core.location.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 0.1) return;
    const nx = dx / dist;
    const nz = dz / dist;
    player.applyKnockback({ x: nx * 1, z: nz * 1 }, 0.4);
  }, 3);
});

// data/modules/player/initial_items.ts
import { ItemStack as ItemStack4, system as system27 } from "@minecraft/server";
var UPDATE_VERSION = 0;
function handleInitialItems(player) {
  system27.runTimeout(() => {
    if (!player.isValid) return;
    if ((player.getDynamicProperty(PROP_UPDATE_VERSION) ?? 0) !== UPDATE_VERSION) {
      player.setDynamicProperty(PROP_UPDATE_VERSION, UPDATE_VERSION);
    }
    if (!player.getDynamicProperty(PROP_GIVEN_GUIDEBOOK)) {
      player.setDynamicProperty(PROP_GIVEN_GUIDEBOOK, true);
      const guidebook = new ItemStack4("mythicus_blp:guidebook");
      guidebook.keepOnDeath = true;
      player.dimension.spawnItem(guidebook, player.location);
    }
  }, 30);
}

// data/modules/player/player_management.ts
world39.afterEvents.playerJoin.subscribe((event) => {
  world39.getEntity(event.playerId)?.setDynamicProperty(BOSS_MUSIC_PROP, false);
});
world39.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) handleInitialItems(player);
});
world39.afterEvents.playerDimensionChange.subscribe((event) => {
  if (event.fromDimension.id === DIMENSION_BLOOP_CORE && event.toDimension.id === MinecraftDimensionTypes.Overworld) {
    addonFogs.removeFog(event.player, "dungeon_fog");
    event.player.stopMusic();
    event.player.setDynamicProperty(BOSS_MUSIC_PROP, false);
    return;
  }
  if (event.toDimension.id === DIMENSION_BLOOP_CORE) {
    InnerBloopManager.ensureDungeonOccupant(event.player, event.fromLocation, event.fromDimension.id);
  }
});
world39.afterEvents.entityDie.subscribe((e) => {
  if (e.deadEntity.typeId !== MinecraftEntityTypes.Player) return;
  e.deadEntity.stopMusic();
  e.deadEntity.removeTag("mythicus_blp:in_dungeon");
  e.deadEntity.setDynamicProperty(BOSS_MUSIC_PROP, false);
  const bloopCore = e.deadEntity.dimension.getEntities({ type: BLOOP_CORE_TYPE_ID })[0];
  if (!bloopCore) return;
  const currentState = bloopCore.getDynamicProperty("fsm_state");
  if (!currentState) return;
  const livingPlayersNearby = bloopCore.dimension.getPlayers({
    maxDistance: ACTIVATION_RADIUS,
    location: bloopCore.location
  }).filter((player) => {
    if (!player.isValid) return false;
    const health = player.getComponent(EntityHealthComponent6.componentId);
    return health !== void 0 && health.currentValue > 0;
  });
  if (livingPlayersNearby.length > 0) return;
  if (currentState === "Death") return;
  bloopCoreFSM.transition(bloopCore, currentState, "Intro");
});
system28.runInterval(() => {
  const bloopDimension = world39.getDimension(DIMENSION_BLOOP_CORE);
  for (const player of bloopDimension.getPlayers()) {
    if (!player.isValid) continue;
    if (!isValidLocation) continue;
    if (player.isInWater) {
      player.applyDamage(1);
    }
  }
}, 20);

// data/modules/blocks/stair/stair_main.ts
import { BlockPermutation as BlockPermutation5, system as system29, world as world40 } from "@minecraft/server";
var type = "mythicus_blp:type";
var tag = "mythicus_blp:stairs";
var componentName = "mythicus_blp:stairs";
var blocker = "mythicus_blp:stairs_collision";
function getNeighbors(block) {
  return [
    block,
    block.north(),
    block.south(),
    block.east(),
    block.west(),
    block.above(),
    block.below()
  ];
}
function updateNeighbors(block) {
  if (block.typeId.includes("minecraft") && block.typeId.includes("stairs")) {
    for (const neighbor of getNeighbors(block).slice(1)) {
      if (neighbor && neighbor.hasTag(tag)) {
        system29.run(() => update(neighbor));
      }
    }
  }
}
world40.afterEvents.playerPlaceBlock.subscribe((eventData) => {
  updateNeighbors(eventData.block);
});
world40.beforeEvents.playerBreakBlock.subscribe((eventData) => {
  updateNeighbors(eventData.block);
});
world40.afterEvents.playerBreakBlock.subscribe((eventData) => {
  const block = eventData.block;
  for (const neighbor of [block.above(), block.below()]) {
    if (neighbor && neighbor.hasTag(tag)) {
      system29.run(() => update(neighbor));
    }
  }
});
world40.afterEvents.pistonActivate.subscribe((eventData) => {
  const { piston } = eventData;
  const attachedBlocks = piston.getAttachedBlocks();
  const updatedPositions = /* @__PURE__ */ new Set();
  for (const block of attachedBlocks) {
    updateBlocker(block);
    for (const neighbor of getNeighbors(block).slice(1)) {
      if (!neighbor || !block.typeId.includes("minecraft") && !block.typeId.includes("stairs") || !neighbor.hasTag(tag)) {
        continue;
      }
      const key2 = `${neighbor.location.x},${neighbor.location.y},${neighbor.location.z}`;
      if (updatedPositions.has(key2)) continue;
      updatedPositions.add(key2);
      system29.run(() => {
        update(neighbor);
      });
    }
  }
});
world40.afterEvents.explosion.subscribe((eventData) => {
  const impactedBlocks = eventData.getImpactedBlocks();
  const updatedPositions = /* @__PURE__ */ new Set();
  for (const block of impactedBlocks) {
    updateBlocker(block);
    for (const neighbor of getNeighbors(block).slice(1)) {
      if (!neighbor || !block.typeId.includes("minecraft") && !block.typeId.includes("stairs") || !neighbor.hasTag(tag)) {
        continue;
      }
      const key2 = `${neighbor.location.x},${neighbor.location.y},${neighbor.location.z}`;
      if (updatedPositions.has(key2)) continue;
      updatedPositions.add(key2);
      system29.run(() => {
        update(neighbor);
      });
    }
  }
});
system29.beforeEvents.startup.subscribe((eventData) => {
  eventData.blockComponentRegistry.registerCustomComponent(componentName, {
    onPlace(event) {
      const { block } = event;
      if (block.hasTag(tag)) {
        for (const neighbor of getNeighbors(block).slice()) {
          if (neighbor && neighbor.hasTag(tag)) {
            system29.run(() => update(neighbor));
          } else if (neighbor && neighbor.typeId.includes("minecraft:") && neighbor.typeId.includes("stairs")) {
            system29.run(() => update(block));
          }
        }
      } else {
        const half = block.permutation.getState("minecraft:vertical_half");
        const target = half === "bottom" ? block.below() : block.above();
        if (target && target.hasTag(tag)) {
        } else {
          block.setPermutation(BlockPermutation5.resolve(MinecraftBlockTypes.Air));
        }
      }
    },
    onPlayerBreak(event) {
      const { block } = event;
      if (block.typeId === blocker) return;
      updateBlocker(block);
      for (const neighbor of getNeighbors(block)) {
        if (neighbor && neighbor.hasTag(tag)) {
          system29.run(() => update(neighbor));
        }
      }
    }
  });
});
function updateBlocker(block) {
  const above = block.above();
  const below = block.below();
  if (!block.hasTag(tag)) {
    if (above?.typeId === blocker && above.permutation.getState("minecraft:vertical_half") === "bottom") {
      above.setPermutation(BlockPermutation5.resolve(MinecraftBlockTypes.Air));
    } else if (below?.typeId === blocker && below.permutation.getState("minecraft:vertical_half") === "top") {
      below.setPermutation(BlockPermutation5.resolve(MinecraftBlockTypes.Air));
    }
  }
}
function update(block) {
  if (!block || block.typeId === null) return;
  const north = block.north();
  const south = block.south();
  const east = block.east();
  const west = block.west();
  const above = block.above();
  const below = block.below();
  const direction = block.permutation.getState("minecraft:cardinal_direction");
  const stairHalf = block.permutation.getState("minecraft:vertical_half");
  function checkHalf(block2) {
    return block2?.permutation.getState("minecraft:vertical_half");
  }
  function checkDirection(block2) {
    return block2?.permutation.getState("minecraft:cardinal_direction");
  }
  function vanillaValid(neighbor, direction2) {
    const upside = neighbor?.permutation.getState("upside_down_bit");
    const weirdo = neighbor?.permutation.getState("weirdo_direction");
    let parity;
    switch (weirdo) {
      case 0:
        parity = "east";
        break;
      case 1:
        parity = "west";
        break;
      case 2:
        parity = "south";
        break;
      case 3:
        parity = "north";
        break;
      default:
        return false;
    }
    return parity === direction2 && (upside === false && stairHalf === "bottom" || upside === true && stairHalf === "top");
  }
  function validNeighbor(neighbor, direction2) {
    return vanillaValid(neighbor, direction2) || checkHalf(neighbor) === stairHalf && checkDirection(neighbor) === direction2;
  }
  let toPlace = 1;
  if (direction === "north") {
    if (validNeighbor(north, "west")) {
      toPlace = 4;
    } else if (validNeighbor(north, "east")) {
      toPlace = 5;
    } else if (validNeighbor(south, "west")) {
      toPlace = 2;
    } else if (validNeighbor(south, "east")) {
      toPlace = 3;
    } else {
      toPlace = 1;
    }
  } else if (direction === "south") {
    if (validNeighbor(north, "west")) {
      toPlace = 3;
    } else if (validNeighbor(north, "east")) {
      toPlace = 2;
    } else if (validNeighbor(south, "west")) {
      toPlace = 4;
    } else if (validNeighbor(south, "east")) {
      toPlace = 5;
    } else {
      toPlace = 1;
    }
  } else if (direction === "west") {
    if (validNeighbor(west, "north")) toPlace = 5;
    else if (validNeighbor(west, "south")) toPlace = 4;
    else if (validNeighbor(east, "north")) toPlace = 3;
    else if (validNeighbor(east, "south")) toPlace = 2;
    else toPlace = 1;
  } else if (direction === "east") {
    if (validNeighbor(west, "north")) toPlace = 2;
    else if (validNeighbor(west, "south")) toPlace = 3;
    else if (validNeighbor(east, "north")) toPlace = 5;
    else if (validNeighbor(east, "south")) toPlace = 4;
    else toPlace = 1;
  }
  if (!block.hasTag(tag)) {
    return;
  }
  block.setPermutation(block.permutation.withState(type, toPlace));
  const targetForCleanup = stairHalf === "bottom" ? above : below;
  if (targetForCleanup?.typeId === blocker) {
    targetForCleanup.setPermutation(BlockPermutation5.resolve(MinecraftBlockTypes.Air));
  }
  const target = stairHalf === "bottom" ? above : below;
  if (target && (target.typeId === blocker || target.isAir || target.typeId === MinecraftBlockTypes.Water || target.typeId.includes("piston_arm"))) {
    let directionState = direction;
    if (toPlace === 4) {
      switch (direction) {
        case "north":
          directionState = "west";
          break;
        case "west":
          directionState = "south";
          break;
        case "south":
          directionState = "east";
          break;
        case "east":
          directionState = "north";
          break;
        default:
          return;
      }
    } else if (toPlace === 5) {
      switch (direction) {
        case "north":
          directionState = "east";
          break;
        case "east":
          directionState = "south";
          break;
        case "south":
          directionState = "west";
          break;
        case "west":
          directionState = "north";
          break;
        default:
          return;
      }
    }
    let water = false;
    if (target.typeId === MinecraftBlockTypes.Water && target.permutation.getState("liquid_depth") === 0) {
      water = true;
    }
    try {
      target.setPermutation(
        BlockPermutation5.resolve(blocker).withState("minecraft:cardinal_direction", directionState).withState("minecraft:vertical_half", stairHalf).withState("mythicus_blp:corner", toPlace > 3 ? true : false).withState("mythicus_blp:stair_type", toPlace)
      );
      target.setWaterlogged(water);
    } catch (error) {
    }
  }
}

// data/modules/blocks/slab/slab_main.ts
import { BlockPermutation as BlockPermutation6, Direction, EntityComponentTypes as EntityComponentTypes4, EntityInventoryComponent as EntityInventoryComponent3, EquipmentSlot as EquipmentSlot3, GameMode as GameMode5, system as system30, world as world41 } from "@minecraft/server";
var DOUBLE_STATE = "mythicus_blp:double";
function withDoubleState(permutation, value) {
  return permutation.withState(DOUBLE_STATE, value);
}
var isProcessingInteraction = false;
var recentInteractions = /* @__PURE__ */ new Map();
world41.beforeEvents.playerInteractWithBlock.subscribe(
  (e) => {
    const { block, player, itemStack, blockFace: face, faceLocation } = e;
    if (isProcessingInteraction) return;
    if (!itemStack) return;
    const isCustomSlab = itemStack.typeId.startsWith("mythicus_blp:") && itemStack.typeId.includes("slab");
    if (!isCustomSlab) return;
    if (block.typeId.includes("slab")) return;
    let targetBlock;
    let newVerticalHalf;
    const clickedUpperHalf = faceLocation ? faceLocation.y < 0.5 : false;
    switch (face) {
      case Direction.Up:
        targetBlock = block.above();
        newVerticalHalf = "bottom";
        break;
      case Direction.Down:
        targetBlock = block.below();
        newVerticalHalf = "top";
        break;
      case Direction.North:
        targetBlock = block.north();
        newVerticalHalf = clickedUpperHalf ? "top" : "bottom";
        break;
      case Direction.South:
        targetBlock = block.south();
        newVerticalHalf = clickedUpperHalf ? "top" : "bottom";
        break;
      case Direction.East:
        targetBlock = block.east();
        newVerticalHalf = clickedUpperHalf ? "top" : "bottom";
        break;
      case Direction.West:
        targetBlock = block.west();
        newVerticalHalf = clickedUpperHalf ? "top" : "bottom";
        break;
      default:
        return;
    }
    if (!targetBlock) return;
    if (targetBlock.typeId !== itemStack.typeId || targetBlock.permutation.getState(DOUBLE_STATE)) {
      return;
    }
    const targetVerticalHalf = targetBlock.permutation.getState(
      "minecraft:vertical_half"
    );
    const canCombine = newVerticalHalf === "bottom" && targetVerticalHalf === "top" || newVerticalHalf === "top" && targetVerticalHalf === "bottom";
    if (!canCombine) return;
    const interactionKey = `${player.id}_${block.location.x}_${block.location.y}_${block.location.z}`;
    const now = Date.now();
    if (recentInteractions.has(interactionKey)) {
      const lastInteraction = recentInteractions.get(interactionKey);
      if (now - lastInteraction < 500) {
        return;
      }
    }
    recentInteractions.set(interactionKey, now);
    for (const [key2, timestamp] of recentInteractions.entries()) {
      if (now - timestamp > 1e3) {
        recentInteractions.delete(key2);
      }
    }
    isProcessingInteraction = true;
    e.cancel = true;
    const blockToConvert = targetBlock;
    const soundLocation = targetBlock.location;
    const currentPlayer = player;
    system30.run(() => {
      if (!blockToConvert.permutation.getState(DOUBLE_STATE)) {
        blockToConvert.setPermutation(
          withDoubleState(blockToConvert.permutation, true)
        );
        player.playAnimation("animation.mythicus_blp.player.attack.single");
        safePlaySound(blockToConvert.dimension, "dig.wood", soundLocation);
        if (currentPlayer.getGameMode() !== GameMode5.Creative) {
          const invComp = currentPlayer.getComponent(EntityInventoryComponent3.componentId);
          if (invComp) {
            const inv = invComp.container;
            const slot = currentPlayer.selectedSlotIndex;
            const item = inv?.getItem(slot);
            if (item && item.typeId === itemStack.typeId) {
              if (item.amount > 1) {
                item.amount = item.amount - 1;
                inv?.setItem(slot, item);
              } else {
                inv?.setItem(slot, void 0);
              }
            }
          }
        }
      }
      system30.runTimeout(() => {
        isProcessingInteraction = false;
      }, 3);
    });
  }
);
system30.beforeEvents.startup.subscribe((eventData) => {
  eventData.blockComponentRegistry.registerCustomComponent(
    "mythicus_blp:slab_on_interact",
    {
      onPlayerInteract(e) {
        const { block, player, face } = e;
        if (!player) {
          return;
        }
        const equipment = player.getComponent(EntityComponentTypes4.Equippable);
        if (!equipment) {
          return;
        }
        const selectedItem = equipment.getEquipment(
          EquipmentSlot3.Mainhand
        );
        if (face === Direction.Up || face === Direction.Down) {
          if (selectedItem?.typeId === block.typeId && !block.permutation.getState(DOUBLE_STATE)) {
            const verticalHalf = block.permutation.getState(
              "minecraft:vertical_half"
            );
            const isBottomUp = verticalHalf === "bottom" && face === Direction.Up;
            const isTopDown = verticalHalf === "top" && face === Direction.Down;
            if (isBottomUp || isTopDown) {
              if (player.getGameMode() !== "Creative") {
                if (selectedItem.amount > 1) {
                  selectedItem.amount -= 1;
                  equipment.setEquipment(EquipmentSlot3.Mainhand, selectedItem);
                } else if (selectedItem.amount === 1) {
                  equipment.setEquipment(EquipmentSlot3.Mainhand, void 0);
                }
              }
              block.setPermutation(
                withDoubleState(block.permutation, true)
              );
              safePlaySound(block.dimension, "dig.wood", block.location);
              return;
            }
          }
          if (face === Direction.Up && selectedItem?.typeId === block.typeId) {
            const blockAbove = block.above();
            if (blockAbove?.typeId === block.typeId && blockAbove.permutation.getState("minecraft:vertical_half") === "top" && !blockAbove.permutation.getState(DOUBLE_STATE) && !block.permutation.getState(DOUBLE_STATE)) {
              if (player.getGameMode() !== "Creative") {
                if (selectedItem.amount > 1) {
                  selectedItem.amount -= 1;
                  equipment.setEquipment(EquipmentSlot3.Mainhand, selectedItem);
                } else if (selectedItem.amount === 1) {
                  equipment.setEquipment(EquipmentSlot3.Mainhand, void 0);
                }
              }
              blockAbove.setType(MinecraftBlockTypes.Air);
              block.setPermutation(
                withDoubleState(block.permutation, true)
              );
              const soundBlock = block;
              system30.run(() => {
                safePlaySound(soundBlock.dimension, "dig.wood", soundBlock.location);
              });
              return;
            }
          }
        }
        if (selectedItem?.typeId === block.typeId) {
          let targetBlock = void 0;
          let verticalHalf = "bottom";
          const isDouble = block.permutation.getState(DOUBLE_STATE) === true;
          const faceLocation = e.faceLocation;
          const clickedUpperHalf = faceLocation ? isDouble ? faceLocation.y >= 0.5 : faceLocation.y < 0.5 : false;
          switch (face) {
            case Direction.North:
              targetBlock = block.north();
              verticalHalf = isDouble ? clickedUpperHalf ? "top" : "bottom" : block.permutation.getState("minecraft:vertical_half");
              break;
            case Direction.South:
              targetBlock = block.south();
              verticalHalf = isDouble ? clickedUpperHalf ? "top" : "bottom" : block.permutation.getState("minecraft:vertical_half");
              break;
            case Direction.East:
              targetBlock = block.east();
              verticalHalf = isDouble ? clickedUpperHalf ? "top" : "bottom" : block.permutation.getState("minecraft:vertical_half");
              break;
            case Direction.West:
              targetBlock = block.west();
              verticalHalf = isDouble ? clickedUpperHalf ? "top" : "bottom" : block.permutation.getState("minecraft:vertical_half");
              break;
            case Direction.Up:
              targetBlock = block.above();
              verticalHalf = "bottom";
              break;
            case Direction.Down:
              targetBlock = block.below();
              verticalHalf = "top";
              break;
          }
          const targetIsReplaceable = targetBlock?.typeId === MinecraftBlockTypes.Air || targetBlock?.typeId === MinecraftBlockTypes.Water || targetBlock?.typeId === MinecraftBlockTypes.FlowingWater;
          if (targetBlock && targetIsReplaceable) {
            if (player.getGameMode() !== "Creative") {
              if (selectedItem.amount > 1) {
                selectedItem.amount -= 1;
                equipment.setEquipment(EquipmentSlot3.Mainhand, selectedItem);
              } else if (selectedItem.amount === 1) {
                equipment.setEquipment(EquipmentSlot3.Mainhand, void 0);
              }
            }
            const newSlabPermutation = BlockPermutation6.resolve(block.typeId, {
              "minecraft:vertical_half": verticalHalf,
              [DOUBLE_STATE]: false
            });
            targetBlock.setPermutation(newSlabPermutation);
            safePlaySound(targetBlock.dimension, "dig.wood", targetBlock.location);
          } else if (targetBlock && targetBlock.typeId === block.typeId && !targetBlock.permutation.getState(DOUBLE_STATE)) {
            const targetVerticalHalf = targetBlock.permutation.getState(
              "minecraft:vertical_half"
            );
            const canCombine = verticalHalf === "bottom" && targetVerticalHalf === "top" || verticalHalf === "top" && targetVerticalHalf === "bottom";
            if (canCombine) {
              if (player.getGameMode() !== "Creative") {
                if (selectedItem.amount > 1) {
                  selectedItem.amount -= 1;
                  equipment.setEquipment(EquipmentSlot3.Mainhand, selectedItem);
                } else if (selectedItem.amount === 1) {
                  equipment.setEquipment(EquipmentSlot3.Mainhand, void 0);
                }
              }
              targetBlock.setPermutation(
                withDoubleState(targetBlock.permutation, true)
              );
              safePlaySound(targetBlock.dimension, "dig.wood", targetBlock.location);
            }
          }
        } else {
          if (!selectedItem) return;
          if (selectedItem.typeId.includes("bucket")) return;
          let targetBlock;
          switch (face) {
            case Direction.North:
              targetBlock = block.north();
              break;
            case Direction.South:
              targetBlock = block.south();
              break;
            case Direction.East:
              targetBlock = block.east();
              break;
            case Direction.West:
              targetBlock = block.west();
              break;
            case Direction.Up:
              targetBlock = block.above();
              break;
            case Direction.Down:
              targetBlock = block.below();
              break;
          }
          if (!targetBlock || targetBlock.typeId !== MinecraftBlockTypes.Air) return;
          if (player.getGameMode() !== "Creative") {
            if (selectedItem.amount > 1) {
              selectedItem.amount -= 1;
              equipment.setEquipment(EquipmentSlot3.Mainhand, selectedItem);
            } else {
              equipment.setEquipment(EquipmentSlot3.Mainhand, void 0);
            }
          }
          const yaw = (player.getRotation().y % 360 + 360) % 360;
          let cardinalDir;
          if (yaw >= 315 || yaw < 45) cardinalDir = "south";
          else if (yaw >= 45 && yaw < 135) cardinalDir = "west";
          else if (yaw >= 135 && yaw < 225) cardinalDir = "north";
          else cardinalDir = "east";
          const faceLocationNonSlab = e.faceLocation;
          const isDoubleSlab = block.permutation.getState(DOUBLE_STATE) === true;
          const clickedUpper = faceLocationNonSlab ? isDoubleSlab ? faceLocationNonSlab.y >= 0.5 : faceLocationNonSlab.y < 0.5 : false;
          const placedVerticalHalf = clickedUpper ? "top" : "bottom";
          const weirdoDir = { east: 0, west: 1, south: 2, north: 3 };
          const upsideDown = placedVerticalHalf === "top";
          try {
            const perm = BlockPermutation6.resolve(selectedItem.typeId, {
              "minecraft:cardinal_direction": cardinalDir,
              "minecraft:vertical_half": placedVerticalHalf
            });
            targetBlock.setPermutation(perm);
          } catch {
            try {
              const perm = BlockPermutation6.resolve(selectedItem.typeId, {
                "weirdo_direction": weirdoDir[cardinalDir],
                "upside_down_bit": upsideDown
              });
              targetBlock.setPermutation(perm);
            } catch {
              try {
                const perm = BlockPermutation6.resolve(selectedItem.typeId, {
                  "minecraft:cardinal_direction": cardinalDir
                });
                targetBlock.setPermutation(perm);
              } catch {
                targetBlock.setType(selectedItem.typeId);
              }
            }
          }
          safePlaySound(targetBlock.dimension, "use.stone", targetBlock.location);
        }
      }
    }
  );
});

// data/modules/blocks/tiki_torch.ts
import { system as system31 } from "@minecraft/server";
system31.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("mythicus_blp:tiki_torch", {
    onTick({ block, dimension }) {
      safeSpawnParticle(dimension, "minecraft:basic_flame_particle", {
        x: block.location.x + 0.5,
        y: block.location.y + 0.85,
        z: block.location.z + 0.5
      });
    }
  });
});

// data/modules/blocks/phonograph/phonograph_main.ts
import { EntityInventoryComponent as EntityInventoryComponent4, ItemStack as ItemStack5, system as system32, world as world42 } from "@minecraft/server";
var RECORD_IDS = [
  "mythicus_blp:wax_record_0",
  "mythicus_blp:wax_record_1",
  "mythicus_blp:wax_record_2",
  "mythicus_blp:wax_record_3",
  "mythicus_blp:wax_record_4"
];
var RECORD_LINES = [
  [
    "phonograph.record.0.0",
    "phonograph.record.0.1",
    "phonograph.record.0.2",
    "phonograph.record.0.3",
    "phonograph.record.0.4",
    "phonograph.record.0.5",
    "phonograph.record.0.6"
  ],
  [
    "phonograph.record.1.0",
    "phonograph.record.1.1",
    "phonograph.record.1.2",
    "phonograph.record.1.3",
    "phonograph.record.1.4",
    "phonograph.record.1.5",
    "phonograph.record.1.6",
    "phonograph.record.1.7",
    "phonograph.record.1.8",
    "phonograph.record.1.9",
    "phonograph.record.1.10",
    "phonograph.record.1.11"
  ],
  [
    "phonograph.record.2.0",
    "phonograph.record.2.1",
    "phonograph.record.2.2",
    "phonograph.record.2.3",
    "phonograph.record.2.4"
  ],
  [
    "phonograph.record.3.0",
    "phonograph.record.3.1",
    "phonograph.record.3.2",
    "phonograph.record.3.3",
    "phonograph.record.3.4",
    "phonograph.record.3.5",
    "phonograph.record.3.6",
    "phonograph.record.3.7",
    "phonograph.record.3.8"
  ],
  [
    "phonograph.record.4.0",
    "phonograph.record.4.1",
    "phonograph.record.4.2",
    "phonograph.record.4.3",
    "phonograph.record.4.4"
  ]
];
var LINE_INTERVAL_TICKS = 80;
var PILLAGER_VO = [
  "mythicus_blp:phonograph.vo.1",
  "mythicus_blp:phonograph.vo.2",
  "mythicus_blp:phonograph.vo.3",
  "mythicus_blp:phonograph.vo.4",
  "mythicus_blp:phonograph.vo.5",
  "mythicus_blp:phonograph.vo.6",
  "mythicus_blp:phonograph.vo.7",
  "mythicus_blp:phonograph.vo.8"
];
var _lastVOIndex = -1;
function playRandomVO(player, loc) {
  let index;
  do {
    index = Math.floor(Math.random() * PILLAGER_VO.length);
  } while (index === _lastVOIndex && PILLAGER_VO.length > 1);
  _lastVOIndex = index;
  safePlaySound(player.dimension, PILLAGER_VO[index], loc, { volume: 1, pitch: randomPitchRange(0.97, 1.03) });
  safePlaySound(player.dimension, "mythicus_blp:phonograph.crackle", loc, { volume: 1, pitch: randomPitchRange(0.96, 1) });
}
function getState(perm, key2) {
  return perm.getState(key2);
}
function withStates(perm, states) {
  let p = perm;
  for (const [key2, value] of Object.entries(states)) {
    p = p.withState(key2, value);
  }
  return p;
}
function dropStoredRecord(perm, dimension, location) {
  const state = getState(perm, "mythicus_blp:phonograph_state");
  if (state !== 1 && state !== 2) return;
  const recordIndex = getState(perm, "mythicus_blp:record_index");
  const recordId = RECORD_IDS[recordIndex];
  if (!recordId) return;
  system32.run(() => safeSpawnItem(dimension, new ItemStack5(recordId, 1), location));
}
system32.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("mythicus_blp:phonograph", {
    onPlayerInteract({ block, player }) {
      if (!player?.isValid) return;
      const state = getState(block.permutation, "mythicus_blp:phonograph_state");
      if (state === 0) {
        const inventory = player.getComponent(EntityInventoryComponent4.componentId);
        if (!inventory?.container) return;
        const slot = player.selectedSlotIndex;
        const item = inventory.container.getItem(slot);
        if (!item) return;
        const recordIndex = RECORD_IDS.indexOf(item.typeId);
        if (recordIndex === -1) return;
        inventory.container.setItem(slot, void 0);
        block.setPermutation(withStates(block.permutation, {
          "mythicus_blp:phonograph_state": 1,
          "mythicus_blp:record_index": recordIndex
        }));
        const lines = RECORD_LINES[recordIndex] ?? [];
        const blockLoc = { ...block.location };
        const dimId = block.dimension.id;
        const SPINUP_DELAY = 20;
        safePlaySound(player.dimension, "mythicus_blp:phonograph.on", blockLoc, { volume: 1, pitch: randomPitchRange(0.95, 1.05) });
        system32.runTimeout(() => {
          if (!player.isValid) return;
          player.sendMessage({ translate: lines[0] });
          playRandomVO(player, blockLoc);
        }, SPINUP_DELAY);
        system32.runTimeout(() => {
          const b = safeGetBlock(world42.getDimension(dimId), blockLoc);
          if (!b) return;
          if (getState(b.permutation, "mythicus_blp:phonograph_state") !== 1) return;
          b.setPermutation(withStates(b.permutation, { "mythicus_blp:phonograph_state": 2 }));
          safePlaySound(b.dimension, "mythicus_blp:phonograph.off", blockLoc, { volume: 1, pitch: randomPitchRange(0.95, 1.05) });
        }, SPINUP_DELAY + lines.length * LINE_INTERVAL_TICKS);
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          system32.runTimeout(() => {
            if (!player.isValid) return;
            const b = safeGetBlock(world42.getDimension(dimId), blockLoc);
            if (!b) return;
            const bState = getState(b.permutation, "mythicus_blp:phonograph_state");
            if (bState !== 1 && bState !== 2) return;
            if (getState(b.permutation, "mythicus_blp:record_index") !== recordIndex) return;
            player.sendMessage({ translate: line });
            playRandomVO(player, blockLoc);
          }, SPINUP_DELAY + i * LINE_INTERVAL_TICKS);
        }
      } else if (state === 2) {
        const recordIndex = getState(block.permutation, "mythicus_blp:record_index");
        const recordId = RECORD_IDS[recordIndex];
        if (!recordId) return;
        const inventory = player.getComponent(EntityInventoryComponent4.componentId);
        if (!inventory?.container) return;
        inventory.container.addItem(new ItemStack5(recordId, 1));
        safePlaySound(block.dimension, "mythicus_blp:phonograph.eject", { ...block.location }, { volume: 1, pitch: randomPitchRange(0.95, 1.05) });
        block.setPermutation(withStates(block.permutation, { "mythicus_blp:phonograph_state": 0 }));
      }
    },
    onPlayerBreak({ block, dimension, brokenBlockPermutation }) {
      dropStoredRecord(brokenBlockPermutation, dimension, block.center());
    }
  });
});
world42.afterEvents.blockExplode.subscribe((event) => {
  const perm = event.explodedBlockPermutation;
  if (perm.type.id !== "mythicus_blp:phonograph") return;
  dropStoredRecord(perm, event.dimension, event.block.center());
});

// data/modules/blocks/bloop_wall_water.ts
import { system as system33 } from "@minecraft/server";
system33.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("mythicus_blp:bloop_wall_water", {
    onTick({ block, dimension }) {
      dimension.spawnParticle("mythicus_blp:acid_water", {
        x: block.location.x + 0.5,
        y: block.location.y + 2.1,
        z: block.location.z + 0.5
      });
    }
  });
});

// data/modules/blocks/bloop_barrier.ts
import { system as system34, world as world43 } from "@minecraft/server";
system34.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("mythicus_blp:bloop_barrier", {
    onTick({ block }) {
      const currentCollision = block.permutation.getState("mythicus_blp:has_collision");
      if (currentCollision === void 0) return;
      let desiredCollision;
      if (world43.getDynamicProperty(PROP_BOSS_EXIT_OPEN) === true) {
        desiredCollision = false;
      } else if (world43.getDynamicProperty(PROP_BLOOP_ALIVE) !== false) {
        desiredCollision = true;
      } else {
        desiredCollision = block.dimension.getEntities({ type: ENTITY_BLOOP_CORE }).length > 0;
      }
      if (currentCollision === desiredCollision) return;
      block.setPermutation(
        block.permutation.withState("mythicus_blp:has_collision", desiredCollision)
      );
    }
  });
});

// data/modules/blocks/bloop_exit.ts
import { Player as Player32, system as system35, world as world44 } from "@minecraft/server";
system35.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("mythicus_blp:bloop_exit", {
    onEntityFallOn({ entity }) {
      if (!(entity instanceof Player32)) return;
      InnerBloopManager.onPlayerExited(entity);
    },
    onTick({ block, dimension }) {
      const exitOpen = world44.getDynamicProperty(PROP_BOSS_EXIT_OPEN) === true;
      if (!exitOpen) return;
      safeSpawnParticle(dimension, "mythicus_blp:bloop_exit", {
        x: block.location.x + 0.5,
        y: block.location.y + 1,
        z: block.location.z + 0.5
      });
    }
  });
});

// data/modules/block_breaker/block_breaker.ts
import { EntityItemComponent as EntityItemComponent2, system as system36, world as world45 } from "@minecraft/server";
var blockBreakers = /* @__PURE__ */ new Set();
var activeDemolishJobs = /* @__PURE__ */ new Set();
var blockBreakerSoundCooldowns = /* @__PURE__ */ new Map();
var blockBreakerSoundIntervals = /* @__PURE__ */ new Map();
var BLOCK_BREAKER_ID = "mythicus_blp:block_breaker";
var RADIUS = 20;
var SOUND_COOLDOWN_MIN = 8;
var SOUND_COOLDOWN_MAX = 15;
var CIVILIZATION_BLOCK_BREAK_HORIZONTAL_RADIUS = 8;
var CIVILIZATION_BLOCK_BREAK_MIN_Y_OFFSET = 0;
var CIVILIZATION_BLOCK_BREAK_MAX_Y_OFFSET = 15;
var civilizationVillageBlocksCache;
function getCivilizationVillageBlocks() {
  civilizationVillageBlocksCache ??= /* @__PURE__ */ new Set([
    "mythicus_va:adobe",
    "mythicus_va:adobe_1",
    "mythicus_va:adobe_2",
    "mythicus_va:alchemist_table_claimed",
    "mythicus_va:ancient_deepslate_post",
    "mythicus_va:ancient_lamp_post",
    "mythicus_va:ancient_window",
    "mythicus_va:aqua_rock",
    "mythicus_va:aqua_rock_tiles",
    "mythicus_va:artifact_table_claimed",
    "mythicus_va:artisan_table_claimed",
    "mythicus_va:atlantis_seashell",
    "mythicus_va:atlantis_underwater_lamp",
    "mythicus_va:big_mid_framed_planks",
    "mythicus_va:big_right_framed_planks",
    "mythicus_va:big_top_framed_planks",
    "mythicus_va:blackcobble",
    "mythicus_va:blackcobble_tiles",
    "mythicus_va:blacksmith_table_claimed",
    "mythicus_va:blackstone_window",
    "mythicus_va:blue_carpet_slab",
    "mythicus_va:blue_rock",
    "mythicus_va:botanist_table_claimed",
    "mythicus_va:bottom_framed_concrete",
    "mythicus_va:bottom_framed_planks",
    "mythicus_va:bottom_right_framed_concrete",
    "mythicus_va:carved_dark_bricks",
    "mythicus_va:carved_end_stone",
    "mythicus_va:carved_planks",
    "mythicus_va:carved_wood",
    "mythicus_va:cobbled_basalt",
    "mythicus_va:commander_table_claimed",
    "mythicus_va:covered_ice_bricks_mid",
    "mythicus_va:covered_ice_bricks_right",
    "mythicus_va:covered_snow_bricks_right",
    "mythicus_va:cracked_basalt",
    "mythicus_va:cracked_blackstone_tiles",
    "mythicus_va:cracked_cut_basalt",
    "mythicus_va:cracked_netherrack",
    "mythicus_va:cracked_stone_foundation_bricks",
    "mythicus_va:crossed_frame_roof",
    "mythicus_va:crossed_old_painted_wall_1",
    "mythicus_va:crossed_old_painted_wall_2",
    "mythicus_va:crossed_painted_wall_1",
    "mythicus_va:crossed_painted_wall_2",
    "mythicus_va:crossed_painted_wall_bottom",
    "mythicus_va:crossed_painted_wall_mid",
    "mythicus_va:crossed_wood",
    "mythicus_va:crossed_wood_lamp",
    "mythicus_va:crossed_wooden_wall_1",
    "mythicus_va:crossed_wooden_wall_2",
    "mythicus_va:cut_basalt",
    "mythicus_va:dark_bricks",
    "mythicus_va:dark_bricks_cap",
    "mythicus_va:dark_bricks_window",
    "mythicus_va:dark_purpur_pillar",
    "mythicus_va:dark_purpur_roof",
    "mythicus_va:dark_purpur_slab",
    "mythicus_va:diagonal_pink_rock",
    "mythicus_va:double_corner_framed_wall",
    "mythicus_va:double_framed_wall",
    "mythicus_va:egypt_basket",
    "mythicus_va:egypt_door",
    "mythicus_va:egypt_potted_plant",
    "mythicus_va:enchanter_table_claimed",
    "mythicus_va:end_basalt_bricks",
    "mythicus_va:end_tiles",
    "mythicus_va:end_window",
    "mythicus_va:framed_ranma_2",
    "mythicus_va:framed_smooth_basalt",
    "mythicus_va:framed_stone_foundation",
    "mythicus_va:framed_wood",
    "mythicus_va:framed_wooden_roof",
    "mythicus_va:framed_wooden_wall",
    "mythicus_va:gold_gilded_bricks",
    "mythicus_va:gold_gilded_trim",
    "mythicus_va:gold_rimmed_bricks",
    "mythicus_va:gold_rimmed_pillars",
    "mythicus_va:gold_trimmed_roof",
    "mythicus_va:golden_end_brick_slab",
    "mythicus_va:golden_end_bricks",
    "mythicus_va:golden_end_pinnacle",
    "mythicus_va:golden_end_turrent",
    "mythicus_va:grassy_blue_rock",
    "mythicus_va:grassy_smooth_blue_rock",
    "mythicus_va:horizontal_planks",
    "mythicus_va:horizontal_planks_shield_1",
    "mythicus_va:horizontal_planks_shield_2",
    "mythicus_va:horizontal_planks_shield_3",
    "mythicus_va:ice_bricks",
    "mythicus_va:inuit_fish_bucket",
    "mythicus_va:japan_cobbled_lamp_post",
    "mythicus_va:japan_coiled_basket_1",
    "mythicus_va:japan_coiled_basket_2",
    "mythicus_va:japan_coiled_basket_3",
    "mythicus_va:japan_paper_lamp",
    "mythicus_va:japan_slab",
    "mythicus_va:japan_stairs",
    "mythicus_va:japanese_window",
    "mythicus_va:jeweler_table_claimed",
    "mythicus_va:lantern_overhang",
    "mythicus_va:lattice_window",
    "mythicus_va:light_concrete",
    "mythicus_va:mali_basin",
    "mythicus_va:mali_vase",
    "mythicus_va:medieval_chimney",
    "mythicus_va:medieval_corner",
    "mythicus_va:medieval_slab",
    "mythicus_va:medieval_stairs",
    "mythicus_va:medieval_window",
    "mythicus_va:medieval_window_1",
    "mythicus_va:medieval_window_2",
    "mythicus_va:merchant_table_claimed",
    "mythicus_va:mixed_mud",
    "mythicus_va:mossy_aqua_rock_tiles",
    "mythicus_va:mossy_blue_rock",
    "mythicus_va:mossy_planks_1",
    "mythicus_va:mossy_planks_2",
    "mythicus_va:mud_blue",
    "mythicus_va:mud_brick_1",
    "mythicus_va:mud_brick_2",
    "mythicus_va:mud_brick_4",
    "mythicus_va:mud_brick_white",
    "mythicus_va:mud_painted_1",
    "mythicus_va:mud_painted_2",
    "mythicus_va:mud_painted_3",
    "mythicus_va:mud_painted_4",
    "mythicus_va:mud_pillar",
    "mythicus_va:mud_pillar_painted",
    "mythicus_va:mud_pillar_painted_top",
    "mythicus_va:mud_pillar_top_painted",
    "mythicus_va:mud_red",
    "mythicus_va:mud_smooth",
    "mythicus_va:mud_white",
    "mythicus_va:mud_white_painted",
    "mythicus_va:mud_white_slab",
    "mythicus_va:nether_door",
    "mythicus_va:nether_fire_post",
    "mythicus_va:netherrack_base_2",
    "mythicus_va:netherrack_bricks_1",
    "mythicus_va:netherrack_bricks_2",
    "mythicus_va:netherrack_tiles_1",
    "mythicus_va:netherrack_tiles_2",
    "mythicus_va:painted_wall_1",
    "mythicus_va:painted_wall_mid",
    "mythicus_va:pearl_bricks",
    "mythicus_va:pink_rock",
    "mythicus_va:purple_decorated_slab",
    "mythicus_va:purple_decorated_stairs",
    "mythicus_va:purple_ornate_rock",
    "mythicus_va:purple_ornate_rock_1",
    "mythicus_va:purple_ornate_rock_4",
    "mythicus_va:purple_ornate_stairs",
    "mythicus_va:purple_rock",
    "mythicus_va:purple_slab",
    "mythicus_va:purple_stairs",
    "mythicus_va:ranma",
    "mythicus_va:red_carpet_slab",
    "mythicus_va:reinfoced_dark_bricks_1",
    "mythicus_va:reinfoced_dark_bricks_2",
    "mythicus_va:right_carved_framed_planks",
    "mythicus_va:right_framed_concrete",
    "mythicus_va:right_framed_old_wall",
    "mythicus_va:right_framed_wall",
    "mythicus_va:roof_tile",
    "mythicus_va:sculk_bricks",
    "mythicus_va:sculk_bricks_end",
    "mythicus_va:sculk_pillars",
    "mythicus_va:sculk_pillars_end",
    "mythicus_va:shoji",
    "mythicus_va:slice_17",
    "mythicus_va:smooth_basalt",
    "mythicus_va:smooth_blue_rock",
    "mythicus_va:smooth_blue_rock_1",
    "mythicus_va:smooth_dark_purpur_bricks",
    "mythicus_va:smooth_netherrack",
    "mythicus_va:smooth_pearl_bricks",
    "mythicus_va:smooth_pearl_stairs",
    "mythicus_va:smooth_pearl_step",
    "mythicus_va:smooth_stone_foundation",
    "mythicus_va:snow_bricks",
    "mythicus_va:sod_roof",
    "mythicus_va:sod_roof_slab",
    "mythicus_va:sod_roof_stairs",
    "mythicus_va:spruce_corner",
    "mythicus_va:spruce_corner_1",
    "mythicus_va:spruce_corner_2",
    "mythicus_va:stairs_collision",
    "mythicus_va:stone_foundation",
    "mythicus_va:stone_foundation_bricks",
    "mythicus_va:stone_foundation_frame",
    "mythicus_va:stone_foundation_slabs",
    "mythicus_va:stone_foundation_stairs",
    "mythicus_va:top_framed_concrete",
    "mythicus_va:top_framed_horizontal_planks",
    "mythicus_va:top_framed_planks",
    "mythicus_va:top_framed_ranma",
    "mythicus_va:top_framed_torn_wall",
    "mythicus_va:top_framed_torn_wall_1",
    "mythicus_va:top_framed_wall",
    "mythicus_va:top_right_framed_concrete",
    "mythicus_va:top_wood_shoji",
    "mythicus_va:unpainted_wood",
    "mythicus_va:unpainted_wood_bottom",
    "mythicus_va:unpainted_wood_right",
    "mythicus_va:unpainted_wood_roof",
    "mythicus_va:unpainted_wood_roof_top",
    "mythicus_va:vertical_double_framed_wall",
    "mythicus_va:vertical_planks",
    "mythicus_va:vertical_planks_shield_1",
    "mythicus_va:vertical_planks_shield_2",
    "mythicus_va:vertical_roof",
    "mythicus_va:vertical_roof_cap",
    "mythicus_va:viking_window",
    "mythicus_va:viking_wood_pile",
    "mythicus_va:wood_crossed_wall",
    "mythicus_va:wood_foundation",
    "mythicus_va:wood_shield_1",
    "mythicus_va:wood_shield_2",
    "mythicus_va:wood_shield_3",
    "mythicus_va:wooden_beam",
    "mythicus_va:wooden_frame",
    "mythicus_va:wooden_jettied",
    "mythicus_va:wooden_wall",
    "mythicus_va:wooden_wall_top",
    "mythicus_va:yellow_carpet_slab"
  ]);
  return civilizationVillageBlocksCache;
}
var validBlocksCache;
function getValidBlocks() {
  validBlocksCache ??= /* @__PURE__ */ new Set([
    "mythicus_blp:coprolite",
    "mythicus_blp:whale_oil_block",
    "mythicus_blp:pearl_black_block",
    "mythicus_blp:pearl_pink_block",
    "mythicus_blp:pearl_white_block",
    "mythicus_blp:ambergris_block",
    "mythicus_blp:driftwood_path",
    "mythicus_blp:driftwood_path_broken_0",
    "mythicus_blp:driftwood_path_broken_1",
    "mythicus_blp:bloop_altar",
    "mythicus_blp:bloop_ground_1",
    "mythicus_blp:bloop_ground_2",
    "mythicus_blp:bloop_spine_ground",
    "mythicus_blp:bloop_wall_1",
    "mythicus_blp:bloop_wall_2",
    "mythicus_blp:bloop_wall_3",
    "mythicus_blp:bloop_wall_4",
    "mythicus_blp:bone",
    "mythicus_blp:bone_elbow",
    "mythicus_blp:diving_lantern",
    "mythicus_blp:driftwood_plank_wall",
    "mythicus_blp:driftwood_planks",
    "mythicus_blp:driftwood_planks_foundation",
    "mythicus_blp:driftwood_planks_foundation_wet",
    "mythicus_blp:driftwood_planks_pillar",
    "mythicus_blp:driftwood_planks_salted_1",
    "mythicus_blp:driftwood_planks_salted_2",
    "mythicus_blp:driftwood_planks_slab",
    "mythicus_blp:driftwood_planks_stairs",
    "mythicus_blp:fish_bones_1",
    "mythicus_blp:fish_bones_2",
    "mythicus_blp:fish_bones_3",
    "mythicus_blp:gastric_geode",
    "mythicus_blp:gastric_mushroom",
    "mythicus_blp:hanging_stuff",
    "mythicus_blp:iron_anchor",
    "mythicus_blp:organic_hair",
    "mythicus_blp:phonograph",
    "mythicus_blp:pillager_skeleton",
    "mythicus_blp:plastic_bucket_blue",
    "mythicus_blp:plastic_bucket_red",
    "mythicus_blp:reeds_foundation",
    "mythicus_blp:reeds_roof",
    "mythicus_blp:reeds_roof_slab",
    "mythicus_blp:reeds_roof_stairs",
    "mythicus_blp:reeds_wall_base",
    "mythicus_blp:reeds_walls",
    "mythicus_blp:riftia",
    "mythicus_blp:void_seagrass",
    "mythicus_blp:scald_sprout",
    "mythicus_blp:rusty_searoot",
    "mythicus_blp:depth_branch",
    "mythicus_blp:brine_cragweed",
    "mythicus_blp:murk_mush",
    "mythicus_blp:rope_coil",
    "mythicus_blp:sea_shell",
    "mythicus_blp:smaller_bone",
    "mythicus_blp:starfish",
    "mythicus_blp:anchor_altar",
    "mythicus_blp:tiki_pole_spruce",
    "mythicus_blp:tiki_torch_big_oak",
    "mythicus_blp:water_junk",
    "mythicus_blp:wet_reeds_foundation",
    "mythicus_blp:wooden_bucket",
    "mythicus_blp:wooden_crate",
    "mythicus_blp:ground_silt_0",
    "mythicus_blp:ground_silt_1",
    "mythicus_blp:ground_silt_2",
    "minecraft:decorated_pot",
    "minecraft:bamboo_stairs",
    "minecraft:bamboo_slab",
    "minecraft:bamboo_double_slab",
    "minecraft:bamboo_door",
    "minecraft:bamboo_trapdoor",
    "minecraft:bamboo_planks",
    "minecraft:bamboo_fence",
    "minecraft:trapdoor",
    "minecraft:oak_planks",
    "minecraft:oak_stairs",
    "minecraft:oak_slab",
    "minecraft:oak_double_slab",
    "minecraft:stripped_oak_log",
    "minecraft:spruce_slab",
    "minecraft:spruce_door",
    "minecraft:spruce_double_slab",
    "minecraft:spruce_stairs",
    "minecraft:spruce_fence",
    "minecraft:spruce_planks",
    "minecraft:spruce_pressure_plate",
    "minecraft:spruce_trapdoor",
    "minecraft:dandelion",
    "minecraft:stripped_spruce_log",
    "minecraft:campfire",
    "minecraft:torch",
    "minecraft:crafting_table",
    "minecraft:brewing_stand",
    "minecraft:hanging_roots",
    "minecraft:bone_block",
    "minecraft:chest",
    "minecraft:ladder",
    "minecraft:lectern",
    "minecraft:furnace",
    "minecraft:damaged_anvil",
    "minecraft:loom",
    "minecraft:bed",
    "minecraft:bookshelf",
    "minecraft:chiseled_bookshelf",
    "minecraft:barrel",
    "minecraft:stonecutter_block",
    "minecraft:waxed_exposed_copper_golem_statue",
    "minecraft:oxidized_copper_chain",
    "minecraft:weathered_copper_chain",
    "minecraft:exposed_copper_chain",
    "minecraft:mangrove_roots",
    "minecraft:iron_chain",
    "minecraft:blast_furnace",
    "minecraft:flower_pot",
    "minecraft:wall_banner",
    "minecraft:smithing_table",
    "minecraft:composter",
    "minecraft:grindstone",
    "minecraft:netherrack",
    "minecraft:cobblestone",
    "minecraft:mossy_cobblestone",
    "minecraft:dead_horn_coral_block",
    ...getCivilizationVillageBlocks()
  ]);
  return validBlocksCache;
}
function playBlockBreakerSound(id, dimension, location) {
  const now = system36.currentTick;
  const lastSound = blockBreakerSoundCooldowns.get(id) ?? 0;
  const interval = blockBreakerSoundIntervals.get(id) ?? SOUND_COOLDOWN_MIN;
  if (now - lastSound < interval) return;
  safePlaySound(dimension, "mythicus_blp:wood_demolish", location, { volume: 4, pitch: randomPitchRange(0.95, 1.05) });
  blockBreakerSoundCooldowns.set(id, now);
  blockBreakerSoundIntervals.set(id, SOUND_COOLDOWN_MIN + Math.floor(Math.random() * (SOUND_COOLDOWN_MAX - SOUND_COOLDOWN_MIN + 1)));
}
function* civilizationDemolishJob(entityId, dimension, origin) {
  const originX = Math.floor(origin.x);
  const originY = Math.floor(origin.y);
  const originZ = Math.floor(origin.z);
  const villageBlocks = getCivilizationVillageBlocks();
  let removedAny = false;
  for (let x = originX - CIVILIZATION_BLOCK_BREAK_HORIZONTAL_RADIUS; x <= originX + CIVILIZATION_BLOCK_BREAK_HORIZONTAL_RADIUS; x++) {
    for (let y = originY + CIVILIZATION_BLOCK_BREAK_MIN_Y_OFFSET; y <= originY + CIVILIZATION_BLOCK_BREAK_MAX_Y_OFFSET; y++) {
      for (let z = originZ - CIVILIZATION_BLOCK_BREAK_HORIZONTAL_RADIUS; z <= originZ + CIVILIZATION_BLOCK_BREAK_HORIZONTAL_RADIUS; z++) {
        const blockLocation = { x, y, z };
        const block = safeGetBlock(dimension, blockLocation);
        if (!block) continue;
        if (!villageBlocks.has(block.typeId)) continue;
        if (safeSetBlockType(dimension, blockLocation, MinecraftBlockTypes.Air)) {
          removedAny = true;
        }
      }
      yield;
    }
  }
  if (removedAny) {
    playBlockBreakerSound(entityId, dimension, origin);
  }
  activeDemolishJobs.delete(entityId);
}
world45.afterEvents.entitySpawn.subscribe((event) => {
  const entity = event.entity;
  if (!entity.isValid) return;
  if (entity.typeId === BLOCK_BREAKER_ID) {
    blockBreakers.add(entity.id);
  }
});
system36.runInterval(() => {
  if (blockBreakers.size <= 0) return;
  for (const id of blockBreakers) {
    const entity = world45.getEntity(id);
    if (!entity || !entity.isValid) {
      blockBreakers.delete(id);
      blockBreakerSoundCooldowns.delete(id);
      blockBreakerSoundIntervals.delete(id);
      continue;
    }
    const location = entity.location;
    const dimension = entity.dimension;
    const nearbyItems = safeGetEntities(dimension, {
      type: "minecraft:item",
      location,
      maxDistance: RADIUS
    });
    const validBlocks = getValidBlocks();
    for (const itemEntity of nearbyItems) {
      if (!itemEntity.isValid) continue;
      const itemComp = itemEntity.getComponent(EntityItemComponent2.componentId);
      if (!itemComp) continue;
      const itemStack = itemComp.itemStack;
      if (!itemStack) continue;
      const typeId = itemStack.typeId;
      if (validBlocks.has(typeId)) {
        playBlockBreakerSound(id, itemEntity.dimension, itemEntity.location);
        itemEntity.remove();
      }
    }
    if (entity.hasTag(TAG_CIVILIZATION_BLOCK_BREAKER) && !activeDemolishJobs.has(id)) {
      activeDemolishJobs.add(id);
      system36.runJob(civilizationDemolishJob(id, dimension, location));
    }
    const mountedHarpoons = safeGetEntities(dimension, {
      type: ENTITY_MOUNTED_HARPOON,
      location,
      maxDistance: RADIUS
    });
    for (const harpoon of mountedHarpoons) {
      if (!harpoon.isValid) continue;
      harpoon.remove();
    }
    const villagers = safeGetEntities(dimension, {
      families: ["villager"],
      location,
      maxDistance: RADIUS
    });
    if (villagers.length <= 0) continue;
    for (const villagerEntity of villagers) {
      if (!villagerEntity.isValid) continue;
      villagerEntity.remove();
    }
  }
}, 10);

// data/modules/mobs/deep_sea/depth_config.ts
var DEEP_SEA_SINK_CHECK_INTERVAL = 5;
var DEEP_SEA_SINK_CONFIGS = [
  {
    typeId: "mythicus_blp:anglerfish",
    tag: "mythicus_blp.surface_sink.anglerfish",
    startY: 20,
    stopY: -50,
    startEvent: "mythicus_blp:start_surface_sink",
    stopEvent: "mythicus_blp:stop_surface_sink",
    tracksTarget: true
  },
  {
    typeId: "mythicus_blp:deep_sea_dolphin",
    tag: "mythicus_blp.surface_sink.dolphin",
    startY: 20,
    stopY: -50,
    startEvent: "mythicus_blp:start_surface_sink",
    stopEvent: "mythicus_blp:stop_surface_sink",
    tracksTarget: true
  },
  {
    typeId: "mythicus_blp:deep_sea_nautilus",
    tag: "mythicus_blp.surface_sink.nautilus",
    startY: 20,
    stopY: -50,
    startEvent: "mythicus_blp:start_surface_sink",
    stopEvent: "mythicus_blp:stop_surface_sink",
    tracksTarget: true
  },
  {
    typeId: "mythicus_blp:deep_sea_pufferfish",
    tag: "mythicus_blp.surface_sink.pufferfish",
    startY: 20,
    stopY: -50,
    startEvent: "mythicus_blp:start_surface_sink",
    stopEvent: "mythicus_blp:stop_surface_sink",
    tracksTarget: true
  },
  {
    typeId: "mythicus_blp:deep_sea_salmon",
    tag: "mythicus_blp.surface_sink.salmon",
    startY: 20,
    stopY: -50,
    startEvent: "mythicus_blp:start_surface_sink",
    stopEvent: "mythicus_blp:stop_surface_sink",
    tracksTarget: true
  },
  {
    typeId: "mythicus_blp:deep_sea_squid",
    tag: "mythicus_blp.surface_sink.squid",
    startY: 20,
    stopY: -50,
    startEvent: "mythicus_blp:start_surface_sink",
    stopEvent: "mythicus_blp:stop_surface_sink"
  },
  {
    typeId: "mythicus_blp:deep_sea_turtle",
    tag: "mythicus_blp.surface_sink.turtle",
    startY: 20,
    stopY: -50,
    startEvent: "mythicus_blp:start_surface_sink",
    stopEvent: "mythicus_blp:stop_surface_sink",
    canSink: (entity) => entity.getProperty("mythicus_blp:is_crab_form") !== true
  }
];

// data/modules/mobs/deep_sea/depth_controller.ts
import { system as system37 } from "@minecraft/server";
var skipNextSink = /* @__PURE__ */ new Map();
var DeepSeaCreatureDepthController = class {
  static initialize() {
    system37.runInterval(() => {
      const overworld = getDimension("overworld");
      for (const config of DEEP_SEA_SINK_CONFIGS) {
        for (const entity of overworld.getEntities({ type: config.typeId })) {
          this.updateEntity(entity, config);
        }
      }
    }, DEEP_SEA_SINK_CHECK_INTERVAL);
  }
  static updateEntity(entity, config) {
    if (!entity.isValid) return;
    const isSinking = entity.hasTag(config.tag);
    const hasTarget = config.tracksTarget && entity.getProperty("mythicus_blp:has_target") === true;
    const canSink = !hasTarget && (config.canSink?.(entity) ?? true);
    const id = entity.id;
    if (entity.isInWater) {
      skipNextSink.delete(id);
    }
    const shouldStop = isSinking && !entity.isInWater || isSinking && !canSink || isSinking && entity.location.y <= config.stopY;
    if (shouldStop) {
      entity.triggerEvent(config.stopEvent);
      entity.removeTag(config.tag);
      skipNextSink.set(id, true);
      return;
    }
    if (entity.isInWater && canSink && !skipNextSink.get(id)) {
      if (entity.location.y > config.startY) {
        entity.triggerEvent(config.startEvent);
        entity.addTag(config.tag);
      }
    }
  }
};

// data/modules/mobs/deep_sea/flop_config.ts
var FLOP_CHECK_INTERVAL = 2;
var FLOP_TUNINGS = [
  {
    typeId: "mythicus_blp:anglerfish",
    hopY: 0.3,
    hopXZ: 0.45,
    chancePerTick: 1,
    landSoundId: "mob.fish.flop",
    landSoundPitch: 0.75,
    landSoundVolume: 0.85
  },
  {
    typeId: "mythicus_blp:deep_sea_salmon",
    hopY: 0.35,
    hopXZ: 0.55,
    chancePerTick: 1,
    landSoundId: "mob.fish.flop",
    landSoundPitch: 0.95,
    landSoundVolume: 0.8
  },
  {
    typeId: "mythicus_blp:deep_sea_pufferfish",
    hopY: 0.28,
    hopXZ: 0.35,
    chancePerTick: 1,
    landSoundId: "mob.fish.flop",
    landSoundPitch: 0.85,
    landSoundVolume: 0.8
  },
  {
    typeId: "mythicus_blp:deep_sea_nautilus",
    hopY: 0.2,
    hopXZ: 0.2,
    chancePerTick: 0.8,
    landSoundId: "mob.fish.flop",
    landSoundPitch: 0.55,
    landSoundVolume: 0.85
  },
  {
    typeId: "mythicus_blp:deep_sea_dolphin",
    hopY: 0.32,
    hopXZ: 0.5,
    chancePerTick: 1,
    landSoundId: "mob.fish.flop",
    landSoundPitch: 0.65,
    landSoundVolume: 0.9
  }
];

// data/modules/mobs/deep_sea/flop_controller.ts
import { system as system38 } from "@minecraft/server";
var wasOnGround = /* @__PURE__ */ new Map();
var DeepSeaCreatureFlopController = class {
  static initialize() {
    system38.runInterval(() => {
      const overworld = getDimension("overworld");
      const seenIds = /* @__PURE__ */ new Set();
      for (const tuning of FLOP_TUNINGS) {
        for (const entity of overworld.getEntities({ type: tuning.typeId })) {
          if (!entity.isValid) continue;
          seenIds.add(entity.id);
          this.update(entity, tuning);
        }
      }
      for (const id of wasOnGround.keys()) {
        if (!seenIds.has(id)) wasOnGround.delete(id);
      }
    }, FLOP_CHECK_INTERVAL);
  }
  static update(entity, tuning) {
    const onGround = entity.isOnGround;
    const inWater = entity.isInWater;
    const id = entity.id;
    const prevOnGround = wasOnGround.get(id) ?? true;
    if (!inWater && onGround && !prevOnGround) {
      safePlaySound(entity.dimension, tuning.landSoundId, entity.location, {
        pitch: tuning.landSoundPitch,
        volume: tuning.landSoundVolume
      });
    }
    wasOnGround.set(id, onGround);
    if (inWater) return;
    if (!onGround) return;
    if (Math.random() > tuning.chancePerTick) return;
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * tuning.hopXZ;
    const z = Math.sin(angle) * tuning.hopXZ;
    entity.clearVelocity();
    entity.applyImpulse({ x, y: tuning.hopY, z });
  }
};

// data/modules/mobs/prismarine_golem_laser.ts
import { EntityDamageCause, EntityHealthComponent as EntityHealthComponent7, GameMode as GameMode6, system as system39, world as world46 } from "@minecraft/server";
var CHARGE_TICKS = 40;
var LASER_TICKS = 100;
var DAMAGE_INTERVAL = 10;
var DAMAGE_AMOUNT = 2;
var BEAM_STEPS = 40;
var BEAM_LENGTH = 20;
var BEAM_HIT_RADIUS = 1.5;
var BEAM_WOBBLE = 0.05;
var TARGET_RANGE = 20;
var MELEE_LINE_OF_SIGHT_SIDE_OFFSET = 0.18;
var LINE_OF_SIGHT_EPSILON = 0.05;
var PARTICLE_BEAM = "mythicus_blp:prismarine_laser";
var HOSTILE_WATER_TARGETS = /* @__PURE__ */ new Set([
  "minecraft:drowned",
  "minecraft:squid",
  "mythicus_blp:anglerfish",
  "mythicus_blp:deep_sea_drowned",
  "mythicus_blp:deep_sea_nautilus"
]);
var BEAM_DAMAGE_EXCLUDED_TYPES = /* @__PURE__ */ new Set([
  "minecraft:item",
  "minecraft:xp_orb",
  "minecraft:arrow",
  "minecraft:trident",
  "minecraft:fishing_hook",
  "minecraft:chest_boat",
  "minecraft:boat",
  "minecraft:minecart",
  "minecraft:tnt_minecart",
  "minecraft:hopper_minecart",
  "minecraft:chest_minecart",
  "minecraft:command_block_minecart",
  "minecraft:spawner_minecart"
]);
var LEFT_FIST_OFFSET = { x: 0.906, y: 1.65, z: -1.2 };
var RIGHT_FIST_OFFSET = { x: -0.906, y: 1.65, z: -1.2 };
var PrismarineGolemLaser = class {
  static _activeGolems = /* @__PURE__ */ new Map();
  static initialize() {
    system39.runInterval(() => {
      this.tick();
    }, 2);
    world46.beforeEvents.entityHurt.subscribe((event) => {
      const golem = event.damageSource.damagingEntity;
      if (!golem?.isValid || golem.typeId !== ENTITY_PRISMARINE_GOLEM) return;
      if (!event.hurtEntity.isValid) return;
      const mode = golem.getProperty("mythicus_blp:attack_mode");
      if (mode !== "melee") return;
      if (!this.hasMeleeLineOfSight(golem, event.hurtEntity)) {
        event.cancel = true;
      }
    }, { allowedDamageCauses: [EntityDamageCause.entityAttack] });
    world46.afterEvents.entityHitEntity.subscribe((event) => {
      if (event.damagingEntity.typeId !== ENTITY_PRISMARINE_GOLEM) return;
      if (!event.hitEntity.isValid) return;
      const mode = event.damagingEntity.getProperty("mythicus_blp:attack_mode");
      if (mode !== "melee") return;
      if (!this.hasMeleeLineOfSight(event.damagingEntity, event.hitEntity)) return;
      const dx = event.hitEntity.location.x - event.damagingEntity.location.x;
      const dz = event.hitEntity.location.z - event.damagingEntity.location.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      const nx = dist > 0 ? dx / dist : 0;
      const nz = dist > 0 ? dz / dist : 0;
      event.hitEntity.applyKnockback({ x: nx * 1.5, z: nz * 1.5 }, 0.8);
    });
  }
  static tick() {
    for (const dim of [getDimension("overworld"), getDimension("the_end")]) {
      const golems = dim.getEntities({ type: ENTITY_PRISMARINE_GOLEM });
      for (const golem of golems) {
        if (!golem.isValid) continue;
        this.processGolem(golem);
      }
    }
  }
  static processGolem(golem) {
    const mode = golem.getProperty("mythicus_blp:attack_mode");
    if (mode === "none") {
      this._activeGolems.delete(golem.id);
      return;
    }
    const target = this.findNearestTarget(golem);
    if (!target) {
      this._activeGolems.delete(golem.id);
      golem.triggerEvent("mythicus_blp:stop_attack_cycle");
      return;
    }
    if (mode !== "laser") {
      this._activeGolems.delete(golem.id);
      return;
    }
    let state = this._activeGolems.get(golem.id);
    if (!state || state.targetId !== target.id) {
      state = { startTick: system39.currentTick, targetId: target.id };
      this._activeGolems.set(golem.id, state);
    }
    const elapsed = system39.currentTick - state.startTick;
    if (elapsed < CHARGE_TICKS) return;
    const isActive = elapsed < CHARGE_TICKS + LASER_TICKS;
    if (!isActive) return;
    const loc = golem.location;
    const headPos = golem.getHeadLocation();
    const dx = target.location.x - headPos.x;
    const dy = target.location.y + 0.9 - headPos.y;
    const dz = target.location.z - headPos.z;
    const horizontalDist = Math.sqrt(dx * dx + dz * dz);
    const pitch = Math.atan2(dy, Math.max(horizontalDist, 0.1));
    const targetYawDeg = Math.atan2(-dx, dz) * (180 / Math.PI);
    const rotation = golem.getRotation();
    golem.setRotation({ x: rotation.x, y: targetYawDeg });
    const yawRad = targetYawDeg * (Math.PI / 180);
    const cosPitch = Math.cos(pitch);
    const forward = {
      x: -Math.sin(yawRad) * cosPitch,
      y: Math.sin(pitch),
      z: Math.cos(yawRad) * cosPitch
    };
    const leftFist = this.getFistWorldPos(loc, LEFT_FIST_OFFSET, yawRad);
    const rightFist = this.getFistWorldPos(loc, RIGHT_FIST_OFFSET, yawRad);
    const leftBeamDistance = this.getClearBeamDistance(golem.dimension, leftFist, forward, BEAM_LENGTH);
    const rightBeamDistance = this.getClearBeamDistance(golem.dimension, rightFist, forward, BEAM_LENGTH);
    const leftEnd = this.pointAlongRay(leftFist, forward, leftBeamDistance);
    const rightEnd = this.pointAlongRay(rightFist, forward, rightBeamDistance);
    this.spawnBeamLine(golem.dimension, leftFist, leftEnd);
    this.spawnBeamLine(golem.dimension, rightFist, rightEnd);
    if ((elapsed - CHARGE_TICKS) % DAMAGE_INTERVAL === 0) {
      const centerFist = {
        x: (leftFist.x + rightFist.x) * 0.5,
        y: (leftFist.y + rightFist.y) * 0.5,
        z: (leftFist.z + rightFist.z) * 0.5
      };
      this.damageEntitiesOnBeams(golem, [
        { origin: leftFist },
        { origin: rightFist },
        { origin: centerFist }
      ], forward);
    }
  }
  static getFistWorldPos(loc, offset, yawRad) {
    const cosYaw = Math.cos(yawRad);
    const sinYaw = Math.sin(yawRad);
    return {
      x: loc.x + offset.x * cosYaw - offset.z * sinYaw,
      y: loc.y + offset.y,
      z: loc.z + offset.x * sinYaw + offset.z * cosYaw
    };
  }
  static hasMeleeLineOfSight(golem, target) {
    try {
      if (!golem.isValid || !target.isValid) return false;
      if (golem.dimension.id !== target.dimension.id) return false;
      const golemLoc = golem.location;
      const targetLoc = target.location;
      const origins = [
        golem.getHeadLocation(),
        { x: golemLoc.x, y: golemLoc.y + 1.4, z: golemLoc.z }
      ];
      const targetPoints = [
        { x: targetLoc.x, y: targetLoc.y + 0.9, z: targetLoc.z },
        target.getHeadLocation()
      ];
      return origins.some((origin) => targetPoints.some((targetPoint) => this.isMeleeCorridorClear(golem.dimension, origin, targetPoint)));
    } catch {
      return false;
    }
  }
  static isMeleeCorridorClear(dim, from, to) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const horizontalDist = Math.sqrt(dx * dx + dz * dz);
    if (horizontalDist <= 1e-3) return this.isBlockRayClear(dim, from, to);
    const sideOffset = {
      x: -dz / horizontalDist * MELEE_LINE_OF_SIGHT_SIDE_OFFSET,
      y: 0,
      z: dx / horizontalDist * MELEE_LINE_OF_SIGHT_SIDE_OFFSET
    };
    const offsets = [
      { x: 0, y: 0, z: 0 },
      sideOffset,
      { x: -sideOffset.x, y: 0, z: -sideOffset.z }
    ];
    return offsets.every(
      (offset) => this.isBlockRayClear(
        dim,
        { x: from.x + offset.x, y: from.y, z: from.z + offset.z },
        { x: to.x + offset.x, y: to.y, z: to.z + offset.z }
      )
    );
  }
  static isBlockRayClear(dim, from, to) {
    const direction = {
      x: to.x - from.x,
      y: to.y - from.y,
      z: to.z - from.z
    };
    const distance = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);
    const maxDistance = distance - LINE_OF_SIGHT_EPSILON;
    if (maxDistance <= 0) return true;
    try {
      const hit = safeGetBlockFromRay(dim, from, {
        x: direction.x / distance,
        y: direction.y / distance,
        z: direction.z / distance
      }, {
        includeLiquidBlocks: false,
        includePassableBlocks: false,
        maxDistance
      });
      return hit === void 0;
    } catch {
      return false;
    }
  }
  static pointAlongRay(from, direction, distance) {
    return {
      x: from.x + direction.x * distance,
      y: from.y + direction.y * distance,
      z: from.z + direction.z * distance
    };
  }
  static getClearBeamDistance(dim, from, direction, maxDistance) {
    try {
      const hit = safeGetBlockFromRay(dim, from, direction, {
        includeLiquidBlocks: false,
        includePassableBlocks: false,
        maxDistance
      });
      if (!hit) return maxDistance;
      const hitLocation = {
        x: hit.block.location.x + hit.faceLocation.x,
        y: hit.block.location.y + hit.faceLocation.y,
        z: hit.block.location.z + hit.faceLocation.z
      };
      const dx = hitLocation.x - from.x;
      const dy = hitLocation.y - from.y;
      const dz = hitLocation.z - from.z;
      const hitDistance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      return Math.max(0, Math.min(maxDistance, hitDistance - LINE_OF_SIGHT_EPSILON));
    } catch {
      return 0;
    }
  }
  static spawnBeamLine(dim, from, to) {
    for (let i = 0; i <= BEAM_STEPS; i++) {
      const t = i / BEAM_STEPS;
      const wobble = t * BEAM_WOBBLE;
      safeSpawnParticle(dim, PARTICLE_BEAM, {
        x: from.x + (to.x - from.x) * t + (Math.random() - 0.5) * wobble,
        y: from.y + (to.y - from.y) * t + (Math.random() - 0.5) * wobble,
        z: from.z + (to.z - from.z) * t + (Math.random() - 0.5) * wobble
      });
    }
  }
  static damageEntitiesOnBeams(golem, beams, forward) {
    const dim = golem.dimension;
    const candidates = safeGetEntities(dim, {
      location: golem.location,
      maxDistance: BEAM_LENGTH + BEAM_HIT_RADIUS + 2,
      excludeTypes: [ENTITY_PRISMARINE_GOLEM]
    });
    for (const entity of candidates) {
      if (!entity.isValid) continue;
      if (!this.shouldDamageEntityOnBeam(golem, entity)) continue;
      const hit = this.findBeamHit(golem.dimension, entity, beams, forward);
      if (!hit) continue;
      entity.applyDamage(DAMAGE_AMOUNT, { cause: EntityDamageCause.magic });
    }
  }
  static findBeamHit(dim, entity, beams, forward) {
    const points = this.getEntityDamageSamplePoints(entity);
    for (const beam of beams) {
      for (const point of points) {
        const toPoint = {
          x: point.x - beam.origin.x,
          y: point.y - beam.origin.y,
          z: point.z - beam.origin.z
        };
        const dot = toPoint.x * forward.x + toPoint.y * forward.y + toPoint.z * forward.z;
        if (dot < 0 || dot > BEAM_LENGTH) continue;
        const projX = beam.origin.x + forward.x * dot;
        const projY = beam.origin.y + forward.y * dot;
        const projZ = beam.origin.z + forward.z * dot;
        const distSq2 = (point.x - projX) * (point.x - projX) + (point.y - projY) * (point.y - projY) + (point.z - projZ) * (point.z - projZ);
        if (distSq2 > BEAM_HIT_RADIUS * BEAM_HIT_RADIUS) continue;
        if (!this.isBlockRayClear(dim, beam.origin, point)) continue;
        return { origin: beam.origin, point };
      }
    }
    return void 0;
  }
  static getEntityDamageSamplePoints(entity) {
    const loc = entity.location;
    const points = [
      { x: loc.x, y: loc.y + 0.35, z: loc.z },
      { x: loc.x, y: loc.y + 0.9, z: loc.z },
      { x: loc.x, y: loc.y + 1.45, z: loc.z }
    ];
    try {
      points.push(entity.getHeadLocation());
    } catch {
    }
    return points;
  }
  static findNearestTarget(golem) {
    const loc = golem.location;
    const dim = golem.dimension;
    const candidates = safeGetEntities(dim, {
      location: loc,
      maxDistance: TARGET_RANGE,
      excludeTypes: [ENTITY_PRISMARINE_GOLEM]
    });
    let nearest;
    let nearestDist = Infinity;
    for (const entity of candidates) {
      if (!entity.isValid) continue;
      if (!this.isValidLaserTarget(entity)) continue;
      const dx = entity.location.x - loc.x;
      const dy = entity.location.y - loc.y;
      const dz = entity.location.z - loc.z;
      const dist = dx * dx + dy * dy + dz * dz;
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = entity;
      }
    }
    return nearest;
  }
  static isValidLaserTarget(entity) {
    if (entity.typeId === MinecraftEntityTypes.Player) {
      const player = entity;
      if (player.getGameMode() === GameMode6.Creative) return false;
      return true;
    }
    if (HOSTILE_WATER_TARGETS.has(entity.typeId)) return true;
    return false;
  }
  static shouldDamageEntityOnBeam(golem, entity) {
    if (entity.id === golem.id) return false;
    if (entity.typeId === ENTITY_PRISMARINE_GOLEM) return false;
    if (entity.typeId === ENTITY_HARPOON_PROJECTILE) return false;
    if (BEAM_DAMAGE_EXCLUDED_TYPES.has(entity.typeId)) return false;
    const health = entity.getComponent(EntityHealthComponent7.componentId);
    if (!health) return false;
    return true;
  }
};

// data/modules/mounted_harpoon/mounted_harpoon.ts
import {
  ButtonState,
  EntityAttachPoint,
  EntityComponentTypes as EntityComponentTypes6,
  EquipmentSlot as EquipmentSlot5,
  InputButton,
  InputPermissionCategory,
  Player as Player36,
  system as system42,
  world as world49
} from "@minecraft/server";

// data/lib/charge_bar.ts
import { system as system40 } from "@minecraft/server";
var CHARGE_BAR_LENGTH = 12;
var COOLDOWN_BAR_LENGTH = 8;
var CHARGE_BAR_FILLED = "\u2588";
var CHARGE_BAR_EMPTY = "\u2591";
function calculateChargePercent(startTick, config) {
  const elapsed = system40.currentTick - startTick;
  return Math.min(1, Math.max(0, (elapsed - config.minChargeTicks) / (config.maxChargeTicks - config.minChargeTicks)));
}
function displayChargeBar(player, chargePercent, elapsedTicks, minChargeTicks) {
  const filledCount = Math.floor(chargePercent * CHARGE_BAR_LENGTH);
  if (elapsedTicks < minChargeTicks) {
    player.onScreenDisplay.setActionBar({
      rawtext: [
        { text: "\xA78[" },
        { text: "\xA77" + CHARGE_BAR_EMPTY.repeat(CHARGE_BAR_LENGTH) },
        { text: "\xA78]" }
      ]
    });
    return;
  }
  let coloredBar = "";
  for (let i = 0; i < CHARGE_BAR_LENGTH; i++) {
    const segmentPercent = i / CHARGE_BAR_LENGTH;
    let color = "\xA7c";
    if (segmentPercent < 0.25) {
      color = "\xA7a";
    } else if (segmentPercent < 0.5) {
      color = "\xA7e";
    } else if (segmentPercent < 0.75) {
      color = "\xA76";
    }
    coloredBar += i < filledCount ? color + CHARGE_BAR_FILLED : "\xA77" + CHARGE_BAR_EMPTY;
  }
  player.onScreenDisplay.setActionBar({
    rawtext: [
      { text: "\xA78[" },
      { text: coloredBar },
      { text: "\xA78]" }
    ]
  });
}
function displayCooldownBar(player, percent) {
  if (!player?.isValid) return;
  const clamped = Math.min(1, Math.max(0, percent));
  const filledCount = Math.floor(clamped * COOLDOWN_BAR_LENGTH);
  let bar = "";
  for (let i = 0; i < COOLDOWN_BAR_LENGTH; i++) {
    bar += i < filledCount ? "\xA7b" + CHARGE_BAR_FILLED : "\xA77" + CHARGE_BAR_EMPTY;
  }
  player.onScreenDisplay.setActionBar({
    rawtext: [
      { text: "\xA78[" },
      { text: bar },
      { text: "\xA78]" }
    ]
  });
}
function clearActionBar(player) {
  if (!player?.isValid) return;
  player.onScreenDisplay.setActionBar("");
}

// data/modules/weapons/harpoon.ts
import {
  EntityComponentTypes as EntityComponentTypes5,
  EquipmentSlot as EquipmentSlot4,
  Player as Player35,
  system as system41,
  world as world48
} from "@minecraft/server";

// data/modules/weapons/harpoon_homing.ts
import { EntityHealthComponent as EntityHealthComponent8, EntityProjectileComponent as EntityProjectileComponent2, world as world47 } from "@minecraft/server";
var active = /* @__PURE__ */ new Map();
var MIN_SPEED_SQ = 0.05;
var MIN_DESCENT_SPEED = -0.02;
var TERMINAL_GUIDANCE_RANGE = 2;
var TERMINAL_SPEED_FLOOR = 0.25;
var LAND_PARAMS = {
  acquireRange: 5.5,
  minDistance: 1,
  launchConeAngleCos: Math.cos(18 * Math.PI / 180),
  minFlightTicks: 3,
  minForwardDot: 0,
  turnRate: 0.25,
  assistSpeedMultiplier: 0.45,
  enforceDescent: true,
  targetLossRange: 8
};
var UNDERWATER_PARAMS = {
  acquireRange: 8,
  minDistance: 1,
  launchConeAngleCos: Math.cos(28 * Math.PI / 180),
  minFlightTicks: 2,
  minForwardDot: -0.1,
  turnRate: 0.3,
  assistSpeedMultiplier: 0.65,
  enforceDescent: false,
  targetLossRange: 12
};
function normalizeVector2(vector) {
  const magnitude = Math.hypot(vector.x, vector.y, vector.z);
  if (magnitude === 0) {
    return { x: 0, y: 0, z: 0 };
  }
  return {
    x: vector.x / magnitude,
    y: vector.y / magnitude,
    z: vector.z / magnitude
  };
}
function isUnderwater(projectile) {
  const block = safeGetBlock(projectile.dimension, projectile.location);
  if (!block) return false;
  return block.isLiquid;
}
function acquireTarget(projectile, data, params, fwdX, fwdY, fwdZ) {
  const nearby = safeGetEntities(projectile.dimension, {
    location: projectile.location,
    maxDistance: params.acquireRange,
    excludeTypes: [
      "minecraft:item",
      "minecraft:xp_orb",
      ENTITY_HARPOON_PROJECTILE,
      ENTITY_MOUNTED_HARPOON_PROJECTILE
    ],
    excludeFamilies: ["inanimate"]
  });
  let bestTarget;
  let bestScore = -Infinity;
  for (const entity of nearby) {
    if (!entity?.isValid) continue;
    if (entity.id === projectile.id) continue;
    if (entity.getComponent(EntityProjectileComponent2.componentId)) continue;
    if (!entity.getComponent(EntityHealthComponent8.componentId)) continue;
    const dx = entity.location.x - projectile.location.x;
    const dy = entity.location.y + 1 - projectile.location.y;
    const dz = entity.location.z - projectile.location.z;
    const dist = Math.sqrt(dx ** 2 + dy ** 2 + dz ** 2);
    if (dist < params.minDistance || dist > params.acquireRange) continue;
    const forwardDot = fwdX * (dx / dist) + fwdY * (dy / dist) + fwdZ * (dz / dist);
    if (forwardDot <= params.minForwardDot) continue;
    const aimDx = entity.location.x - data.origin.x;
    const aimDy = entity.location.y + 1 - data.origin.y;
    const aimDz = entity.location.z - data.origin.z;
    const aimDist = Math.sqrt(aimDx ** 2 + aimDy ** 2 + aimDz ** 2);
    if (aimDist === 0) continue;
    const aimDot = data.launchDirection.x * (aimDx / aimDist) + data.launchDirection.y * (aimDy / aimDist) + data.launchDirection.z * (aimDz / aimDist);
    if (aimDot < params.launchConeAngleCos) continue;
    const score = aimDot * 2 + forwardDot - dist / params.acquireRange;
    if (score > bestScore) {
      bestScore = score;
      bestTarget = entity;
    }
  }
  return bestTarget;
}
function resolveLockedTarget(projectile, data, params) {
  if (!data.lockedTargetId) return void 0;
  const target = world47.getEntity(data.lockedTargetId);
  if (!target?.isValid) return void 0;
  if (target.dimension.id !== projectile.dimension.id) return void 0;
  const dx = target.location.x - projectile.location.x;
  const dy = target.location.y - projectile.location.y;
  const dz = target.location.z - projectile.location.z;
  const distSq2 = dx ** 2 + dy ** 2 + dz ** 2;
  if (distSq2 > params.targetLossRange ** 2) return void 0;
  return target;
}
function registerHomingProjectile(projectile, speed, launchDirection, origin) {
  if (!projectile?.isValid) return;
  active.set(projectile.id, {
    age: 0,
    entityId: projectile.id,
    launchDirection: normalizeVector2(launchDirection),
    launchSpeed: speed,
    origin: { x: origin.x, y: origin.y, z: origin.z }
  });
}
function tickHomingProjectiles() {
  if (active.size === 0) return;
  for (const [id, data] of active) {
    const projectile = world47.getEntity(id);
    if (!projectile?.isValid) {
      active.delete(id);
      continue;
    }
    data.age += 1;
    const velocity = projectile.getVelocity();
    const speedSq = velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2;
    if (speedSq < MIN_SPEED_SQ) {
      active.delete(id);
      continue;
    }
    const params = isUnderwater(projectile) ? UNDERWATER_PARAMS : LAND_PARAMS;
    if (data.age < params.minFlightTicks) continue;
    if (params.enforceDescent && velocity.y > MIN_DESCENT_SPEED) continue;
    const speed = Math.sqrt(speedSq);
    const fwdX = velocity.x / speed;
    const fwdY = velocity.y / speed;
    const fwdZ = velocity.z / speed;
    let target = resolveLockedTarget(projectile, data, params);
    if (!target) {
      target = acquireTarget(projectile, data, params, fwdX, fwdY, fwdZ);
      if (target) data.lockedTargetId = target.id;
    }
    if (!target) continue;
    const dx = target.location.x - projectile.location.x;
    const dy = target.location.y + 1 - projectile.location.y;
    const dz = target.location.z - projectile.location.z;
    const dist = Math.sqrt(dx ** 2 + dy ** 2 + dz ** 2);
    if (dist === 0) continue;
    const toX = dx / dist;
    const toY = dy / dist;
    const toZ = dz / dist;
    const newDirX = fwdX + (toX - fwdX) * params.turnRate;
    const newDirY = fwdY + (toY - fwdY) * params.turnRate;
    const newDirZ = fwdZ + (toZ - fwdZ) * params.turnRate;
    const newDirMag = Math.sqrt(newDirX ** 2 + newDirY ** 2 + newDirZ ** 2);
    if (newDirMag === 0) continue;
    const proximityScale = dist < TERMINAL_GUIDANCE_RANGE ? TERMINAL_SPEED_FLOOR + (1 - TERMINAL_SPEED_FLOOR) * (dist / TERMINAL_GUIDANCE_RANGE) : 1;
    const steerStrength = speed * params.assistSpeedMultiplier * proximityScale;
    projectile.applyImpulse({
      x: (newDirX / newDirMag - fwdX) * steerStrength,
      y: (newDirY / newDirMag - fwdY) * steerStrength,
      z: (newDirZ / newDirMag - fwdZ) * steerStrength
    });
  }
}
function unregisterHomingProjectile(projectileId) {
  active.delete(projectileId);
}

// data/modules/weapons/harpoon.ts
var PICKUP_RADIUS = 1.25;
var PICKUP_INTERVAL = 4;
var CHARGE_CONFIG = {
  minChargeTicks: 4,
  maxChargeTicks: 20,
  soundInterval: 5
};
var MIN_LAUNCH_POWER = 1.5;
var MAX_LAUNCH_POWER = 3.15;
var MIN_FIRE_CHARGE_PERCENT = 1 / 12;
var HARPOON_SPAWN_FORWARD_OFFSET = 1.8;
var HARPOON_SPAWN_RIGHT_OFFSET = 0.23;
var HARPOON_SPAWN_DOWN_OFFSET = 0.1;
var HARPOON_HIT_DAMAGE = 10;
var HARPOON_KNOCKBACK_FORCE = 0.6;
var HARPOON_KNOCKBACK_VERTICAL = 0.35;
var HARPOON_PIERCE_LIMIT = 1;
var HARPOON_MAX_LIFETIME_TICKS = 600;
var recoverableHarpoons = /* @__PURE__ */ new Map();
var harpoonHits = /* @__PURE__ */ new Map();
var harpoonSpawnTick = /* @__PURE__ */ new Map();
var activeCharges = /* @__PURE__ */ new Map();
var initialized = false;
function registerRecoverableHarpoon(projectile) {
  recoverableHarpoons.set(projectile.id, projectile);
}
function unregisterRecoverableHarpoon(projectileId) {
  recoverableHarpoons.delete(projectileId);
}
function isHarpoonItem(typeId) {
  return typeId === ITEM_HARPOON;
}
function hasHarpoonAmmo(player) {
  if (isCreative(player)) return true;
  const equippable = player.getComponent(EntityComponentTypes5.Equippable);
  const offhand = equippable?.getEquipment(EquipmentSlot4.Offhand);
  if (offhand?.typeId === ITEM_HARPOON_AMMO) return true;
  const inventory = player.getComponent(EntityComponentTypes5.Inventory);
  const container = inventory?.container;
  if (!container) return false;
  for (let slot = 0; slot < container.size; slot++) {
    const item = container.getItem(slot);
    if (item?.typeId === ITEM_HARPOON_AMMO) return true;
  }
  return false;
}
function cancelCharging(player) {
  const charge = activeCharges.get(player.id);
  if (!charge) return;
  system41.clearRun(charge.intervalId);
  activeCharges.delete(player.id);
}
function calculateHarpoonPower(chargePercent) {
  const curvedCharge = chargePercent * chargePercent * chargePercent;
  return MIN_LAUNCH_POWER + (MAX_LAUNCH_POWER - MIN_LAUNCH_POWER) * curvedCharge;
}
function startCharging(player) {
  cancelCharging(player);
  const startTick = system41.currentTick;
  player.playSound("crossbow.loading.start");
  player.playAnimation("animation.mythicus_blp.player.harpoon.aim", {
    stopExpression: `!q.is_using_item || !q.is_item_name_any('slot.weapon.mainhand', '${ITEM_HARPOON}')`,
    controller: "animation_controller.mythicus_blp.harpoon_aim"
  });
  const intervalId = system41.runInterval(() => {
    if (!player.isValid) {
      cancelCharging(player);
      return;
    }
    const charge = activeCharges.get(player.id);
    if (!charge) return;
    const elapsedTicks = system41.currentTick - startTick;
    const chargePercent = calculateChargePercent(startTick, CHARGE_CONFIG);
    displayChargeBar(player, chargePercent, elapsedTicks, CHARGE_CONFIG.minChargeTicks);
    if (chargePercent >= 1 && !charge.fullyCharged) {
      player.playSound("crossbow.loading.end");
      charge.fullyCharged = true;
    }
    if (!charge.fullyCharged && system41.currentTick - charge.soundTick >= CHARGE_CONFIG.soundInterval) {
      player.playSound("crossbow.loading.middle", { pitch: 0.8 + chargePercent * 0.4 });
      charge.soundTick = system41.currentTick;
    }
  }, 2);
  activeCharges.set(player.id, {
    startTick,
    intervalId,
    soundTick: startTick,
    fullyCharged: false
  });
}
function fireHarpoon(player, elapsedTicks) {
  cancelCharging(player);
  if (elapsedTicks < CHARGE_CONFIG.minChargeTicks) return;
  const chargePercent = Math.min(
    1,
    Math.max(0, (elapsedTicks - CHARGE_CONFIG.minChargeTicks) / (CHARGE_CONFIG.maxChargeTicks - CHARGE_CONFIG.minChargeTicks))
  );
  if (chargePercent < MIN_FIRE_CHARGE_PERCENT) return;
  if (!consumeItem(player, ITEM_HARPOON_AMMO)) {
    player.playSound("note.bass", { pitch: 1.5, volume: 0.5 });
    return;
  }
  const launchPower = calculateHarpoonPower(chargePercent);
  system41.run(() => {
    if (!player.isValid) return;
    const viewDirection = player.getViewDirection();
    const headLocation = player.getHeadLocation();
    const yawRad = player.getRotation().y * Math.PI / 180;
    const rightX = -Math.cos(yawRad);
    const rightZ = -Math.sin(yawRad);
    const spawnLocation = {
      x: headLocation.x + viewDirection.x * HARPOON_SPAWN_FORWARD_OFFSET + rightX * HARPOON_SPAWN_RIGHT_OFFSET,
      y: headLocation.y + viewDirection.y * HARPOON_SPAWN_FORWARD_OFFSET - HARPOON_SPAWN_DOWN_OFFSET,
      z: headLocation.z + viewDirection.z * HARPOON_SPAWN_FORWARD_OFFSET + rightZ * HARPOON_SPAWN_RIGHT_OFFSET
    };
    const initialVelocity = {
      x: viewDirection.x * launchPower,
      y: viewDirection.y * launchPower,
      z: viewDirection.z * launchPower
    };
    const projectile = shootProjectile(player, ENTITY_HARPOON_PROJECTILE, {
      direction: viewDirection,
      location: spawnLocation,
      power: launchPower
    });
    if (!projectile) return;
    registerHomingProjectile(projectile, launchPower, viewDirection, spawnLocation);
    projectile.clearVelocity();
    projectile.applyImpulse(initialVelocity);
    harpoonSpawnTick.set(projectile.id, system41.currentTick);
    system41.runTimeout(() => {
      if (projectile.isValid) projectile.remove();
    }, HARPOON_MAX_LIFETIME_TICKS);
    damageMainhand(player, 1);
    player.playSound("item.trident.throw");
  });
}
function tryPickupHarpoons() {
  if (recoverableHarpoons.size === 0) return;
  const players = getAllPlayers();
  for (const [projectileId, projectile] of recoverableHarpoons) {
    if (!projectile.isValid) {
      unregisterRecoverableHarpoon(projectileId);
      continue;
    }
    for (const player of players) {
      if (!player.isValid) continue;
      if (!isWithinPickupRange(player, projectile, PICKUP_RADIUS)) continue;
      if (!giveItemToPlayer(player, ITEM_HARPOON_AMMO)) continue;
      player.playSound("random.pop");
      projectile.remove();
      unregisterRecoverableHarpoon(projectileId);
      break;
    }
  }
}
function initializeHarpoon() {
  if (initialized) return;
  initialized = true;
  system41.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
    itemComponentRegistry.registerCustomComponent("mythicus_blp:harpoon_tool", {
      onUse() {
      }
    });
  });
  world48.beforeEvents.itemUse.subscribe((event) => {
    const { source, itemStack } = event;
    if (!(source instanceof Player35)) return;
    if (!isHarpoonItem(itemStack?.typeId)) return;
    if (hasHarpoonAmmo(source)) return;
    event.cancel = true;
  });
  world48.afterEvents.itemStartUse.subscribe((event) => {
    const { source, itemStack } = event;
    if (!(source instanceof Player35)) return;
    if (!isHarpoonItem(itemStack?.typeId)) return;
    startCharging(source);
  });
  world48.afterEvents.itemStopUse.subscribe((event) => {
    const { source, itemStack } = event;
    if (!(source instanceof Player35)) return;
    const chargeState = activeCharges.get(source.id);
    if (!chargeState) return;
    if (!isHarpoonItem(itemStack?.typeId)) {
      cancelCharging(source);
      return;
    }
    const elapsedTicks = system41.currentTick - chargeState.startTick;
    fireHarpoon(source, elapsedTicks);
  });
  world48.afterEvents.projectileHitEntity.subscribe((event) => {
    const { projectile } = event;
    if (!projectile.isValid) return;
    if (projectile.typeId !== ENTITY_HARPOON_PROJECTILE) return;
    const target = event.getEntityHit()?.entity;
    if (!target?.isValid) return;
    const pierceCount = harpoonHits.get(projectile.id) ?? 0;
    if (pierceCount >= HARPOON_PIERCE_LIMIT) return;
    const shooter = event.source ?? void 0;
    const rayDir = event.hitVector;
    const didDamage = target.applyDamage(HARPOON_HIT_DAMAGE, {
      damagingEntity: shooter,
      damagingProjectile: projectile
    });
    if (didDamage && target.isValid) {
      const horizontalLength = Math.hypot(rayDir.x, rayDir.z);
      if (horizontalLength > 0) {
        target.applyKnockback(
          {
            x: rayDir.x / horizontalLength * HARPOON_KNOCKBACK_FORCE,
            z: rayDir.z / horizontalLength * HARPOON_KNOCKBACK_FORCE
          },
          HARPOON_KNOCKBACK_VERTICAL
        );
      }
    }
    const newCount = pierceCount + 1;
    harpoonHits.set(projectile.id, newCount);
    if (newCount >= HARPOON_PIERCE_LIMIT) {
      unregisterHomingProjectile(projectile.id);
      registerRecoverableHarpoon(projectile);
    }
  });
  world48.afterEvents.projectileHitBlock.subscribe((event) => {
    const { projectile } = event;
    if (!projectile.isValid) return;
    if (projectile.typeId !== ENTITY_HARPOON_PROJECTILE) return;
    const spawnTick = harpoonSpawnTick.get(projectile.id) ?? 0;
    if (system41.currentTick - spawnTick < 2) return;
    unregisterHomingProjectile(projectile.id);
    registerRecoverableHarpoon(projectile);
  });
  world48.afterEvents.entityRemove.subscribe((event) => {
    if (event.typeId !== ENTITY_HARPOON_PROJECTILE) return;
    unregisterRecoverableHarpoon(event.removedEntityId);
    harpoonHits.delete(event.removedEntityId);
    harpoonSpawnTick.delete(event.removedEntityId);
  });
  system41.runInterval(tryPickupHarpoons, PICKUP_INTERVAL);
  system41.runInterval(tickHomingProjectiles, 1);
}

// data/modules/mounted_harpoon/constants.ts
var MOUNTED_HARPOON_HIT_DAMAGE = 20;
var MOUNTED_HARPOON_MIN_LAUNCH_POWER = 1;
var MOUNTED_HARPOON_MAX_LAUNCH_POWER = 2.5;
var MOUNTED_HARPOON_KNOCKBACK_FORCE = 0.8;
var MOUNTED_HARPOON_KNOCKBACK_VERTICAL = 0.45;
var MOUNTED_HARPOON_ANCHOR_THRESHOLD = 0.1;
var MOUNTED_HARPOON_PIERCE_LIMIT = 3;
var MOUNTED_HARPOON_VELOCITY_MULT = 1;

// data/modules/mounted_harpoon/mounted_harpoon.ts
var PROP_CHARGE_STATE = "mythicus_blp:charge_state";
var PROP_INITIALIZED = "mythicus_blp:turret_initialized";
var MOUNTED_HARPOON_SPAWN_FORWARD_OFFSET = 1.2;
var MOUNTED_HARPOON_SPAWN_UP_OFFSET = 1.27;
var MOUNTED_HARPOON_AIM_LIMIT_DEG = 60;
var FIRE_CYCLE_TICKS = 20;
var CHARGE_TICK_INTERVAL = 2;
var LOADING_SOUND_INTERVAL_TICKS = 5;
var FIRE_ANIMATION_TICKS = 8;
var AIM_TARGET_MAX_DISTANCE = 128;
var SETTLE_DELAY_TICKS = 20;
var ANCHOR_TICK_INTERVAL = 20;
var INPUT_POLL_INTERVAL = 2;
var BREAK_RECOVERY_TIMEOUT_TICKS2 = 40;
var ANIMATION_MOUNTED_HARPOON_RIDER = "animation.mythicus_blp.mounted_harpoon_rider";
var ANIMATION_CONTROLLER_MOUNTED_HARPOON_RIDER = "controller.animation.mythicus_blp.mounted_harpoon_rider";
var turretStates = /* @__PURE__ */ new Map();
var playerToTurret = /* @__PURE__ */ new Map();
var activeCharges2 = /* @__PURE__ */ new Map();
var breakingTurrets = /* @__PURE__ */ new Map();
var mountedHarpoonHits = /* @__PURE__ */ new Map();
var mountedHarpoonSpawnTick = /* @__PURE__ */ new Map();
var initialized2 = false;
function computeClampedBarrelDirection(turret, viewDirection) {
  const view = normalizeVector(viewDirection);
  const rawPitchDeg = -Math.asin(clampNumber(view.y, -1, 1)) * 180 / Math.PI;
  const rawYawDeg = Math.atan2(-view.x, view.z) * 180 / Math.PI;
  const turretYawDeg = turret.getRotation().y;
  const yawDelta = (rawYawDeg - turretYawDeg + 540) % 360 - 180;
  const clampedPitchDeg = clampNumber(rawPitchDeg, -MOUNTED_HARPOON_AIM_LIMIT_DEG, MOUNTED_HARPOON_AIM_LIMIT_DEG);
  const clampedYawDelta = clampNumber(yawDelta, -MOUNTED_HARPOON_AIM_LIMIT_DEG, MOUNTED_HARPOON_AIM_LIMIT_DEG);
  const clampedYawDeg = turretYawDeg + clampedYawDelta;
  const pitchRad = clampedPitchDeg * Math.PI / 180;
  const yawRad = clampedYawDeg * Math.PI / 180;
  const cosPitch = Math.cos(pitchRad);
  return {
    x: -Math.sin(yawRad) * cosPitch,
    y: -Math.sin(pitchRad),
    z: Math.cos(yawRad) * cosPitch
  };
}
function setAnchor(turret) {
  const loc = turret.location;
  const yaw = turret.getRotation().y;
  turret.setDynamicProperty(PROP_MOUNTED_HARPOON_ANCHOR_X, loc.x);
  turret.setDynamicProperty(PROP_MOUNTED_HARPOON_ANCHOR_Y, loc.y);
  turret.setDynamicProperty(PROP_MOUNTED_HARPOON_ANCHOR_Z, loc.z);
  turret.setDynamicProperty(PROP_MOUNTED_HARPOON_ANCHOR_YAW, yaw);
}
function readAnchor(turret) {
  const x = turret.getDynamicProperty(PROP_MOUNTED_HARPOON_ANCHOR_X);
  const y = turret.getDynamicProperty(PROP_MOUNTED_HARPOON_ANCHOR_Y);
  const z = turret.getDynamicProperty(PROP_MOUNTED_HARPOON_ANCHOR_Z);
  const yaw = turret.getDynamicProperty(PROP_MOUNTED_HARPOON_ANCHOR_YAW);
  if (typeof x !== "number" || typeof y !== "number" || typeof z !== "number" || typeof yaw !== "number") return void 0;
  return { x, y, z, yaw };
}
function snapToCardinal(yaw) {
  const normalized = (yaw % 360 + 540) % 360 - 180;
  return Math.round(normalized / 90) * 90;
}
function findNearestPlayer2(turret) {
  const loc = turret.location;
  const players = turret.dimension.getPlayers();
  let nearest;
  let minDistSq = Infinity;
  for (const p of players) {
    const dx = p.location.x - loc.x;
    const dy = p.location.y - loc.y;
    const dz = p.location.z - loc.z;
    const distSq2 = dx * dx + dy * dy + dz * dz;
    if (distSq2 < minDistSq) {
      minDistSq = distSq2;
      nearest = p;
    }
  }
  return nearest;
}
function hasHarpoonAmmo2(player) {
  if (isCreative(player)) return true;
  const equippable = player.getComponent(EntityComponentTypes6.Equippable);
  if (equippable?.getEquipment(EquipmentSlot5.Offhand)?.typeId === ITEM_HARPOON_AMMO) return true;
  const inventory = player.getComponent(EntityComponentTypes6.Inventory);
  const container = inventory?.container;
  if (!container) return false;
  for (let slot = 0; slot < container.size; slot++) {
    if (container.getItem(slot)?.typeId === ITEM_HARPOON_AMMO) return true;
  }
  return false;
}
function cancelCharging2(playerId) {
  const charge = activeCharges2.get(playerId);
  if (!charge) return;
  system42.clearRun(charge.intervalId);
  activeCharges2.delete(playerId);
}
function handleTurretHit(turret) {
  if (!turret.isValid) return;
  const turretId = turret.id;
  const existing = breakingTurrets.get(turretId);
  if (existing) {
    system42.clearRun(existing.timeoutId);
    breakingTurrets.delete(turretId);
    turret.triggerEvent(EVENT_MOUNTED_HARPOON_DESPAWN);
    return;
  }
  turret.triggerEvent(EVENT_MOUNTED_HARPOON_START_SHAKING);
  const timeoutId = system42.runTimeout(() => {
    breakingTurrets.delete(turretId);
    if (turret.isValid) {
      turret.triggerEvent(EVENT_MOUNTED_HARPOON_STOP_SHAKING);
    }
  }, BREAK_RECOVERY_TIMEOUT_TICKS2);
  breakingTurrets.set(turretId, { timeoutId });
}
function setJumpPermission(player, enabled) {
  player.inputPermissions.setPermissionCategory(InputPermissionCategory.Jump, enabled);
}
function getFallbackAimPoint(player, direction) {
  const headLocation = player.getHeadLocation();
  return {
    x: headLocation.x + direction.x * AIM_TARGET_MAX_DISTANCE,
    y: headLocation.y + direction.y * AIM_TARGET_MAX_DISTANCE,
    z: headLocation.z + direction.z * AIM_TARGET_MAX_DISTANCE
  };
}
function resolveAimTargetPoint(player, fallbackDirection) {
  const entityHits = player.getEntitiesFromViewDirection({ maxDistance: AIM_TARGET_MAX_DISTANCE });
  for (const hit of entityHits) {
    const entity = hit.entity;
    if (!entity.isValid) continue;
    if (entity.id === player.id) continue;
    if (entity.typeId === ENTITY_MOUNTED_HARPOON || entity.typeId === ENTITY_MOUNTED_HARPOON_PROJECTILE) continue;
    return entity.getHeadLocation();
  }
  const blockHit = player.getBlockFromViewDirection({
    includeLiquidBlocks: false,
    includePassableBlocks: false,
    maxDistance: AIM_TARGET_MAX_DISTANCE
  });
  if (blockHit) {
    return {
      x: blockHit.block.location.x + blockHit.faceLocation.x,
      y: blockHit.block.location.y + blockHit.faceLocation.y,
      z: blockHit.block.location.z + blockHit.faceLocation.z
    };
  }
  return getFallbackAimPoint(player, fallbackDirection);
}
function fireHarpoon2(player, turret, viewDirection, chargeRatio) {
  if (!player.isValid || !turret.isValid) return;
  if (!consumeItem(player, ITEM_HARPOON_AMMO)) {
    player.playSound("note.bass", { pitch: 1.5, volume: 0.5 });
    return;
  }
  const viewAimDirection = normalizeVector(viewDirection);
  const barrelDirection = computeClampedBarrelDirection(turret, viewDirection);
  const ratio = clampNumber(chargeRatio, 0, 1);
  const powerScale = MOUNTED_HARPOON_MIN_LAUNCH_POWER + (MOUNTED_HARPOON_MAX_LAUNCH_POWER - MOUNTED_HARPOON_MIN_LAUNCH_POWER) * ratio;
  const launchPower = powerScale * MOUNTED_HARPOON_VELOCITY_MULT;
  const turretLocation = turret.location;
  const spawnLocation = {
    x: turretLocation.x + barrelDirection.x * MOUNTED_HARPOON_SPAWN_FORWARD_OFFSET,
    y: turretLocation.y + MOUNTED_HARPOON_SPAWN_UP_OFFSET + barrelDirection.y * MOUNTED_HARPOON_SPAWN_FORWARD_OFFSET,
    z: turretLocation.z + barrelDirection.z * MOUNTED_HARPOON_SPAWN_FORWARD_OFFSET
  };
  const aimTargetPoint = resolveAimTargetPoint(player, viewAimDirection);
  const launchDirection = normalizeVector({
    x: aimTargetPoint.x - spawnLocation.x,
    y: aimTargetPoint.y - spawnLocation.y,
    z: aimTargetPoint.z - spawnLocation.z
  });
  const initialVelocity = {
    x: launchDirection.x * launchPower,
    y: launchDirection.y * launchPower,
    z: launchDirection.z * launchPower
  };
  system42.run(() => {
    if (!player.isValid) return;
    const projectile = shootProjectile(player, ENTITY_MOUNTED_HARPOON_PROJECTILE, {
      direction: launchDirection,
      location: spawnLocation,
      power: launchPower
    });
    if (!projectile) return;
    projectile.clearVelocity();
    projectile.applyImpulse(initialVelocity);
    mountedHarpoonSpawnTick.set(projectile.id, system42.currentTick);
    player.playSound("item.trident.throw");
  });
  if (turret.isValid) {
    turret.setProperty(PROP_CHARGE_STATE, 2);
    const turretId = turret.id;
    system42.runTimeout(() => {
      const state = turretStates.get(turretId);
      if (state?.turret.isValid) {
        state.turret.setProperty(PROP_CHARGE_STATE, 0);
      }
    }, FIRE_ANIMATION_TICKS);
  }
}
function startCharging2(player, turret) {
  if (turret.isValid && turret.getProperty(PROP_CHARGE_STATE) === 2) return;
  if (!hasHarpoonAmmo2(player)) return;
  cancelCharging2(player.id);
  const startTick = system42.currentTick;
  player.playSound("crossbow.loading.start");
  if (turret.isValid) turret.setProperty(PROP_CHARGE_STATE, 1);
  const turretState = turretStates.get(turret.id);
  if (turretState) {
    turretState.snapshottedViewDirection = player.getViewDirection();
  }
  const intervalId = system42.runInterval(() => {
    if (!player.isValid) {
      cancelCharging2(player.id);
      return;
    }
    const charge = activeCharges2.get(player.id);
    if (!charge) return;
    const currentTurretState = turretStates.get(turret.id);
    if (currentTurretState) {
      currentTurretState.snapshottedViewDirection = player.getViewDirection();
    }
    const cycleElapsed = system42.currentTick - charge.cycleStartTick;
    const cyclePercent = Math.min(1, cycleElapsed / FIRE_CYCLE_TICKS);
    displayChargeBar(player, cyclePercent, cycleElapsed, 0);
    if (cyclePercent >= 1 && !charge.fullyCharged) {
      player.playSound("crossbow.loading.end");
      charge.fullyCharged = true;
    }
    if (!charge.fullyCharged && system42.currentTick - charge.lastSoundTick >= LOADING_SOUND_INTERVAL_TICKS) {
      player.playSound("crossbow.loading.middle", { pitch: 0.8 + cyclePercent * 0.4 });
      charge.lastSoundTick = system42.currentTick;
    }
  }, CHARGE_TICK_INTERVAL);
  activeCharges2.set(player.id, {
    cycleStartTick: startTick,
    fullyCharged: false,
    intervalId,
    lastSoundTick: startTick,
    turretId: turret.id
  });
}
function stopCharging(player, turret) {
  cancelCharging2(player.id);
  if (player.isValid) clearActionBar(player);
  if (turret.isValid) turret.setProperty(PROP_CHARGE_STATE, 0);
}
function handleChargeRelease(player, turret) {
  const turretState = turretStates.get(turret.id);
  const charge = activeCharges2.get(player.id);
  if (!turretState || !charge) return;
  const elapsed = system42.currentTick - charge.cycleStartTick;
  const chargeRatio = clampNumber(elapsed / FIRE_CYCLE_TICKS, 0, 1);
  cancelCharging2(player.id);
  if (player.isValid) clearActionBar(player);
  if (turretState.snapshottedViewDirection) {
    fireHarpoon2(player, turret, turretState.snapshottedViewDirection, chargeRatio);
    return;
  }
  stopCharging(player, turret);
}
var mountedRiderAnimationCounter = 0;
function startMountedRiderAnimation(player) {
  if (!player.isValid) return;
  mountedRiderAnimationCounter += 1;
  const controllerName = `${ANIMATION_CONTROLLER_MOUNTED_HARPOON_RIDER}.${mountedRiderAnimationCounter}`;
  system42.runTimeout(() => {
    if (!player.isValid) return;
    player.playAnimation(ANIMATION_MOUNTED_HARPOON_RIDER, {
      stopExpression: "!query.is_riding",
      controller: controllerName,
      blendOutTime: 0.2
    });
    player.playAnimation("animation.mythicus_blp.harpoon_rotation", {
      stopExpression: "!query.is_riding",
      controller: `harpoon_rotation.${mountedRiderAnimationCounter}`,
      blendOutTime: 0.2
    });
  }, 1);
}
function pollMountedChargeInput() {
  for (const state of turretStates.values()) {
    const { player, turret } = state;
    if (!player.isValid || !turret.isValid) continue;
    const vehicle = player.getComponent(EntityComponentTypes6.Riding)?.entityRidingOn;
    if (vehicle?.id !== turret.id) continue;
    const jumpPressed = player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed;
    const isCharging = activeCharges2.has(player.id);
    if (jumpPressed && !isCharging) {
      startCharging2(player, turret);
      continue;
    }
    if (!jumpPressed && isCharging) {
      handleChargeRelease(player, turret);
    }
  }
}
function restorePlayerControl(player) {
  system42.run(() => {
    if (!player.isValid) return;
    player.camera.clear();
    setJumpPermission(player, true);
  });
}
function tickAntiDrift() {
  for (const [turretId, state] of turretStates) {
    if (!state.turret.isValid) {
      turretStates.delete(turretId);
      playerToTurret.delete(state.playerId);
      continue;
    }
  }
  for (const dimensionId of ["overworld", "nether", "the_end"]) {
    const dimension = world49.getDimension(dimensionId);
    const turrets = dimension.getEntities({ type: ENTITY_MOUNTED_HARPOON });
    for (const turret of turrets) {
      if (!turret.isValid) continue;
      if (turretStates.has(turret.id)) continue;
      if (!turret.getDynamicProperty(PROP_INITIALIZED)) continue;
      const anchor = readAnchor(turret);
      if (!anchor) continue;
      const loc = turret.location;
      const dx = Math.abs(loc.x - anchor.x);
      const dy = Math.abs(loc.y - anchor.y);
      const dz = Math.abs(loc.z - anchor.z);
      if (dx > MOUNTED_HARPOON_ANCHOR_THRESHOLD || dy > MOUNTED_HARPOON_ANCHOR_THRESHOLD || dz > MOUNTED_HARPOON_ANCHOR_THRESHOLD) {
        safeTeleport(turret, { x: anchor.x, y: anchor.y, z: anchor.z }, {
          rotation: { x: 0, y: anchor.yaw }
        });
      }
    }
  }
}
function initializeMountedHarpoon() {
  if (initialized2) return;
  initialized2 = true;
  world49.afterEvents.entitySpawn.subscribe((event) => {
    if (!event.entity.isValid) return;
    if (event.entity.typeId !== ENTITY_MOUNTED_HARPOON) return;
    if (event.entity.getDynamicProperty(PROP_INITIALIZED)) return;
    const turret = event.entity;
    const nearestPlayer = findNearestPlayer2(turret);
    const snappedYaw = nearestPlayer ? snapToCardinal(nearestPlayer.getRotation().y) : 0;
    safeTeleport(turret, turret.location, { rotation: { x: 0, y: snappedYaw } });
    system42.runTimeout(() => {
      if (!turret.isValid) return;
      setAnchor(turret);
      turret.setDynamicProperty(PROP_INITIALIZED, true);
    }, SETTLE_DELAY_TICKS);
  });
  world49.afterEvents.entityLoad.subscribe((event) => {
    if (!event.entity.isValid) return;
    if (event.entity.typeId !== ENTITY_MOUNTED_HARPOON) return;
    if (readAnchor(event.entity)) return;
    setAnchor(event.entity);
    event.entity.setDynamicProperty(PROP_INITIALIZED, true);
  });
  world49.afterEvents.dataDrivenEntityTrigger.subscribe((event) => {
    if (event.entity.typeId !== ENTITY_MOUNTED_HARPOON) return;
    if (event.eventId === EVENT_MOUNTED_HARPOON_RIDER_ENTER) {
      const rideable = event.entity.getComponent(EntityComponentTypes6.Rideable);
      if (!rideable) return;
      const player = rideable.getRiders().find((r) => r instanceof Player36);
      if (!player) return;
      turretStates.set(event.entity.id, {
        turret: event.entity,
        player,
        playerId: player.id
      });
      playerToTurret.set(player.id, event.entity.id);
      setAnchor(event.entity);
      setJumpPermission(player, false);
      startMountedRiderAnimation(player);
      const mountTurret = event.entity;
      system42.runTimeout(() => {
        if (mountTurret.isValid && player.isValid) {
          player.camera.attachToEntity({ entity: mountTurret, locator: EntityAttachPoint.Body });
        }
      }, 1);
    } else if (event.eventId === EVENT_MOUNTED_HARPOON_RIDER_EXIT) {
      const state = turretStates.get(event.entity.id);
      if (state) {
        cancelCharging2(state.playerId);
        if (state.player.isValid) clearActionBar(state.player);
        restorePlayerControl(state.player);
        playerToTurret.delete(state.playerId);
      }
      turretStates.delete(event.entity.id);
      if (event.entity.isValid) event.entity.setProperty(PROP_CHARGE_STATE, 0);
    }
  });
  world49.afterEvents.projectileHitEntity.subscribe((event) => {
    const { projectile } = event;
    if (!projectile.isValid) return;
    if (projectile.typeId !== ENTITY_MOUNTED_HARPOON_PROJECTILE) return;
    const target = event.getEntityHit()?.entity;
    if (!target?.isValid) return;
    if (target.typeId === ENTITY_MOUNTED_HARPOON) return;
    const pierceCount = mountedHarpoonHits.get(projectile.id) ?? 0;
    if (pierceCount >= MOUNTED_HARPOON_PIERCE_LIMIT) return;
    const shooter = event.source ?? void 0;
    const rayDir = event.hitVector;
    const didDamage = target.applyDamage(MOUNTED_HARPOON_HIT_DAMAGE, {
      damagingEntity: shooter,
      damagingProjectile: projectile
    });
    if (didDamage && target.isValid) {
      const horizontalLength = Math.hypot(rayDir.x, rayDir.z);
      if (horizontalLength > 0) {
        target.applyKnockback(
          {
            x: rayDir.x / horizontalLength * MOUNTED_HARPOON_KNOCKBACK_FORCE,
            z: rayDir.z / horizontalLength * MOUNTED_HARPOON_KNOCKBACK_FORCE
          },
          MOUNTED_HARPOON_KNOCKBACK_VERTICAL
        );
      }
    }
    const newCount = pierceCount + 1;
    mountedHarpoonHits.set(projectile.id, newCount);
    if (newCount >= MOUNTED_HARPOON_PIERCE_LIMIT) {
      if (projectile.isValid) {
        projectile.clearVelocity();
        registerRecoverableHarpoon(projectile);
      }
    }
  });
  world49.afterEvents.projectileHitBlock.subscribe((event) => {
    const { projectile } = event;
    if (!projectile.isValid) return;
    if (projectile.typeId !== ENTITY_MOUNTED_HARPOON_PROJECTILE) return;
    const spawnTick = mountedHarpoonSpawnTick.get(projectile.id) ?? 0;
    if (system42.currentTick - spawnTick < 2) return;
    registerRecoverableHarpoon(projectile);
  });
  world49.afterEvents.entityRemove.subscribe((event) => {
    if (event.typeId !== ENTITY_MOUNTED_HARPOON_PROJECTILE) return;
    unregisterRecoverableHarpoon(event.removedEntityId);
    mountedHarpoonHits.delete(event.removedEntityId);
    mountedHarpoonSpawnTick.delete(event.removedEntityId);
  });
  world49.afterEvents.entityRemove.subscribe((event) => {
    if (event.typeId !== ENTITY_MOUNTED_HARPOON) return;
    const state = turretStates.get(event.removedEntityId);
    if (state) {
      cancelCharging2(state.playerId);
      if (state.player.isValid) clearActionBar(state.player);
      restorePlayerControl(state.player);
      playerToTurret.delete(state.playerId);
    }
    turretStates.delete(event.removedEntityId);
    const breakState = breakingTurrets.get(event.removedEntityId);
    if (breakState) {
      system42.clearRun(breakState.timeoutId);
      breakingTurrets.delete(event.removedEntityId);
    }
  });
  world49.afterEvents.entityHitEntity.subscribe((event) => {
    const target = event.hitEntity;
    if (!target?.isValid) return;
    if (target.typeId !== ENTITY_MOUNTED_HARPOON) return;
    if (!(event.damagingEntity instanceof Player36)) return;
    handleTurretHit(target);
  });
  world49.afterEvents.entityDie.subscribe((event) => {
    if (!(event.deadEntity instanceof Player36)) return;
    const player = event.deadEntity;
    cancelCharging2(player.id);
    restorePlayerControl(player);
    const turretId = playerToTurret.get(player.id);
    if (turretId) {
      const state = turretStates.get(turretId);
      if (state?.turret.isValid) {
        state.turret.setProperty(PROP_CHARGE_STATE, 0);
      }
      turretStates.delete(turretId);
      playerToTurret.delete(player.id);
    }
  });
  world49.beforeEvents.playerLeave.subscribe((event) => {
    const playerId = event.player.id;
    cancelCharging2(playerId);
    restorePlayerControl(event.player);
    const turretId = playerToTurret.get(playerId);
    if (turretId) {
      const state = turretStates.get(turretId);
      const turret = state?.turret;
      if (turret?.isValid) {
        system42.run(() => {
          if (turret.isValid) turret.setProperty(PROP_CHARGE_STATE, 0);
        });
      }
      turretStates.delete(turretId);
      playerToTurret.delete(playerId);
    }
  });
  world49.afterEvents.playerDimensionChange.subscribe((event) => {
    const playerId = event.player.id;
    cancelCharging2(playerId);
    restorePlayerControl(event.player);
    const turretId = playerToTurret.get(playerId);
    if (turretId) {
      const state = turretStates.get(turretId);
      if (state?.turret.isValid) {
        state.turret.setProperty(PROP_CHARGE_STATE, 0);
      }
      turretStates.delete(turretId);
      playerToTurret.delete(playerId);
    }
  });
  system42.runInterval(pollMountedChargeInput, INPUT_POLL_INTERVAL);
  system42.runInterval(tickAntiDrift, ANCHOR_TICK_INTERVAL);
}

// data/modules/item_components.ts
import { Player as Player38, system as system43 } from "@minecraft/server";

// data/modules/guidebook/guidebook_ui.ts
import { PlayerPermissionLevel } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";

// data/modules/guidebook/guidebook_config.ts
var MAIN_FORM_CONFIG = {
  titleKey: "ui.mythicus_blp.guidebook.title",
  bodyKeys: ["ui.mythicus_blp.guidebook.body_1"],
  closeButtonKey: "ui.mythicus_blp.guidebook.button.close",
  backButtonKey: "ui.mythicus_blp.guidebook.button.back"
};
var CATEGORIES = [
  //  The Bloop
  {
    id: "bloop",
    buttonKey: "ui.mythicus_blp.guidebook.bloop.button",
    titleKey: "ui.mythicus_blp.guidebook.bloop.title",
    descriptionKeys: ["ui.mythicus_blp.guidebook.bloop.description"],
    iconPath: "textures/mythicus/blp/items/egg/the_bloop",
    items: [
      {
        buttonKey: "ui.mythicus_blp.guidebook.bloop.behaviors.button",
        titleKey: "ui.mythicus_blp.guidebook.bloop.behaviors.title",
        contentKeys: ["ui.mythicus_blp.guidebook.bloop.behaviors.text_1", "ui.mythicus_blp.guidebook.bloop.behaviors.text_2"],
        iconPath: "textures/mythicus/blp/items/egg/the_bloop"
      },
      {
        buttonKey: "ui.mythicus_blp.guidebook.bloop.dimension.button",
        titleKey: "ui.mythicus_blp.guidebook.bloop.dimension.title",
        contentKeys: [
          "ui.mythicus_blp.guidebook.bloop.dimension.text_1",
          "ui.mythicus_blp.guidebook.bloop.dimension.text_2",
          "ui.mythicus_blp.guidebook.bloop.dimension.text_3"
        ],
        iconPath: "textures/mythicus/blp/items/resources/ancient_soul"
      },
      {
        buttonKey: "ui.mythicus_blp.guidebook.bloop.summoning.button",
        titleKey: "ui.mythicus_blp.guidebook.bloop.summoning.title",
        contentKeys: [
          "ui.mythicus_blp.guidebook.bloop.summoning.text_1",
          "ui.mythicus_blp.guidebook.bloop.summoning.text_2"
        ],
        iconPath: "textures/mythicus/blp/items/resources/offering"
      }
    ]
  },
  //  Biomes & Structures
  {
    id: "biomes_structures",
    buttonKey: "ui.mythicus_blp.guidebook.biomes_structures.button",
    titleKey: "ui.mythicus_blp.guidebook.biomes_structures.title",
    descriptionKeys: [
      "ui.mythicus_blp.guidebook.biomes_structures.deep_sea_ocean.text_1",
      "ui.mythicus_blp.guidebook.biomes_structures.village.text_1"
    ],
    iconPath: "textures/mythicus/blp/items/egg/villager_guardian",
    items: [
      {
        buttonKey: "ui.mythicus_blp.guidebook.biomes_structures.mobs.button",
        titleKey: "ui.mythicus_blp.guidebook.biomes_structures.mobs.title",
        contentKeys: [
          "ui.mythicus_blp.guidebook.biomes_structures.mobs.text_1",
          "ui.mythicus_blp.guidebook.deep_sea_entities.anglerfish.text_1",
          "ui.mythicus_blp.guidebook.deep_sea_entities.dolphin.text_1",
          "ui.mythicus_blp.guidebook.deep_sea_entities.drowned.text_1",
          "ui.mythicus_blp.guidebook.deep_sea_entities.nautilus.text_1",
          "ui.mythicus_blp.guidebook.deep_sea_entities.pufferfish.text_1",
          "ui.mythicus_blp.guidebook.deep_sea_entities.salmon.text_1",
          "ui.mythicus_blp.guidebook.deep_sea_entities.squid.text_1",
          "ui.mythicus_blp.guidebook.deep_sea_entities.turtle.text_1"
        ],
        iconPath: "textures/mythicus/blp/items/egg/ds_anglerfish"
      },
      {
        buttonKey: "ui.mythicus_blp.guidebook.biomes_structures.loot.button",
        titleKey: "ui.mythicus_blp.guidebook.biomes_structures.loot.title",
        contentKeys: [
          "ui.mythicus_blp.guidebook.biomes_structures.loot.text_1",
          "ui.mythicus_blp.guidebook.items.ambergris.text_1",
          "ui.mythicus_blp.guidebook.items.whale_oil.text_1",
          "ui.mythicus_blp.guidebook.items.pearl_black.text_1",
          "ui.mythicus_blp.guidebook.items.wax_record.text_1"
        ],
        iconPath: "textures/mythicus/blp/items/gems/black_pearl"
      }
    ]
  },
  //  Equipment & Loot
  {
    id: "equipment_loot",
    buttonKey: "ui.mythicus_blp.guidebook.equipment_loot.button",
    titleKey: "ui.mythicus_blp.guidebook.equipment_loot.title",
    descriptionKeys: ["ui.mythicus_blp.guidebook.equipment_loot.description"],
    iconPath: "textures/mythicus/blp/items/armor/deep_sea_helmet",
    items: [
      {
        buttonKey: "ui.mythicus_blp.guidebook.equipment_loot.armor_submarine.button",
        titleKey: "ui.mythicus_blp.guidebook.equipment_loot.armor_submarine.title",
        contentKeys: [
          "ui.mythicus_blp.guidebook.items.deep_sea_armor.text_1",
          "ui.mythicus_blp.guidebook.items.deep_sea_armor.text_2",
          "ui.mythicus_blp.guidebook.items.submarine.text_1"
        ],
        iconPath: "textures/mythicus/blp/items/armor/deep_sea_chestplate"
      },
      {
        buttonKey: "ui.mythicus_blp.guidebook.equipment_loot.harpoon_launcher.button",
        titleKey: "ui.mythicus_blp.guidebook.equipment_loot.harpoon_launcher.title",
        contentKeys: [
          "ui.mythicus_blp.guidebook.items.harpoon.text_1",
          "ui.mythicus_blp.guidebook.items.mounted_harpoon.text_1",
          "ui.mythicus_blp.guidebook.items.harpoon_ammo.text_1"
        ],
        iconPath: "textures/mythicus/blp/items/weapons/harpoon_attachable"
      }
    ]
  },
  //  Anchor Anvil
  {
    id: "anchor_altar",
    buttonKey: "ui.mythicus_blp.guidebook.anchor_altar.button",
    titleKey: "ui.mythicus_blp.guidebook.anchor_altar.title",
    descriptionKeys: ["ui.mythicus_blp.guidebook.anchor_altar.description"],
    iconPath: "textures/mythicus/blp/items/weapons/ancient_anchor_icon",
    items: [
      {
        buttonKey: "ui.mythicus_blp.guidebook.anchor_altar.how_to_use.button",
        titleKey: "ui.mythicus_blp.guidebook.anchor_altar.how_to_use.title",
        contentKeys: [
          "ui.mythicus_blp.guidebook.anchor_altar.how_to_use.text_1",
          "ui.mythicus_blp.guidebook.anchor_altar.how_to_use.text_2",
          "ui.mythicus_blp.guidebook.anchor_altar.how_to_use.text_3",
          "ui.mythicus_blp.guidebook.anchor_altar.how_to_use.text_4"
        ],
        iconPath: "textures/mythicus/blp/items/weapons/ancient_anchor_icon"
      },
      {
        buttonKey: "ui.mythicus_blp.guidebook.anchor_altar.enchantments.button",
        titleKey: "ui.mythicus_blp.guidebook.anchor_altar.enchantments.title",
        contentKeys: [
          "ui.mythicus_blp.guidebook.items.ancient_soul.text_1",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_1",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_2",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_3",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_4",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_5",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_6",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_7",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_8",
          "ui.mythicus_blp.guidebook.anchor_altar.enchantments.text_9"
        ],
        iconPath: "textures/mythicus/blp/items/armor/deep_sea_enchantment_book"
      }
    ]
  }
];

// data/modules/guidebook/guidebook_ui.ts
function tr(key2) {
  return { rawtext: [{ translate: key2 }] };
}
function buildBodyFromKeys(keys) {
  const parts = [];
  keys.forEach((k, i) => {
    if (i > 0) parts.push({ text: "\xA7r\n\n" });
    parts.push({ translate: k });
  });
  return { rawtext: parts };
}
var COOLDOWN_MULT_VALUES = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
var COOLDOWN_MULT_LABELS = [
  tr("ui.mythicus_blp.guidebook.settings.cooldown.0"),
  tr("ui.mythicus_blp.guidebook.settings.cooldown.1"),
  tr("ui.mythicus_blp.guidebook.settings.cooldown.2"),
  tr("ui.mythicus_blp.guidebook.settings.cooldown.3"),
  tr("ui.mythicus_blp.guidebook.settings.cooldown.4"),
  tr("ui.mythicus_blp.guidebook.settings.cooldown.5"),
  tr("ui.mythicus_blp.guidebook.settings.cooldown.6"),
  tr("ui.mythicus_blp.guidebook.settings.cooldown.7")
];
function getCooldownDefaultIndex(value) {
  let closestIndex = 0;
  let closestDiff = Math.abs(COOLDOWN_MULT_VALUES[0] - value);
  for (let i = 1; i < COOLDOWN_MULT_VALUES.length; i++) {
    const diff = Math.abs(COOLDOWN_MULT_VALUES[i] - value);
    if (diff < closestDiff) {
      closestDiff = diff;
      closestIndex = i;
    }
  }
  return closestIndex;
}
function getClosestIndex(values, value) {
  let closestIndex = 0;
  let closestDiff = Math.abs(values[0] - value);
  for (let i = 1; i < values.length; i++) {
    const diff = Math.abs(values[i] - value);
    if (diff < closestDiff) {
      closestDiff = diff;
      closestIndex = i;
    }
  }
  return closestIndex;
}
var COOLDOWN_MULT_GAMEPLAY = [
  "Events fire very frequently",
  "Events fire frequently",
  "Events fire slightly often",
  "Standard event intervals",
  "Events fire slightly less often",
  "Events fire less frequently",
  "Events fire much less frequently",
  "Events fire very infrequently"
];
var AGGRESSION_RATE_VALUES = [0, 0.5, 1, 1.5, 2, 2.5, 3];
var AGGRESSION_RATE_LABELS = AGGRESSION_RATE_VALUES.map((v) => v.toFixed(1));
var SUBMARINE_RATE_VALUES = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
var SUBMARINE_RATE_LABELS = SUBMARINE_RATE_VALUES.map((v) => v.toFixed(1));
var DEEP_OCEAN_RATE_VALUES = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3];
var DEEP_OCEAN_RATE_LABELS = DEEP_OCEAN_RATE_VALUES.map((v) => v.toFixed(2));
function onOff(value) {
  return value ? "\xA7aOn\xA7r" : "\xA7cOff\xA7r";
}
function sendSettingsFeedback(player, cfg) {
  if (!player?.isValid) return;
  const cooldownIndex = getCooldownDefaultIndex(cfg.cooldownMultiplier);
  const cooldownDesc = COOLDOWN_MULT_GAMEPLAY[cooldownIndex] ?? "Standard event intervals";
  player.sendMessage(
    `\xA76\xA7lBloop Settings Applied\xA7r
\xA77Haunt->Threaten: \xA7e${cfg.hauntToThreatenThreshold}\xA77  |  Threaten->Hunt: \xA7e${cfg.threatenToHuntThreshold}\xA7r
\xA77Proximity Damage: \xA7e${cfg.proximityDamageAmount}\xA77  |  Gaze Aggression: ${onOff(cfg.gazeAggressionEnabled)}\xA77 (Rate: \xA7e${cfg.gazeAggressionRate}x\xA77)\xA7r
\xA77Animal Kills: \xA7e${cfg.animalKillAggressionAmount}\xA77  |  Deep Ocean: \xA7e${cfg.deepOceanAggressionRate}/s\xA77  |  Submarine: \xA7e${cfg.submarineAggressionRate}/s\xA7r
\xA77Event Cooldown: \xA7e${cfg.cooldownMultiplier}x\xA77 \u2014 ${cooldownDesc}\xA7r
\xA77Village Demolish: ${onOff(cfg.villageDemolishEnabled)}\xA77  |  Cinematic Hunt: ${onOff(cfg.cinematicHuntEnabled)}\xA77  |  Villager Boat: ${onOff(cfg.villagerBoatEnabled)}\xA77  |  Audio Haunt: ${onOff(cfg.audioHauntEnabled)}`
  );
}
function showGuidebook(player) {
  if (!player?.isValid) return;
  player.playSound("item.book.page_turn");
  const isOperator = player.playerPermissionLevel === PlayerPermissionLevel.Operator;
  const form = new ActionFormData().title(tr(MAIN_FORM_CONFIG.titleKey)).body(buildBodyFromKeys(MAIN_FORM_CONFIG.bodyKeys));
  CATEGORIES.forEach((cat) => {
    form.button(tr(cat.buttonKey), cat.iconPath);
  });
  if (isOperator) {
    form.button(tr("ui.mythicus_blp.guidebook.settings.button"), "textures/mythicus/blp/items/vehicles/submarine_engine");
  }
  form.button(tr(MAIN_FORM_CONFIG.closeButtonKey), "textures/mythicus/blp/ui/close");
  const settingsIndex = isOperator ? CATEGORIES.length : -1;
  const closeIndex = isOperator ? CATEGORIES.length + 1 : CATEGORIES.length;
  form.show(player).then((response) => {
    if (response.canceled || response.selection === void 0) return;
    if (response.selection === closeIndex) return;
    if (response.selection === settingsIndex) {
      showBloopSettingsMenu(player);
      return;
    }
    const selected = CATEGORIES[response.selection];
    if (selected) showCategoryForm(player, selected);
  });
}
function showCategoryForm(player, category) {
  if (!player?.isValid) return;
  player.playSound("item.book.page_turn");
  const form = new ActionFormData().title(tr(category.titleKey)).body(buildBodyFromKeys(category.descriptionKeys));
  category.items.forEach((item) => {
    form.button(tr(item.buttonKey), item.iconPath);
  });
  form.button(tr(MAIN_FORM_CONFIG.backButtonKey), "textures/mythicus/blp/ui/back");
  form.button(tr(MAIN_FORM_CONFIG.closeButtonKey), "textures/mythicus/blp/ui/close");
  form.show(player).then((response) => {
    if (response.canceled || response.selection === void 0) return;
    if (response.selection === category.items.length) {
      showGuidebook(player);
      return;
    }
    if (response.selection === category.items.length + 1) return;
    const selected = category.items[response.selection];
    if (selected) showDetailsForm(player, selected, () => showCategoryForm(player, category));
  });
}
function showDetailsForm(player, item, back) {
  if (!player?.isValid) return;
  player.playSound("item.book.page_turn");
  const form = new ActionFormData().title(tr(item.titleKey)).body(buildBodyFromKeys(item.contentKeys)).button(tr(MAIN_FORM_CONFIG.backButtonKey), "textures/mythicus/blp/ui/back").button(tr(MAIN_FORM_CONFIG.closeButtonKey), "textures/mythicus/blp/ui/close");
  form.show(player).then((response) => {
    if (response.canceled || response.selection === void 0) return;
    if (response.selection === 0) back();
  });
}
function showBloopSettingsMenu(player) {
  if (!player?.isValid) return;
  player.playSound("item.book.page_turn");
  const form = new ActionFormData().title(tr("ui.mythicus_blp.guidebook.settings.title")).button(tr("ui.mythicus_blp.guidebook.settings.preset_peaceful")).button(tr("ui.mythicus_blp.guidebook.settings.preset_normal")).button(tr("ui.mythicus_blp.guidebook.settings.preset_brutal")).button(tr("ui.mythicus_blp.guidebook.settings.custom")).button(tr(MAIN_FORM_CONFIG.backButtonKey), "textures/mythicus/blp/ui/back").button(tr(MAIN_FORM_CONFIG.closeButtonKey), "textures/mythicus/blp/ui/close");
  form.show(player).then((response) => {
    if (response.canceled || response.selection === void 0) return;
    if (response.selection === 5) return;
    if (response.selection === 4) {
      showGuidebook(player);
      return;
    }
    if (response.selection === 3) {
      showCustomSettingsForm(player);
      return;
    }
    const presets = [BLOOP_PRESET_PEACEFUL, BLOOP_PRESET_NORMAL, BLOOP_PRESET_BRUTAL];
    const preset = presets[response.selection];
    if (preset) {
      setBloopWorldConfig(preset);
      sendSettingsFeedback(player, preset);
    }
  });
}
function showCustomSettingsForm(player) {
  if (!player?.isValid) return;
  player.playSound("item.book.page_turn");
  const cfg = getBloopWorldConfig();
  const form = new ModalFormData().title(tr("ui.mythicus_blp.guidebook.settings.custom.title")).label(tr("ui.mythicus_blp.guidebook.settings.haunt_threshold.desc")).slider(tr("ui.mythicus_blp.guidebook.settings.haunt_threshold"), 10, 40, { valueStep: 5, defaultValue: cfg.hauntToThreatenThreshold }).label(tr("ui.mythicus_blp.guidebook.settings.threaten_threshold.desc")).slider(tr("ui.mythicus_blp.guidebook.settings.threaten_threshold"), 60, 90, { valueStep: 5, defaultValue: cfg.threatenToHuntThreshold }).label(tr("ui.mythicus_blp.guidebook.settings.proximity_damage.desc")).slider(tr("ui.mythicus_blp.guidebook.settings.proximity_damage"), 0, 10, { valueStep: 1, defaultValue: cfg.proximityDamageAmount }).label(tr("ui.mythicus_blp.guidebook.settings.gaze_enabled.desc")).toggle(tr("ui.mythicus_blp.guidebook.settings.gaze_enabled"), { defaultValue: cfg.gazeAggressionEnabled }).label(tr("ui.mythicus_blp.guidebook.settings.gaze_rate.desc")).dropdown(tr("ui.mythicus_blp.guidebook.settings.gaze_rate"), AGGRESSION_RATE_LABELS, { defaultValueIndex: getClosestIndex(AGGRESSION_RATE_VALUES, cfg.gazeAggressionRate) }).label(tr("ui.mythicus_blp.guidebook.settings.animal_kill_aggression.desc")).slider(tr("ui.mythicus_blp.guidebook.settings.animal_kill_aggression"), 0, 5, { valueStep: 1, defaultValue: cfg.animalKillAggressionAmount }).label(tr("ui.mythicus_blp.guidebook.settings.deep_ocean_aggression_rate.desc")).dropdown(tr("ui.mythicus_blp.guidebook.settings.deep_ocean_aggression_rate"), DEEP_OCEAN_RATE_LABELS, { defaultValueIndex: getClosestIndex(DEEP_OCEAN_RATE_VALUES, cfg.deepOceanAggressionRate) }).label(tr("ui.mythicus_blp.guidebook.settings.submarine_aggression_rate.desc")).dropdown(tr("ui.mythicus_blp.guidebook.settings.submarine_aggression_rate"), SUBMARINE_RATE_LABELS, { defaultValueIndex: getClosestIndex(SUBMARINE_RATE_VALUES, cfg.submarineAggressionRate) }).dropdown(tr("ui.mythicus_blp.guidebook.settings.cooldown_mult"), COOLDOWN_MULT_LABELS, { defaultValueIndex: getCooldownDefaultIndex(cfg.cooldownMultiplier) }).toggle(tr("ui.mythicus_blp.guidebook.settings.village_demolish"), { defaultValue: cfg.villageDemolishEnabled }).toggle(tr("ui.mythicus_blp.guidebook.settings.cinematic_hunt"), { defaultValue: cfg.cinematicHuntEnabled }).toggle(tr("ui.mythicus_blp.guidebook.settings.villager_boat"), { defaultValue: cfg.villagerBoatEnabled }).toggle(tr("ui.mythicus_blp.guidebook.settings.audio_haunt"), { defaultValue: cfg.audioHauntEnabled });
  form.show(player).then((response) => {
    if (response.canceled || !response.formValues) return;
    const [
      ,
      hauntThreshold,
      ,
      threatenThreshold,
      ,
      proximityDamage,
      ,
      gazeEnabled,
      ,
      gazeRateIndex,
      ,
      animalKillAggression,
      ,
      deepOceanRateIndex,
      ,
      submarineRateIndex,
      cooldownIndex,
      villageDemolish,
      cinematicHunt,
      villagerBoat,
      audioHaunt
    ] = response.formValues;
    const newCfg = {
      hauntToThreatenThreshold: hauntThreshold,
      threatenToHuntThreshold: threatenThreshold,
      proximityDamageAmount: proximityDamage,
      gazeAggressionEnabled: gazeEnabled,
      gazeAggressionRate: AGGRESSION_RATE_VALUES[gazeRateIndex] ?? 1,
      animalKillAggressionAmount: animalKillAggression,
      deepOceanAggressionRate: DEEP_OCEAN_RATE_VALUES[deepOceanRateIndex] ?? 0.25,
      submarineAggressionRate: SUBMARINE_RATE_VALUES[submarineRateIndex] ?? 0.5,
      cooldownMultiplier: COOLDOWN_MULT_VALUES[cooldownIndex] ?? 1,
      villageDemolishEnabled: villageDemolish,
      cinematicHuntEnabled: cinematicHunt,
      villagerBoatEnabled: villagerBoat,
      audioHauntEnabled: audioHaunt
    };
    setBloopWorldConfig(newCfg);
    sendSettingsFeedback(player, newCfg);
  });
}

// data/modules/item_components.ts
system43.beforeEvents.startup.subscribe((initEvent) => {
  initEvent.itemComponentRegistry.registerCustomComponent("mythicus_blp:guidebook_use", {
    onUse(event) {
      const { source } = event;
      if (source instanceof Player38) {
        showGuidebook(source);
      }
    }
  });
});

// data/modules/nautical_perfume/perfume.ts
import { EntityComponentTypes as EntityComponentTypes7, EquipmentSlot as EquipmentSlot6, GameMode as GameMode7, Player as Player39, system as system44, world as world50 } from "@minecraft/server";

// ../../node_modules/@shapescape/storage/dist/index.mjs
var PropertyStorage = class _PropertyStorage {
  /**
   * Maximum allowed byte size for a value.
   * @private
   */
  MAX_BYTE_SIZE = 32 * 1024 - 1;
  /**
   * The underlying storage backend.
   */
  storage;
  /**
   * Optional prefix for keys.
   */
  prefix;
  /**
   * Creates a new PropertyStorage instance.
   * @param storage - The dynamic storage object.
   * @param prefix - Optional key prefix.
   */
  constructor(storage2, prefix) {
    this.storage = storage2;
    this.prefix = prefix ?? "";
  }
  /**
   * Sets a value in the storage.
   * @param key - The key to set.
   * @param value - The value to set, can be any JSON-serializable value.
   * @param options - Optional serialization options.
   */
  set(key2, value, options) {
    key2 = this.prefix + key2;
    value = this.serialize(value, options);
    this.getStorage().setDynamicProperty(key2, value);
  }
  /**
   * Removes a value from the storage.
   * @param key - The key to remove.
   */
  drop(key2) {
    key2 = this.prefix + key2;
    this.getStorage().setDynamicProperty(key2);
  }
  /**
   * Clears all values from the storage.
   * This method deletes keys matching the pattern in the main storage.
   * If includeSubStorages is true, it also recursively clears values within each sub-storage,
   * leaving the sub-storage container itself intact.
   * @param pattern - Pattern to match keys against. If omitted, defaults to the storage prefix.
   * @param includeSubStorages - Whether to clear values in sub-storages.
   */
  clear(pattern, includeSubStorages = true) {
    const effectivePattern = pattern ? this.prefix + pattern : this.prefix;
    const keys = this.getStorage().getDynamicPropertyIds();
    const subStorages = this.get("subStorages", false, []);
    for (const key2 of keys) {
      if (key2.startsWith(effectivePattern)) {
        if (subStorages.includes(key2)) continue;
        this.getStorage().setDynamicProperty(key2);
      }
    }
    if (includeSubStorages) {
      for (const sub of subStorages) {
        const subStore = this.getSubStorage(sub);
        subStore.clear(void 0, false);
      }
    }
  }
  /**
   * Gets a value from the storage.
   * @param key - The key to get.
   * @param deserialize - Whether to deserialize the value.
   * @param defaultValue - A default value returned if the key does not exist.
   * @param options - Optional deserialization options.
   * @returns The stored value or the default value.
   */
  get(key2, deserialize = true, defaultValue, options) {
    key2 = this.prefix + key2;
    const value = this.getStorage().getDynamicProperty(key2);
    if (value === void 0) return defaultValue;
    if (typeof value === "string" && deserialize)
      return this.deserialize(value, options);
    return value;
  }
  /**
   * Gets all values from the storage.
   * @param pattern - Pattern to match keys against.
   * @param deserialize - Whether to deserialize the returned values.
   * @param options - Optional deserialization options.
   * @returns Array of key-value pair objects.
   */
  getAll(pattern, deserialize, options) {
    const properties = [];
    const keys = this.getStorage().getDynamicPropertyIds();
    if (!pattern) pattern = this.prefix;
    else pattern = this.prefix + pattern;
    for (let key2 of keys) {
      if (key2.startsWith(pattern)) {
        key2 = key2.slice(this.prefix.length);
        let value = this.get(key2, deserialize, void 0, options);
        properties.push({ [key2]: value });
      }
    }
    return properties;
  }
  /**
   * Retrieves all keys matching a given pattern.
   * @param pattern - The pattern to match keys against.
   * @returns An array of keys (without the prefix).
   */
  getKeys(pattern) {
    const keys = this.getStorage().getDynamicPropertyIds();
    if (!pattern) pattern = this.prefix;
    else pattern = this.prefix + pattern;
    return keys.filter((key2) => key2.startsWith(pattern)).map((key2) => key2.slice(this.prefix.length));
  }
  /**
   * Pushes a value to the end of an array stored in the storage.
   * @param key - The key of the array.
   * @param value - The value to push.
   */
  rPush(key2, value) {
    const property = this.assertArray(key2, true);
    property.push(value);
    this.set(key2, property);
  }
  /**
   * Pushes a value to the beginning of an array stored in the storage.
   * @param key - The key of the array.
   * @param value - The value to push.
   */
  lPush(key2, value) {
    const property = this.assertArray(key2, true);
    property.unshift(value);
    this.set(key2, property);
  }
  /**
   * Pops a value from the end of an array.
   * @param key - The key of the array.
   * @returns The value popped.
   */
  rPop(key2) {
    const property = this.assertArray(key2);
    const value = property.pop();
    this.set(key2, property);
    return value;
  }
  /**
   * Pops a value from the beginning of an array.
   * @param key - The key of the array.
   * @returns The value popped.
   */
  lPop(key2) {
    const property = this.assertArray(key2);
    const value = property.shift();
    this.set(key2, property);
    return value;
  }
  /**
   * Calculates the byte size of a stored value.
   * @param key - The key of the value.
   * @returns The byte length.
   */
  getByteSize(key2) {
    return this.encodeValue(this.get(key2, false)).byteLength;
  }
  /**
   * Retrieves the underlying storage object.
   * @returns The dynamic storage.
   */
  getStorage() {
    return this.storage;
  }
  /**
   * Builds a sub-storage prefix based on a given identifier.
   * @param prefix - The sub-storage identifier.
   * @returns The full prefix.
   */
  getSubStoragePrefix(prefix) {
    return this.prefix + "_" + prefix + "_";
  }
  /**
   * Registers a sub-storage.
   * @param prefix - The sub-storage identifier.
   */
  registerSubStorage(prefix) {
    const subStorages = this.get("subStorages", true, []);
    if (!subStorages.includes(prefix)) {
      subStorages.push(prefix);
      this.set("subStorages", subStorages);
    }
  }
  /**
   * Retrieves a sub-storage.
   * @param prefix - The sub-storage identifier.
   * @returns A new PropertyStorage instance with the updated prefix.
   */
  getSubStorage(prefix) {
    this.registerSubStorage(prefix);
    return new _PropertyStorage(this.storage, this.getSubStoragePrefix(prefix));
  }
  /**
   * Encodes a value to a Uint8Array.
   * @param value - The value to encode.
   * @returns The encoded Uint8Array.
   */
  encodeValue(value) {
    const binStr = decodeURIComponent(encodeURIComponent(value)), arr = new Uint8Array(binStr.length);
    const split = binStr.split("");
    for (let i = 0; i < split.length; i++) {
      arr[i] = split[i].charCodeAt(0);
    }
    return arr;
  }
  /**
   * Serializes a value to a JSON string.
   * @param data - The data to serialize.
   * @param options - Optional serialization options.
   * @returns The serialized string.
   */
  serialize(data, options) {
    if (typeof data !== "string")
      return JSON.stringify(data, options?.replacer, options?.space);
    return data;
  }
  /**
   * Deserializes a JSON string to a value.
   * @param data - The string to deserialize.
   * @param options - Optional deserialization options.
   * @returns The deserialized value.
   */
  deserialize(data, options) {
    try {
      return JSON.parse(data, options?.reviver);
    } catch (ignored) {
      return data;
    }
  }
  /**
   * Ensures that a storage key corresponds to an array.
   * @param key - The key to verify.
   * @param init - Whether to initialize the array if not exists.
   * @returns The array stored at the key.
   */
  assertArray(key2, init = false) {
    let property = this.get(key2);
    if (!property) {
      property = [];
      if (init) this.set(key2, []);
    } else if (!Array.isArray(property)) {
      throw new TypeError(`${key2} is not an array`);
    }
    return property;
  }
  /**
   * Stores multiple key-value pairs.
   * @param pairs - An object with keys and corresponding values.
   * @param options - Optional serialization options.
   */
  storeBulk(pairs, options) {
    for (const key2 in pairs) {
      this.set(key2, pairs[key2], options);
    }
  }
  /**
   * Retrieves multiple keys at once.
   * @param keys - An array of keys.
   * @param deserialize - Whether to deserialize the values.
   * @param options - Optional deserialization options.
   * @returns An array of values.
   */
  fetchBulk(keys, deserialize = true, options) {
    return keys.map((key2) => this.get(key2, deserialize, void 0, options));
  }
  /**
   * Checks whether a key exists.
   * @param key - The key to check.
   * @returns True if exists, false otherwise.
   */
  keyExists(key2) {
    return this.get(key2) !== void 0;
  }
  /**
   * Searches keys matching a given pattern.
   * @param pattern - The pattern to match.
   * @returns An array of matching keys (without the prefix).
   */
  searchKeys(pattern) {
    const allKeys = this.getStorage().getDynamicPropertyIds();
    if (!pattern) return allKeys.map((k) => k.substring(this.prefix.length));
    return allKeys.filter((k) => k.startsWith(this.prefix + pattern)).map((k) => k.substring(this.prefix.length));
  }
};
var CachedStorage = class _CachedStorage extends PropertyStorage {
  /**
   * In-memory cache storage.
   */
  cache = /* @__PURE__ */ new Map();
  /**
   * Sets a value in the storage and caches it.
   * @param key - The key to set.
   * @param value - The value (must be JSON-serializable).
   * @param options - Optional serialization options.
   */
  set(key2, value, options) {
    key2 = this.prefix + key2;
    value = this.serialize(value, options);
    this.getStorage().setDynamicProperty(key2, value);
    this.cache.set(key2, value);
  }
  /**
   * Removes a value from both the storage and the in-memory cache.
   * @param key - The key to remove.
   */
  remove(key2) {
    key2 = this.prefix + key2;
    this.getStorage().setDynamicProperty(key2);
    this.cache.delete(key2);
  }
  /**
   * Clears values from the storage and cache.
   * This method deletes keys matching the pattern in the underlying storage by calling super.clear(),
   * based on the includeSubStorages flag, and then removes matching entries from the in-memory cache.
   * @param pattern - Pattern to match keys against. If omitted, defaults to the storage prefix.
   * @param includeSubStorages - Whether to clear values in sub-storages.
   */
  clear(pattern, includeSubStorages = true) {
    super.clear(pattern, includeSubStorages);
    const effectivePattern = pattern ? this.prefix + pattern : this.prefix;
    for (const key2 of this.cache.keys()) {
      if (key2.startsWith(effectivePattern)) {
        this.cache.delete(key2);
      }
    }
  }
  /**
   * Retrieves a value from the cache or storage.
   * @param key - The key to fetch.
   * @param deserialize - Whether to deserialize the value.
   * @param defaultValue - The default value if the key does not exist.
   * @param options - Optional deserialization options.
   * @returns The fetched value.
   */
  get(key2, deserialize = true, defaultValue, options) {
    key2 = this.prefix + key2;
    let value = this.cache.get(key2);
    if (value === void 0) value = this.getStorage().getDynamicProperty(key2);
    if (value === void 0) return defaultValue;
    if (typeof value === "string" && deserialize)
      return this.deserialize(value, options);
    return value;
  }
  /**
   * Retrieves a sub-storage instance with a given prefix.
   * @param prefix - The sub-storage identifier.
   * @returns A new CachedStorage instance.
   */
  getSubStorage(prefix) {
    this.registerSubStorage(prefix);
    return new _CachedStorage(
      this.getStorage(),
      this.getSubStoragePrefix(prefix)
    );
  }
};

// data/modules/nautical_perfume/constants.ts
var NAUTICAL_PERFUME_DURATION_TICKS = 3600;
var NAUTICAL_PERFUME_PARTICLE_INTERVAL_TICKS = 5;
var NAUTICAL_PERFUME_AGGRO_DROP_RADIUS = 16;
var NAUTICAL_PERFUME_SCATTER_INTERVAL_TICKS = 10;
var NAUTICAL_PERFUME_SCATTER_RADIUS = 6;
var NAUTICAL_PERFUME_SCATTER_HORIZONTAL_STRENGTH = 0.6;
var NAUTICAL_PERFUME_SCATTER_VERTICAL_STRENGTH = 0;
var NAUTICAL_PERFUME_SCATTER_PROBABILITY = 0.4;

// data/modules/nautical_perfume/perfume.ts
var TARGET_LOST_EVENTS = {
  "mythicus_blp:anglerfish": "mythicus_blp:target_lost",
  "mythicus_blp:deep_sea_dolphin": "mythicus_blp:on_calm",
  "mythicus_blp:deep_sea_drowned": "mythicus_blp:lost_target",
  "mythicus_blp:deep_sea_nautilus": "mythicus_blp:target_lost",
  "mythicus_blp:deep_sea_pufferfish": "mythicus_blp:target_lost",
  "mythicus_blp:deep_sea_salmon": "mythicus_blp:target_lost",
  "mythicus_blp:deep_sea_turtle": "mythicus_blp:start_crab_to_turtle"
};
var DEEP_SEA_TYPE_IDS = Object.keys(TARGET_LOST_EVENTS);
function applyPerfume(player) {
  player.addTag(TAG_PERFUMED);
  new PropertyStorage(player).set(STORAGE_PERFUME_REMAINING, NAUTICAL_PERFUME_DURATION_TICKS);
  for (const typeId of DEEP_SEA_TYPE_IDS) {
    const event = TARGET_LOST_EVENTS[typeId];
    if (!event) continue;
    const nearby = safeGetEntities(player.dimension, {
      type: typeId,
      location: player.location,
      maxDistance: NAUTICAL_PERFUME_AGGRO_DROP_RADIUS
    });
    for (const entity of nearby) {
      try {
        entity.triggerEvent(event);
      } catch {
      }
    }
  }
}
function removePerfume(player) {
  player.removeTag(TAG_PERFUMED);
  new PropertyStorage(player).drop(STORAGE_PERFUME_REMAINING);
}
function scatterDeepSeaMobs(player) {
  const origin = player.location;
  const dim = player.dimension;
  const candidates = [
    ...safeGetEntities(dim, {
      families: ["mythicus_blp_mob"],
      location: origin,
      maxDistance: NAUTICAL_PERFUME_SCATTER_RADIUS
    }),
    ...safeGetEntities(dim, {
      type: "mythicus_blp:deep_sea_drowned",
      location: origin,
      maxDistance: NAUTICAL_PERFUME_SCATTER_RADIUS
    }),
    ...safeGetEntities(dim, {
      type: "mythicus_blp:deep_sea_turtle",
      location: origin,
      maxDistance: NAUTICAL_PERFUME_SCATTER_RADIUS
    })
  ];
  const seen = /* @__PURE__ */ new Set();
  for (const mob of candidates) {
    if (!mob.isValid) continue;
    if (seen.has(mob.id)) continue;
    seen.add(mob.id);
    if (Math.random() >= NAUTICAL_PERFUME_SCATTER_PROBABILITY) continue;
    const view = mob.getViewDirection();
    const vhLen = Math.hypot(view.x, view.z);
    let nx;
    let nz;
    if (vhLen < 1e-4) {
      const dx = mob.location.x - origin.x;
      const dz = mob.location.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1e-4) continue;
      nx = dx / dist;
      nz = dz / dist;
    } else {
      nx = view.x / vhLen;
      nz = view.z / vhLen;
    }
    mob.applyImpulse({
      x: nx * NAUTICAL_PERFUME_SCATTER_HORIZONTAL_STRENGTH,
      y: NAUTICAL_PERFUME_SCATTER_VERTICAL_STRENGTH,
      z: nz * NAUTICAL_PERFUME_SCATTER_HORIZONTAL_STRENGTH
    });
  }
}
function tickScatter() {
  for (const player of world50.getPlayers()) {
    if (!player.hasTag(TAG_PERFUMED)) continue;
    const mode = player.getGameMode();
    if (mode === GameMode7.Creative || mode === GameMode7.Spectator) continue;
    scatterDeepSeaMobs(player);
  }
}
function tickPerfume() {
  for (const player of world50.getPlayers()) {
    if (!player.hasTag(TAG_PERFUMED)) continue;
    const store = new PropertyStorage(player);
    const remainingRaw = store.get(STORAGE_PERFUME_REMAINING, true, 0);
    const remaining = typeof remainingRaw === "number" ? remainingRaw : 0;
    if (remaining <= 0) {
      showPerfumeActionBar(player, 0);
      removePerfume(player);
      continue;
    }
    store.set(STORAGE_PERFUME_REMAINING, remaining - NAUTICAL_PERFUME_PARTICLE_INTERVAL_TICKS);
    if (Math.random() < 0.65) {
      safeSpawnParticle(player.dimension, PARTICLE_NAUTICAL_PERFUME_AURA, player.location);
    }
    showPerfumeActionBar(player, remaining);
  }
}
function showPerfumeActionBar(player, remainingTicks) {
  const equippable = player.getComponent(EntityComponentTypes7.Equippable);
  const mainhand = equippable?.getEquipment(EquipmentSlot6.Mainhand);
  if (mainhand?.typeId !== ITEM_NAUTICAL_PERFUME) return;
  const seconds = Math.max(0, Math.ceil(remainingTicks / 20));
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const timeStr = `${minutes}:${secs.toString().padStart(2, "0")}`;
  player.onScreenDisplay.setActionBar({
    translate: "mythicus_blp.nautical_perfume.action.duration",
    with: [timeStr]
  });
}
var perfumeUseComponent = {
  onConsume(event) {
    const source = event.source;
    if (!(source instanceof Player39)) return;
    applyPerfume(source);
  }
};
system44.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
  itemComponentRegistry.registerCustomComponent("mythicus_blp:nautical_perfume_use", perfumeUseComponent);
});
system44.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id !== `${SCRIPTEVENT_NAMESPACE}:nautical_perfume`) return;
  const player = event.sourceEntity;
  if (!player || !(player instanceof Player39)) return;
  const args = (event.message ?? "").trim().split(/\s+/);
  const subCommand = args[0]?.toLowerCase();
  if (subCommand === "clear") {
    if (player.hasTag(TAG_PERFUMED)) {
      removePerfume(player);
      player.sendMessage("\xA7a[Perfume] Nautical Perfume effect cleared.");
    } else {
      player.sendMessage("\xA7e[Perfume] No active effect to clear.");
    }
  } else if (subCommand === "apply") {
    applyPerfume(player);
    player.sendMessage(`\xA7a[Perfume] Nautical Perfume applied for ${(NAUTICAL_PERFUME_DURATION_TICKS / 20).toFixed(0)}s.`);
  } else {
    player.sendMessage("\xA7e[Perfume] Commands:");
    player.sendMessage(`\xA77  /scriptevent ${SCRIPTEVENT_NAMESPACE}:nautical_perfume clear`);
    player.sendMessage(`\xA77  /scriptevent ${SCRIPTEVENT_NAMESPACE}:nautical_perfume apply`);
  }
});
world50.afterEvents.entityDie.subscribe((event) => {
  if (!(event.deadEntity instanceof Player39)) return;
  const player = event.deadEntity;
  if (!player.hasTag(TAG_PERFUMED)) return;
  removePerfume(player);
});
system44.runInterval(tickPerfume, NAUTICAL_PERFUME_PARTICLE_INTERVAL_TICKS);
system44.runInterval(tickScatter, NAUTICAL_PERFUME_SCATTER_INTERVAL_TICKS);

// data/modules/anchor/anchor_altar.ts
import {
  EntityComponentTypes as EntityComponentTypes10,
  EquipmentSlot as EquipmentSlot8,
  system as system46,
  world as world52
} from "@minecraft/server";

// data/modules/anchor/altar_state.ts
import { ItemStack as ItemStack7, world as world51 } from "@minecraft/server";

// data/modules/anchor/registry.ts
function book(id) {
  return `${NAMESPACE}:${id}`;
}
function lang(id) {
  return `${NAMESPACE}.enchantment.${id}`;
}
function desc(id) {
  return `${NAMESPACE}.enchantment.${id}.description`;
}
function entry(id, kind) {
  return {
    id,
    kind,
    displayLangKey: lang(id),
    descriptionLangKey: desc(id),
    bookItemId: book(id)
  };
}
var ENCHANTS = [
  entry(ENCHANT_VEIN_MINING, "mining"),
  entry(ENCHANT_UNDERTOW, "combat"),
  entry(ENCHANT_TORRENT, "utility"),
  entry(ENCHANT_SOULBOUND, "utility"),
  entry(ENCHANT_DEEP_HARVEST, "combat"),
  entry(ENCHANT_CRUSHING_DEPTHS, "combat"),
  entry(ENCHANT_DREDGE, "mining"),
  entry(ENCHANT_WEIGHTED, "mining")
];
var BY_ID = new Map(ENCHANTS.map((e) => [e.id, e]));
var BY_BOOK = new Map(ENCHANTS.map((e) => [e.bookItemId, e]));
function getEnchantById(id) {
  return BY_ID.get(id);
}
function getEnchantByBookId(bookItemId) {
  return BY_BOOK.get(bookItemId);
}

// data/modules/anchor/enchant_store.ts
function storage(item) {
  return new PropertyStorage(item);
}
function getEnchants(item) {
  const raw = storage(item).get(STORAGE_ANCHOR_ENCHANTS, true, []);
  return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
}
function setEnchants(item, ids) {
  const filtered = ENCHANTS.map((e) => e.id).filter((id) => ids.includes(id));
  storage(item).set(STORAGE_ANCHOR_ENCHANTS, filtered);
  rebuildLore(item, filtered);
}
function rebuildLore(item, ids) {
  const list = ids ?? getEnchants(item);
  const lore = list.map((id) => getEnchantById(id)).filter((e) => !!e).map((e) => ({ rawtext: [{ text: "\xA7r\xA7b" }, { translate: e.displayLangKey }, { text: "\xA7r" }] }));
  item.setLore(lore);
}

// data/modules/anchor/util/anchor_checks.ts
import {
  EntityComponentTypes as EntityComponentTypes8,
  EquipmentSlot as EquipmentSlot7
} from "@minecraft/server";
function isAnchor(item) {
  if (!item) return false;
  if (item.typeId === ITEM_ANCHOR) return true;
  return item.hasTag(TAG_ANCHOR);
}
function isEldritchBook(item) {
  if (!item) return false;
  return item.hasTag(TAG_ELDRITCH_BOOK);
}
function getMainhand(player) {
  if (!player?.isValid) return void 0;
  const eq = player.getComponent(EntityComponentTypes8.Equippable);
  return eq?.getEquipment(EquipmentSlot7.Mainhand);
}
function setMainhand(player, item) {
  if (!player?.isValid) return;
  const eq = player.getComponent(EntityComponentTypes8.Equippable);
  eq?.setEquipment(EquipmentSlot7.Mainhand, item);
}
function getMainhandAnchor(player) {
  if (!player?.isValid) return void 0;
  const item = getMainhand(player);
  return isAnchor(item) ? item : void 0;
}
function isUnderwater2(entity) {
  if (!entity?.isValid) return false;
  const head = entity.getHeadLocation();
  const block = safeGetBlock(entity.dimension, {
    x: Math.floor(head.x),
    y: Math.floor(head.y),
    z: Math.floor(head.z)
  });
  if (!block) return false;
  if (!block.isValid) return false;
  return block.typeId === MinecraftBlockTypes.Water || block.typeId === MinecraftBlockTypes.FlowingWater;
}
function forwardVector(rotation) {
  const yaw = rotation.y * Math.PI / 180;
  const pitch = rotation.x * Math.PI / 180;
  return {
    x: -Math.sin(yaw) * Math.cos(pitch),
    y: -Math.sin(pitch),
    z: Math.cos(yaw) * Math.cos(pitch)
  };
}
function blockKey(block) {
  return `${block.location.x}:${block.location.y}:${block.location.z}`;
}

// data/modules/anchor/altar_state.ts
function altarStorage() {
  return new CachedStorage(world51, STORAGE_ALTAR_NS);
}
function key(block) {
  return `${STORAGE_ALTAR_ANCHOR_KEY}:${blockKey(block)}`;
}
function storeAnchor(block, anchor) {
  const data = {
    enchants: getEnchants(anchor)
  };
  altarStorage().set(key(block), data);
}
function loadAnchor(block) {
  const data = altarStorage().get(key(block), true, void 0);
  if (!data) return void 0;
  return { enchants: Array.isArray(data.enchants) ? data.enchants : [] };
}
function updateAnchorEnchants(block, enchants) {
  altarStorage().set(key(block), { enchants });
}
function clearStoredAnchor(block) {
  altarStorage().drop(key(block));
}
function reconstructAnchor(stored) {
  const stack = new ItemStack7(ITEM_ANCHOR, 1);
  setEnchants(stack, stored.enchants);
  if (stored.enchants.includes(ENCHANT_SOULBOUND)) {
    stack.keepOnDeath = true;
  }
  return stack;
}

// data/modules/anchor/altar_ui.ts
import { EntityComponentTypes as EntityComponentTypes9, system as system45 } from "@minecraft/server";
import { ActionFormData as ActionFormData2 } from "@minecraft/server-ui";

// data/modules/anchor/can_apply.ts
function canApplyEnchant(player, block, heldItem, appliedEnchants) {
  if (!player?.isValid) return { ok: false, reason: "block_broken" };
  if (!block?.isValid) return { ok: false, reason: "block_broken" };
  if (!heldItem) return { ok: false, reason: "empty_hand" };
  if (!isEldritchBook(heldItem)) return { ok: false, reason: "wrong_item" };
  if (!appliedEnchants) return { ok: false, reason: "no_anchor" };
  const def = getEnchantByBookId(heldItem.typeId);
  if (!def) return { ok: false, reason: "wrong_item" };
  if (appliedEnchants.includes(def.id)) return { ok: false, reason: "already_applied" };
  return { ok: true };
}
function canPlaceAnchor(player, block, heldItem, altarHasAnchor) {
  if (!player?.isValid) return { ok: false, reason: "block_broken" };
  if (!block?.isValid) return { ok: false, reason: "block_broken" };
  if (!heldItem) return { ok: false, reason: "empty_hand" };
  if (!isAnchor(heldItem)) return { ok: false, reason: "wrong_item" };
  if (altarHasAnchor) return { ok: false, reason: "altar_occupied" };
  return { ok: true };
}
function canRetrieve(player, block, altarHasAnchor) {
  if (!player?.isValid) return { ok: false, reason: "block_broken" };
  if (!block?.isValid) return { ok: false, reason: "block_broken" };
  if (!altarHasAnchor) return { ok: false, reason: "no_anchor" };
  return { ok: true };
}

// data/modules/anchor/feedback.ts
var SOUND_BY_EVENT = {
  ["place" /* Place */]: "sound.mythicus_blp.anchor_altar.place",
  ["apply" /* Apply */]: "sound.mythicus_blp.anchor_altar.apply",
  ["fail" /* Fail */]: "sound.mythicus_blp.anchor_altar.fail",
  ["deny" /* Deny */]: "sound.mythicus_blp.anchor_altar.deny",
  ["retrieve" /* Retrieve */]: "sound.mythicus_blp.anchor_altar.retrieve",
  ["remove" /* Remove */]: "sound.mythicus_blp.anchor_altar.retrieve",
  ["break" /* Break */]: "sound.mythicus_blp.anchor_altar.break",
  ["open" /* OpenUI */]: "sound.mythicus_blp.anchor_altar.open"
};
var PARTICLE_BY_EVENT = {
  ["place" /* Place */]: "minecraft:villager_happy",
  ["apply" /* Apply */]: "mythicus_blp:altar_enchant",
  ["fail" /* Fail */]: "minecraft:critical_hit_emitter",
  ["deny" /* Deny */]: "minecraft:critical_hit_emitter",
  ["retrieve" /* Retrieve */]: "mythicus_blp:altar_enchant",
  ["remove" /* Remove */]: "mythicus_blp:altar_disenchant",
  ["break" /* Break */]: "minecraft:explosion_manager"
};
function playAltarSound(player, event) {
  if (!player?.isValid) return;
  const soundId = SOUND_BY_EVENT[event];
  player.playSound(soundId);
  if (DEBUG_FEEDBACK) {
    console.warn(JSON.stringify({ kind: "altar.sound", event, player: player.name }));
  }
}
function sendAltarActionbar(player, key2, args) {
  if (!player?.isValid) return;
  const translateNode = { translate: "mythicus_blp.anchor_altar.action." + key2, with: args ?? [] };
  const msg = { rawtext: [{ translate: "mythicus_blp.anchor_altar.prefix" }, translateNode] };
  player.onScreenDisplay.setActionBar(msg);
  if (DEBUG_FEEDBACK) {
    console.warn(JSON.stringify({ kind: "altar.actionbar", key: key2, args, player: player.name }));
  }
}
function spawnAltarParticle(dimension, location, event) {
  if (!dimension) return;
  const particleId = PARTICLE_BY_EVENT[event];
  if (!particleId) return;
  safeSpawnParticle(dimension, particleId, location);
  if (DEBUG_FEEDBACK) {
    console.warn(JSON.stringify({ kind: "altar.particle", event }));
  }
}

// data/modules/anchor/altar_ui.ts
var RETRIEVE_MAX_DIST_SQ = 16;
var RETRIEVE_CHECK_INTERVAL_TICKS = 10;
var RETRIEVE_DROP_DELAY_TICKS = 5;
var CLOSE_ICON_PATH = "textures/mythicus/blp/ui/close";
var ANCHOR_ICON_PATH = "textures/mythicus/blp/items/weapons/ancient_anchor_icon";
var ENCHANT_BOOK_ICON_PATH = "textures/mythicus/blp/items/armor/deep_sea_enchantment_book";
var REMOVE_ICON_PATH = "textures/mythicus/blp/items/resources/ancient_soul";
function distSq(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}
function startProximityWatch(player, block) {
  const altarCenter = block.center();
  const altarDimensionId = block.dimension.id;
  let cancelled = false;
  const intervalId = system45.runInterval(() => {
    if (!player?.isValid) {
      cancelled = true;
      system45.clearRun(intervalId);
      return;
    }
    const blockInvalid = !block?.isValid;
    const dimMismatch = player.dimension.id !== altarDimensionId;
    const tooFar = !blockInvalid && distSq(player.location, altarCenter) > RETRIEVE_MAX_DIST_SQ;
    if (blockInvalid || dimMismatch || tooFar) {
      cancelled = true;
      system45.clearRun(intervalId);
      sendAltarActionbar(player, "too_far");
    }
  }, RETRIEVE_CHECK_INTERVAL_TICKS);
  return {
    isCancelled: () => cancelled,
    stop: () => system45.clearRun(intervalId)
  };
}
function enchantNameLine(def) {
  return [
    { text: "\xA77- \xA7b" },
    { translate: def.displayLangKey },
    { text: "\xA7r\n" }
  ];
}
function ejectAnchorFromAltar(player, block) {
  const reloaded = loadAnchor(block);
  if (!reloaded) return false;
  const anchorItem = reconstructAnchor(reloaded);
  clearStoredAnchor(block);
  const perm = block.permutation.withState(BLOCK_STATE_HAS_ANCHOR, false);
  block.setPermutation(perm);
  playAltarSound(player, "retrieve" /* Retrieve */);
  const center = block.center();
  const dropLoc = { x: center.x, y: block.location.y + 1, z: center.z };
  const dim = block.dimension;
  system45.runTimeout(() => {
    safeSpawnItem(dim, anchorItem, dropLoc);
  }, RETRIEVE_DROP_DELAY_TICKS);
  return true;
}
function showRetrievePrompt(player, block) {
  if (!player?.isValid || !block?.isValid) return;
  playAltarSound(player, "open" /* OpenUI */);
  const stored = loadAnchor(block);
  const enchants = stored?.enchants ?? [];
  const hasEnchants = enchants.length > 0;
  const bodyNodes = [];
  if (hasEnchants) {
    bodyNodes.push({ translate: "ui.mythicus_blp.anchor_altar.body.applied" }, { text: "\n" });
    for (const id of enchants) {
      const def = getEnchantById(id);
      if (!def) continue;
      bodyNodes.push(...enchantNameLine(def));
    }
  } else {
    bodyNodes.push({ translate: "ui.mythicus_blp.anchor_altar.body.empty" });
  }
  const body = { rawtext: bodyNodes };
  const form = new ActionFormData2().title({ translate: "ui.mythicus_blp.anchor_altar.title" }).body(body).button({ translate: "ui.mythicus_blp.anchor_altar.button.retrieve" }, ANCHOR_ICON_PATH);
  if (hasEnchants) {
    form.button({ translate: "ui.mythicus_blp.anchor_altar.button.remove" }, REMOVE_ICON_PATH);
  }
  form.button({ translate: "ui.mythicus_blp.anchor_altar.button.cancel" }, CLOSE_ICON_PATH);
  const watch = startProximityWatch(player, block);
  system45.run(() => {
    form.show(player).then((res) => {
      watch.stop();
      if (watch.isCancelled()) return;
      if (res.canceled || res.selection === void 0) return;
      if (!player?.isValid || !block?.isValid) return;
      if (res.selection === 0) {
        if (ejectAnchorFromAltar(player, block)) {
          sendAltarActionbar(player, "retrieved");
        }
        return;
      }
      if (hasEnchants && res.selection === 1) {
        showRemoveSelection(player, block);
        return;
      }
    }).catch(() => watch.stop());
  });
}
function showRemoveSelection(player, block) {
  if (!player?.isValid || !block?.isValid) return;
  const stored = loadAnchor(block);
  if (!stored || stored.enchants.length === 0) {
    sendAltarActionbar(player, "no_enchants_to_remove");
    return;
  }
  playAltarSound(player, "open" /* OpenUI */);
  const body = {
    rawtext: [{ translate: "ui.mythicus_blp.anchor_altar.body.remove_select" }]
  };
  const form = new ActionFormData2().title({ translate: "ui.mythicus_blp.anchor_altar.title" }).body(body);
  const ids = [];
  for (const id of stored.enchants) {
    const def = getEnchantById(id);
    if (!def) continue;
    ids.push(id);
    form.button({ rawtext: [{ text: "\xA7b" }, { translate: def.displayLangKey }] }, ENCHANT_BOOK_ICON_PATH);
  }
  form.button({ translate: "ui.mythicus_blp.anchor_altar.button.cancel" }, CLOSE_ICON_PATH);
  const watch = startProximityWatch(player, block);
  system45.run(() => {
    form.show(player).then((res) => {
      watch.stop();
      if (watch.isCancelled()) return;
      if (res.canceled || res.selection === void 0) return;
      if (!player?.isValid || !block?.isValid) return;
      const idx = res.selection;
      if (idx < 0 || idx >= ids.length) return;
      showRemoveConfirmation(player, block, ids[idx]);
    }).catch(() => watch.stop());
  });
}
function showRemoveConfirmation(player, block, enchantId) {
  if (!player?.isValid || !block?.isValid) return;
  const def = getEnchantById(enchantId);
  if (!def) return;
  playAltarSound(player, "open" /* OpenUI */);
  const body = {
    rawtext: [
      {
        translate: "ui.mythicus_blp.anchor_altar.body.remove_confirm",
        with: { rawtext: [{ translate: def.displayLangKey }] }
      },
      { text: "\n\n" },
      { translate: "ui.mythicus_blp.anchor_altar.body.remove_effect_label" },
      { text: "\n\xA77" },
      { translate: def.descriptionLangKey },
      { text: "\xA7r\n\n" },
      { translate: "ui.mythicus_blp.anchor_altar.body.remove_warning" }
    ]
  };
  const form = new ActionFormData2().title({ translate: "ui.mythicus_blp.anchor_altar.title" }).body(body).button({ translate: "ui.mythicus_blp.anchor_altar.button.remove_confirm" }, REMOVE_ICON_PATH).button({ translate: "ui.mythicus_blp.anchor_altar.button.cancel" }, CLOSE_ICON_PATH);
  const watch = startProximityWatch(player, block);
  system45.run(() => {
    form.show(player).then((res) => {
      watch.stop();
      if (watch.isCancelled()) return;
      if (res.canceled || res.selection === void 0) return;
      if (res.selection !== 0) return;
      if (!player?.isValid || !block?.isValid) return;
      const reloaded = loadAnchor(block);
      if (!reloaded) {
        sendAltarActionbar(player, "no_anchor");
        return;
      }
      if (!reloaded.enchants.includes(enchantId)) return;
      const updated = reloaded.enchants.filter((id) => id !== enchantId);
      updateAnchorEnchants(block, updated);
      playAltarSound(player, "remove" /* Remove */);
      spawnAltarParticle(block.dimension, block.center(), "remove" /* Remove */);
      const args = { rawtext: [{ translate: def.displayLangKey }] };
      sendAltarActionbar(player, "removed", args);
    }).catch(() => watch.stop());
  });
}
function showApplyConfirmation(player, block, book2) {
  if (!player?.isValid || !block?.isValid) return;
  const def = getEnchantByBookId(book2.typeId);
  if (!def) {
    sendAltarActionbar(player, "wrong_item");
    return;
  }
  const stored = loadAnchor(block);
  if (!stored) {
    sendAltarActionbar(player, "no_anchor");
    return;
  }
  playAltarSound(player, "open" /* OpenUI */);
  const alreadyApplied = stored.enchants.includes(def.id);
  const currentSection = [];
  if (stored.enchants.length > 0) {
    currentSection.push({ translate: "ui.mythicus_blp.anchor_altar.body.apply_current" }, { text: "\n" });
    for (const id of stored.enchants) {
      const cur = getEnchantById(id);
      if (!cur) continue;
      currentSection.push(...enchantNameLine(cur));
    }
  } else {
    currentSection.push({ translate: "ui.mythicus_blp.anchor_altar.body.empty" }, { text: "\n" });
  }
  if (alreadyApplied) {
    const body2 = {
      rawtext: [
        ...currentSection,
        { text: "\n" },
        {
          translate: "ui.mythicus_blp.anchor_altar.body.apply_already",
          with: { rawtext: [{ translate: def.displayLangKey }] }
        },
        { text: "\n" },
        { translate: "ui.mythicus_blp.anchor_altar.body.apply_already_hint" }
      ]
    };
    const infoForm = new ActionFormData2().title({ translate: "ui.mythicus_blp.anchor_altar.title" }).body(body2).button({ translate: "ui.mythicus_blp.anchor_altar.button.retrieve" }, ANCHOR_ICON_PATH).button({ translate: "ui.mythicus_blp.anchor_altar.button.cancel" }, CLOSE_ICON_PATH);
    const watch2 = startProximityWatch(player, block);
    system45.run(() => {
      infoForm.show(player).then((res) => {
        watch2.stop();
        if (watch2.isCancelled()) return;
        if (res.canceled || res.selection !== 0) return;
        if (!player?.isValid || !block?.isValid) return;
        if (ejectAnchorFromAltar(player, block)) {
          sendAltarActionbar(player, "retrieved");
        }
      }).catch(() => watch2.stop());
    });
    return;
  }
  const body = {
    rawtext: [
      ...currentSection,
      { text: "\n" },
      { translate: "ui.mythicus_blp.anchor_altar.body.apply_incoming" },
      { text: "\n\xA7b" },
      { translate: def.displayLangKey },
      { text: "\xA7r\n\xA77" },
      { translate: def.descriptionLangKey },
      { text: "\xA7r" }
    ]
  };
  const form = new ActionFormData2().title({ translate: "ui.mythicus_blp.anchor_altar.title" }).body(body).button({ translate: "ui.mythicus_blp.anchor_altar.button.apply" }, ENCHANT_BOOK_ICON_PATH).button({ translate: "ui.mythicus_blp.anchor_altar.button.cancel" }, CLOSE_ICON_PATH);
  const watch = startProximityWatch(player, block);
  system45.run(() => {
    form.show(player).then((res) => {
      watch.stop();
      if (watch.isCancelled()) return;
      if (res.canceled || res.selection !== 0) return;
      if (!player?.isValid || !block?.isValid) return;
      const reloaded = loadAnchor(block);
      const recheck = canApplyEnchant(player, block, book2, reloaded?.enchants);
      if (!recheck.ok) {
        playAltarSound(player, "deny" /* Deny */);
        const args = { rawtext: [{ translate: def.displayLangKey }] };
        sendAltarActionbar(player, recheck.reason, args);
        return;
      }
      if (!reloaded) return;
      const updated = [...reloaded.enchants, def.id];
      updateAnchorEnchants(block, updated);
      consumeOneFromMainhand(player);
      playAltarSound(player, "apply" /* Apply */);
      spawnAltarParticle(block.dimension, block.center(), "apply" /* Apply */);
      const appliedArgs = { rawtext: [{ translate: def.displayLangKey }] };
      sendAltarActionbar(player, "applied", appliedArgs);
      ejectAnchorFromAltar(player, block);
    }).catch(() => watch.stop());
  });
}
function consumeOneFromMainhand(player) {
  if (!player?.isValid) return;
  const inv = player.getComponent(EntityComponentTypes9.Inventory);
  const container = inv?.container;
  if (!container) return;
  const slotIdx = player.selectedSlotIndex;
  const slot = container.getSlot(slotIdx);
  const current = slot.getItem();
  if (!current) return;
  if (current.amount <= 1) {
    slot.setItem(void 0);
  } else {
    current.amount -= 1;
    slot.setItem(current);
  }
}

// data/modules/anchor/anchor_altar.ts
var altarBusy = /* @__PURE__ */ new Map();
function altarKey(block) {
  const loc = block.location;
  return `${Math.floor(loc.x)},${Math.floor(loc.y)},${Math.floor(loc.z)}`;
}
function hasAnchor(block) {
  const state = block.permutation.getState(BLOCK_STATE_HAS_ANCHOR);
  return state === true;
}
function setHasAnchorState(block, value) {
  block.setPermutation(block.permutation.withState(BLOCK_STATE_HAS_ANCHOR, value));
}
var altarComponent = {
  onPlayerInteract(event) {
    const { block, player } = event;
    if (!player?.isValid || !block?.isValid) return;
    const lockKey = altarKey(block);
    const now = system46.currentTick;
    const busyUntil = altarBusy.get(lockKey) ?? 0;
    if (now < busyUntil) {
      playAltarSound(player, "deny" /* Deny */);
      sendAltarActionbar(player, "concurrent_locked");
      return;
    }
    altarBusy.set(lockKey, now + 2);
    const equippable = player.getComponent(EntityComponentTypes10.Equippable);
    const offhand = equippable?.getEquipment(EquipmentSlot8.Offhand);
    const mainhand = getMainhand(player);
    const altarHasAnchor = hasAnchor(block);
    if (!mainhand && offhand && (isAnchor(offhand) || isEldritchBook(offhand))) {
      playAltarSound(player, "deny" /* Deny */);
      sendAltarActionbar(player, "use_mainhand");
      return;
    }
    if (!altarHasAnchor) {
      const mainhandIsBook = !!mainhand && isEldritchBook(mainhand);
      if (mainhandIsBook) {
        playAltarSound(player, "fail" /* Fail */);
        sendAltarActionbar(player, "no_anchor");
        return;
      }
      const result2 = canPlaceAnchor(player, block, mainhand, false);
      if (!result2.ok) {
        playAltarSound(player, "deny" /* Deny */);
        sendAltarActionbar(player, result2.reason);
        return;
      }
      const anchorItem = mainhand;
      system46.run(() => {
        storeAnchor(block, anchorItem);
        setMainhand(player, void 0);
        setHasAnchorState(block, true);
        playAltarSound(player, "place" /* Place */);
        spawnAltarParticle(block.dimension, block.center(), "place" /* Place */);
      });
      return;
    }
    if (!mainhand) {
      const result2 = canRetrieve(player, block, altarHasAnchor);
      if (!result2.ok) {
        playAltarSound(player, "deny" /* Deny */);
        sendAltarActionbar(player, result2.reason);
        return;
      }
      showRetrievePrompt(player, block);
      return;
    }
    if (isEldritchBook(mainhand)) {
      const stored = loadAnchor(block);
      const result2 = canApplyEnchant(player, block, mainhand, stored?.enchants);
      if (!result2.ok && result2.reason !== "already_applied") {
        playAltarSound(player, "deny" /* Deny */);
        const def = getEnchantByBookId(mainhand.typeId);
        const args = def ? { rawtext: [{ translate: def.displayLangKey }] } : void 0;
        sendAltarActionbar(player, result2.reason, args);
        return;
      }
      system46.run(() => {
        showApplyConfirmation(player, block, mainhand);
      });
      return;
    }
    if (isAnchor(mainhand)) {
      playAltarSound(player, "deny" /* Deny */);
      sendAltarActionbar(player, "retrieve_first");
      return;
    }
    const result = canRetrieve(player, block, altarHasAnchor);
    if (!result.ok) {
      playAltarSound(player, "deny" /* Deny */);
      sendAltarActionbar(player, result.reason);
      return;
    }
    showRetrievePrompt(player, block);
  },
  onPlayerBreak(event) {
    const { block, dimension, brokenBlockPermutation } = event;
    altarBusy.delete(altarKey(block));
    const hadAnchor = brokenBlockPermutation.getState(BLOCK_STATE_HAS_ANCHOR) === true;
    if (!hadAnchor) return;
    const stored = loadAnchor(block);
    clearStoredAnchor(block);
    if (!stored) return;
    const anchor = reconstructAnchor(stored);
    const spawnLoc = block.center();
    system46.run(() => safeSpawnItem(dimension, anchor, spawnLoc));
  }
};
system46.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("mythicus_blp:anchor_altar_enchant", altarComponent);
});
world52.afterEvents.blockExplode.subscribe((event) => {
  const block = event.block;
  if (block.typeId !== "mythicus_blp:anchor_altar") return;
  altarBusy.delete(altarKey(block));
  const stored = loadAnchor(block);
  if (!stored) return;
  const anchor = reconstructAnchor(stored);
  safeSpawnItem(block.dimension, anchor, block.center());
  clearStoredAnchor(block);
});
world52.afterEvents.pistonActivate.subscribe((event) => {
  const attached = event.piston.getAttachedBlocks();
  for (const b of attached) {
    if (!b?.isValid) continue;
    if (b.typeId !== "mythicus_blp:anchor_altar") continue;
    altarBusy.delete(altarKey(b));
    const stored = loadAnchor(b);
    if (!stored) continue;
    const anchor = reconstructAnchor(stored);
    safeSpawnItem(b.dimension, anchor, b.center());
    clearStoredAnchor(b);
  }
});

// data/modules/anchor/anchor_item.ts
import { Player as Player43, system as system48 } from "@minecraft/server";

// data/modules/anchor/constants.ts
var TORRENT_COOLDOWN_TICKS = 60;
var VEIN_MINING_CAP = 64;
var VEIN_MINING_RADIUS = 10;
var VEIN_MINING_BREAK_DELAY_TICKS = 1;
var SWIM_MINE_REACH = 10;
var SWIM_MINE_BASELINE_TICKS = 20;
var SWIM_MINE_BASELINE_HELD_TICKS = 8;
var SWIM_MINE_ACTIVITY_WINDOW_TICKS = 10;

// data/modules/anchor/handlers/torrent.ts
import { EntityDamageCause as EntityDamageCause2, system as system47 } from "@minecraft/server";
var DASH_HORIZONTAL_STRENGTH = 5.6;
var DASH_VERTICAL_STRENGTH = 0.35;
var DASH_UPWARD_BOOST = 1.2;
var DASH_DAMAGE = 6;
var DASH_RADIUS = 2.2;
var DASH_HIT_TICKS = 12;
var cooldownDisplays = /* @__PURE__ */ new Map();
function cdStore(player) {
  return new PropertyStorage(player);
}
function startTorrentCooldownDisplay(player, endTick) {
  if (!player?.isValid) return;
  const playerId = player.id;
  if (cooldownDisplays.has(playerId)) return;
  const intervalId = system47.runInterval(() => {
    if (!player?.isValid) {
      system47.clearRun(intervalId);
      cooldownDisplays.delete(playerId);
      return;
    }
    if (!getMainhandAnchor(player)) {
      system47.clearRun(intervalId);
      cooldownDisplays.delete(playerId);
      clearActionBar(player);
      return;
    }
    const remaining = endTick - system47.currentTick;
    if (remaining <= 0) {
      displayCooldownBar(player, 1);
      system47.runTimeout(() => {
        if (player?.isValid) {
          clearActionBar(player);
        }
      }, 10);
      system47.clearRun(intervalId);
      cooldownDisplays.delete(playerId);
      return;
    }
    const elapsed = TORRENT_COOLDOWN_TICKS - remaining;
    const progress = elapsed / TORRENT_COOLDOWN_TICKS;
    displayCooldownBar(player, progress);
  }, 2);
  cooldownDisplays.set(playerId, intervalId);
}
function torrentDash(player) {
  if (!player?.isValid) return;
  const now = system47.currentTick;
  const lastRaw = cdStore(player).get(STORAGE_TORRENT_CD, true, 0);
  const last = typeof lastRaw === "number" ? lastRaw : 0;
  const remaining = last + TORRENT_COOLDOWN_TICKS - now;
  if (remaining > 0) {
    return;
  }
  cdStore(player).set(STORAGE_TORRENT_CD, now);
  startTorrentCooldownDisplay(player, now + TORRENT_COOLDOWN_TICKS);
  const rawDir = forwardVector(player.getRotation());
  const horizontalLen = Math.hypot(rawDir.x, rawDir.z);
  const horizDir = horizontalLen > 0 ? { x: rawDir.x / horizontalLen, z: rawDir.z / horizontalLen } : { x: 0, z: 0 };
  player.applyKnockback(
    { x: horizDir.x * DASH_HORIZONTAL_STRENGTH, z: horizDir.z * DASH_HORIZONTAL_STRENGTH },
    DASH_VERTICAL_STRENGTH
  );
  if (rawDir.y > 0.05) {
    player.applyImpulse({ x: 0, y: rawDir.y * DASH_UPWARD_BOOST, z: 0 });
  }
  safePlaySound(player.dimension, "item.trident.riptide_1", player.location, { pitch: 1.1 });
  safeSpawnParticle(player.dimension, "mythicus_blp:torrent_dash", player.location);
  damageAlongDash(player);
}
function damageAlongDash(player) {
  if (!player?.isValid) return;
  const hit = /* @__PURE__ */ new Set();
  let elapsed = 0;
  const intervalId = system47.runInterval(() => {
    elapsed++;
    if (!player?.isValid || elapsed > DASH_HIT_TICKS) {
      system47.clearRun(intervalId);
      return;
    }
    const entities = safeGetEntities(player.dimension, {
      location: player.location,
      maxDistance: DASH_RADIUS,
      excludeTypes: ["minecraft:player", "minecraft:item"]
    });
    for (const entity of entities) {
      if (!entity?.isValid) continue;
      if (entity === player) continue;
      if (hit.has(entity.id)) continue;
      hit.add(entity.id);
      entity.applyDamage(DASH_DAMAGE, {
        cause: EntityDamageCause2.entityAttack,
        damagingEntity: player
      });
    }
  }, 1);
}

// data/modules/anchor/anchor_item.ts
var anchorUseComponent = {
  onUse(event) {
    const source = event.source;
    if (!source?.isValid) return;
    if (!(source instanceof Player43)) return;
    const item = event.itemStack;
    if (!item) return;
    const enchants = getEnchants(item);
    if (!enchants.includes(ENCHANT_TORRENT)) return;
    const now = system48.currentTick;
    const store = new PropertyStorage(source);
    const lastRaw = store.get(STORAGE_TORRENT_CD, true, 0);
    const last = typeof lastRaw === "number" ? lastRaw : 0;
    const remaining = last + TORRENT_COOLDOWN_TICKS - now;
    if (remaining > 0) {
      startTorrentCooldownDisplay(source, last + TORRENT_COOLDOWN_TICKS);
      return;
    }
    torrentDash(source);
  }
};
system48.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
  itemComponentRegistry.registerCustomComponent("mythicus_blp:anchor_use", anchorUseComponent);
});

// data/modules/anchor/events/combat.ts
import { EntityDamageCause as EntityDamageCause3, Player as Player45, system as system49, world as world53 } from "@minecraft/server";

// data/modules/anchor/handlers/crushing_depths.ts
var REFERENCE_Y = 64;
var PER_BLOCK = 0.04;
function computeCrushingBonus(player) {
  if (!player?.isValid) return 0;
  const depth = REFERENCE_Y - player.location.y;
  if (depth <= 0) return 0;
  return depth * PER_BLOCK;
}

// data/modules/anchor/handlers/deep_harvest.ts
import { EntityComponentTypes as EntityComponentTypes12 } from "@minecraft/server";

// data/modules/anchor/util/aquatic_list.ts
import { EntityComponentTypes as EntityComponentTypes11 } from "@minecraft/server";
var CUSTOM_AQUATIC_TYPES = /* @__PURE__ */ new Set([
  "mythicus_blp:deep_sea_drowned",
  "mythicus_blp:prismarine_golem"
]);
function isAquatic(entity) {
  if (!entity?.isValid) return false;
  const family = entity.getComponent(EntityComponentTypes11.TypeFamily);
  if (family?.hasTypeFamily("aquatic")) return true;
  return CUSTOM_AQUATIC_TYPES.has(entity.typeId);
}

// data/modules/anchor/handlers/deep_harvest.ts
function deepHarvestHeal(killer, victim) {
  if (!killer.isValid) return;
  if (!isAquatic(victim)) return;
  const health = killer.getComponent(EntityComponentTypes12.Health);
  if (!health) return;
  const newValue = Math.min(health.effectiveMax, health.currentValue + 1);
  health.setCurrentValue(newValue);
}

// data/modules/anchor/handlers/undertow.ts
var DURATION_TICKS = 10;
var AMPLIFIER = 2;
function applyUndertow(target) {
  if (!target.isValid) return;
  target.addEffect("slowness", DURATION_TICKS, { amplifier: AMPLIFIER, showParticles: true });
}

// data/modules/anchor/handlers/weighted.ts
var UNMINEABLE_TYPES = /* @__PURE__ */ new Set([
  "minecraft:bedrock",
  "minecraft:barrier",
  "minecraft:command_block",
  "minecraft:repeating_command_block",
  "minecraft:chain_command_block",
  "minecraft:structure_block",
  "minecraft:jigsaw",
  "minecraft:end_portal_frame",
  "minecraft:end_portal",
  "minecraft:nether_portal",
  "minecraft:air",
  "minecraft:water",
  "minecraft:flowing_water",
  "minecraft:lava",
  "minecraft:flowing_lava"
]);
function canSwimMineBlock(player, block) {
  if (!player?.isValid) return false;
  if (!block?.isValid) return false;
  if (!isUnderwater2(player)) return false;
  if (UNMINEABLE_TYPES.has(block.typeId)) return false;
  return true;
}
function computeWeightedDamageBonus(player) {
  if (!player?.isValid) return 0;
  return isUnderwater2(player) ? 4 : 0;
}

// data/modules/anchor/events/combat.ts
function initializeAnchorCombat() {
  world53.afterEvents.entityHitEntity.subscribe((event) => {
    const source = event.damagingEntity;
    if (!(source instanceof Player45)) return;
    const anchor = getMainhandAnchor(source);
    if (!anchor) return;
    const enchants = getEnchants(anchor);
    const target = event.hitEntity;
    if (!target.isValid) return;
    if (enchants.includes(ENCHANT_UNDERTOW)) {
      applyUndertow(target);
    }
    let bonus = 0;
    if (enchants.includes(ENCHANT_CRUSHING_DEPTHS)) {
      const cdBonus = computeCrushingBonus(source);
      bonus += cdBonus;
      if (cdBonus > 0) {
        const particleLocation = {
          x: target.location.x,
          y: target.location.y - 0.5,
          z: target.location.z
        };
        safeSpawnParticle(target.dimension, "mythicus_blp:crushing_depths_hit_burst", particleLocation);
      }
    }
    if (enchants.includes(ENCHANT_WEIGHTED)) {
      bonus += computeWeightedDamageBonus(source);
    }
    if (bonus > 0) {
      const damage = bonus;
      system49.run(() => {
        if (!target.isValid) return;
        target.applyDamage(damage, {
          cause: EntityDamageCause3.entityAttack,
          damagingEntity: source
        });
      });
    }
  });
  world53.afterEvents.entityDie.subscribe((event) => {
    const killer = event.damageSource.damagingEntity;
    if (!(killer instanceof Player45)) return;
    const anchor = getMainhandAnchor(killer);
    if (!anchor) return;
    const enchants = getEnchants(anchor);
    if (!enchants.includes(ENCHANT_DEEP_HARVEST)) return;
    deepHarvestHeal(killer, event.deadEntity);
  });
}

// data/modules/anchor/events/mining.ts
import { GameMode as GameMode8, world as world54 } from "@minecraft/server";

// data/modules/anchor/handlers/dredge.ts
var DREDGE_CHANCE = 0.5;
var DREDGE_LOOT_TABLE = "mythicus/blp/anchor/dredge";
function rollDredge(player, origin) {
  if (!player?.isValid) return;
  if (!origin?.isValid) return;
  if (!isUnderwater2(player)) return;
  if (Math.random() > DREDGE_CHANCE) return;
  const pos = origin.center();
  player.runCommand(`loot spawn ${pos.x} ${pos.y} ${pos.z} loot "${DREDGE_LOOT_TABLE}"`);
}

// data/modules/anchor/handlers/vein_mining.ts
import { system as system50 } from "@minecraft/server";

// data/modules/anchor/util/ore_list.ts
var ORE_TYPES = /* @__PURE__ */ new Set([
  "minecraft:coal_ore",
  "minecraft:iron_ore",
  "minecraft:gold_ore",
  "minecraft:copper_ore",
  "minecraft:diamond_ore",
  "minecraft:emerald_ore",
  "minecraft:lapis_ore",
  "minecraft:redstone_ore",
  "minecraft:lit_redstone_ore",
  "minecraft:nether_gold_ore",
  "minecraft:quartz_ore",
  "minecraft:ancient_debris",
  "minecraft:deepslate_coal_ore",
  "minecraft:deepslate_iron_ore",
  "minecraft:deepslate_gold_ore",
  "minecraft:deepslate_copper_ore",
  "minecraft:deepslate_diamond_ore",
  "minecraft:deepslate_emerald_ore",
  "minecraft:deepslate_lapis_ore",
  "minecraft:deepslate_redstone_ore",
  "minecraft:lit_deepslate_redstone_ore"
]);
function isOre(typeId) {
  return ORE_TYPES.has(typeId);
}

// data/modules/anchor/handlers/vein_mining.ts
var NEIGHBORS2 = [
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -1 }
];
function veinMine(player, origin, targetTypeId) {
  if (!player?.isValid) return;
  if (!origin?.isValid) return;
  if (!isOre(targetTypeId)) return;
  const dimension = player.dimension;
  const yMin = dimension.heightRange.min;
  const yMax = dimension.heightRange.max;
  const maxRadiusSq = VEIN_MINING_RADIUS * VEIN_MINING_RADIUS;
  const originLoc = {
    x: Math.floor(origin.location.x),
    y: Math.floor(origin.location.y),
    z: Math.floor(origin.location.z)
  };
  const visited = /* @__PURE__ */ new Set();
  visited.add(posKey(originLoc));
  const queue = NEIGHBORS2.map((offset) => Vector3Utils.add(originLoc, offset));
  const targets = [];
  while (queue.length > 0 && targets.length < VEIN_MINING_CAP) {
    const pos = queue.shift();
    const k = posKey(pos);
    if (visited.has(k)) continue;
    visited.add(k);
    if (pos.y < yMin || pos.y >= yMax) continue;
    const dx = pos.x - originLoc.x;
    const dy = pos.y - originLoc.y;
    const dz = pos.z - originLoc.z;
    if (dx * dx + dy * dy + dz * dz > maxRadiusSq) continue;
    const block = safeGetBlock(dimension, pos);
    if (!block) continue;
    if (!block.isValid) continue;
    if (block.typeId !== targetTypeId) continue;
    targets.push({ x: pos.x, y: pos.y, z: pos.z });
    for (const offset of NEIGHBORS2) {
      queue.push(Vector3Utils.add(pos, offset));
    }
  }
  if (targets.length === 0) return;
  let index = 0;
  const intervalId = system50.runInterval(() => {
    if (!player?.isValid) {
      system50.clearRun(intervalId);
      return;
    }
    if (index >= targets.length) {
      system50.clearRun(intervalId);
      return;
    }
    const pos = targets[index++];
    const block = safeGetBlock(dimension, pos);
    if (!block || !block.isValid) return;
    if (block.typeId !== targetTypeId) return;
    player.runCommand(`setblock ${pos.x} ${pos.y} ${pos.z} air destroy`);
  }, VEIN_MINING_BREAK_DELAY_TICKS);
}
function posKey(v) {
  return `${Math.floor(v.x)}:${Math.floor(v.y)}:${Math.floor(v.z)}`;
}

// data/modules/anchor/util/vanilla_drops.ts
import { system as system51 } from "@minecraft/server";
function dropStoredAltarAnchor(block) {
  if (!block?.isValid) return;
  if (block.typeId !== BLOCK_ANCHOR_ALTAR) return;
  const stored = loadAnchor(block);
  if (!stored) return;
  safeSpawnItem(block.dimension, reconstructAnchor(stored), block.center());
  clearStoredAnchor(block);
}
function breakWithVanillaDrops(player, block) {
  if (!player?.isValid) return;
  if (!block?.isValid) return;
  const loc = block.location;
  const bx = Math.floor(loc.x);
  const by = Math.floor(loc.y);
  const bz = Math.floor(loc.z);
  const originalTypeId = block.typeId;
  const soundId = getBlockBreakSound(originalTypeId);
  const soundLoc = { x: bx + 0.5, y: by + 0.5, z: bz + 0.5 };
  const dimension = block.dimension;
  system51.run(() => {
    if (!block?.isValid) return;
    if (block.typeId !== originalTypeId) return;
    if (!player?.isValid) return;
    dropStoredAltarAnchor(block);
    player.runCommand(`loot spawn ${bx} ${by} ${bz} mine ${bx} ${by} ${bz} mainhand`);
    if (!block?.isValid) return;
    if (block.typeId !== originalTypeId) return;
    safePlaySound(dimension, soundId, soundLoc);
    block.setType("minecraft:air");
  });
}
function breakWithVanillaDropsSync(player, block) {
  if (!player?.isValid) return;
  if (!block?.isValid) return;
  const loc = block.location;
  const bx = Math.floor(loc.x);
  const by = Math.floor(loc.y);
  const bz = Math.floor(loc.z);
  const originalTypeId = block.typeId;
  const soundId = getBlockBreakSound(originalTypeId);
  const soundLoc = { x: bx + 0.5, y: by + 0.5, z: bz + 0.5 };
  const dimension = block.dimension;
  dropStoredAltarAnchor(block);
  player.runCommand(`loot spawn ${bx} ${by} ${bz} mine ${bx} ${by} ${bz} mainhand`);
  if (!block?.isValid) return;
  if (block.typeId !== originalTypeId) return;
  safePlaySound(dimension, soundId, soundLoc);
  block.setType("minecraft:air");
}
var WOOD_PATTERN = /(^|_)(log|wood|planks|stem|hyphae|fence|fence_gate|door|trapdoor|sign|button|crafting_table|bookshelf|chest|barrel|loom|smoker|stonecutter|scaffolding|bamboo|ladder|beehive|bee_nest|composter|lectern|cartography_table|fletching_table|smithing_table|note_block|jukebox)($|_)/;
var GRASS_PATTERN = /(grass_block|dirt_path|mycelium|podzol|farmland|rooted_dirt|moss_block|moss_carpet|^grass$|^fern$|azalea|^dirt$|coarse_dirt|^mud$|muddy_mangrove_roots)/;
var SAND_PATTERN = /(^sand$|red_sand|soul_sand|soul_soil|suspicious_sand)/;
var GRAVEL_PATTERN = /(^gravel$|suspicious_gravel)/;
var GLASS_PATTERN = /glass/;
var CLOTH_PATTERN = /(_wool$|_carpet$)/;
var SNOW_PATTERN = /snow/;
var METAL_PATTERN = /(iron_block|gold_block|copper_block|netherite_block|emerald_block|diamond_block|redstone_block|raw_iron_block|raw_gold_block|raw_copper_block|anvil|iron_bars|iron_door|iron_trapdoor|chain$|chains$|heavy_core|lightning_rod)/;
function getBlockBreakSound(typeId) {
  const short = typeId.startsWith("minecraft:") ? typeId.slice(10) : typeId;
  if (WOOD_PATTERN.test(short)) return "dig.wood";
  if (GRASS_PATTERN.test(short)) return "dig.grass";
  if (SAND_PATTERN.test(short)) return "dig.sand";
  if (GRAVEL_PATTERN.test(short)) return "dig.gravel";
  if (GLASS_PATTERN.test(short)) return "random.glass";
  if (CLOTH_PATTERN.test(short)) return "dig.cloth";
  if (SNOW_PATTERN.test(short)) return "dig.snow";
  if (METAL_PATTERN.test(short)) return "dig.metal";
  return "dig.stone";
}

// data/modules/anchor/events/mining.ts
function initializeAnchorMining() {
  world54.afterEvents.playerBreakBlock.subscribe((event) => {
    const { player, block, brokenBlockPermutation } = event;
    if (!player?.isValid) return;
    const anchor = getMainhandAnchor(player);
    if (!anchor) return;
    const enchants = getEnchants(anchor);
    const originTypeId = brokenBlockPermutation.type.id;
    const hasVeinMining = enchants.includes(ENCHANT_VEIN_MINING);
    const shouldVeinMine = hasVeinMining && isOre(originTypeId);
    if (shouldVeinMine) {
      veinMine(player, block, originTypeId);
    } else if (!player.isSneaking) {
      areaMine3x3(player, block);
    }
    if (enchants.includes(ENCHANT_DREDGE)) {
      rollDredge(player, block);
    }
  });
}
function applyAnchorBreakEffects(player, block, originTypeId, enchants) {
  if (!player?.isValid) return;
  const hasVeinMining = enchants.includes(ENCHANT_VEIN_MINING);
  const shouldVeinMine = hasVeinMining && isOre(originTypeId);
  if (shouldVeinMine) {
    veinMine(player, block, originTypeId);
  } else if (!player.isSneaking) {
    areaMine3x3(player, block);
  }
  if (enchants.includes(ENCHANT_DREDGE)) {
    rollDredge(player, block);
  }
}
var AREA_OFFSETS = [
  { x: -1, y: 0, z: -1 },
  { x: 0, y: 0, z: -1 },
  { x: 1, y: 0, z: -1 },
  { x: -1, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 1 },
  { x: 0, y: 0, z: 1 },
  { x: 1, y: 0, z: 1 }
];
function areaMine3x3(player, origin) {
  if (!player?.isValid) return;
  if (!origin?.isValid) return;
  const dim = player.dimension;
  const isCreative2 = player.getGameMode() === GameMode8.Creative;
  const plane = pickPlane(player);
  const yMin = dim.heightRange.min;
  const yMax = dim.heightRange.max;
  for (const offset of AREA_OFFSETS) {
    const rotated = rotateOffset(offset, plane);
    const pos = {
      x: origin.location.x + rotated.x,
      y: origin.location.y + rotated.y,
      z: origin.location.z + rotated.z
    };
    if (pos.y < yMin || pos.y >= yMax) continue;
    const block = safeGetBlock(dim, pos);
    if (!block) continue;
    if (!block.isValid) continue;
    if (!isBreakable(block)) continue;
    if (isCreative2) {
      block.setType(MinecraftBlockTypes.Air);
      continue;
    }
    breakWithVanillaDrops(player, block);
  }
}
function pickPlane(player) {
  const rot = player.getRotation();
  const pitch = rot.x;
  if (pitch > 45 || pitch < -45) return "xz";
  const yaw = (rot.y % 360 + 360) % 360;
  const facing = Math.round(yaw / 90) % 4;
  return facing === 0 || facing === 2 ? "xy" : "yz";
}
function rotateOffset(offset, plane) {
  if (plane === "xz") return offset;
  if (plane === "xy") return { x: offset.x, y: offset.z, z: 0 };
  return { x: 0, y: offset.z, z: offset.x };
}
function isBreakable(block) {
  const typeId = block.typeId;
  if (block.hasTag("mythicus:unbreakable")) return false;
  if (typeId === MinecraftBlockTypes.Air) return false;
  if (typeId === MinecraftBlockTypes.Bedrock) return false;
  if (typeId === MinecraftBlockTypes.Water || typeId === MinecraftBlockTypes.FlowingWater) return false;
  if (typeId === MinecraftBlockTypes.Lava || typeId === MinecraftBlockTypes.FlowingLava) return false;
  return true;
}

// data/modules/anchor/handlers/swim_mine.ts
import { EntitySwingSource, system as system52, world as world55 } from "@minecraft/server";
var swimMineStates = /* @__PURE__ */ new Map();
var swingHistory = /* @__PURE__ */ new Map();
var SWING_HISTORY_WINDOW_TICKS = 12;
var HELD_MINING_MAX_GAP_TICKS = 6;
function recordSwing(playerId, tick2) {
  const history = swingHistory.get(playerId) ?? [];
  history.push(tick2);
  const pruned = history.filter((t) => tick2 - t <= SWING_HISTORY_WINDOW_TICKS);
  swingHistory.set(playerId, pruned);
}
function isHeldMining(playerId, now) {
  const history = swingHistory.get(playerId);
  if (!history || history.length < 2) return false;
  const lastSwing = history[history.length - 1];
  return now - lastSwing <= HELD_MINING_MAX_GAP_TICKS;
}
function initializeAnchorSwimMine() {
  world55.afterEvents.playerSwingStart.subscribe((event) => {
    const { player } = event;
    if (!player?.isValid) return;
    const anchor = getMainhandAnchor(player);
    if (!anchor) return;
    const hit = player.getBlockFromViewDirection({ maxDistance: SWIM_MINE_REACH });
    if (!hit) return;
    const block = hit.block;
    if (!canSwimMineBlock(player, block)) return;
    const enchants = getEnchants(anchor);
    const now = system52.currentTick;
    recordSwing(player.id, now);
    if (enchants.includes(ENCHANT_WEIGHTED)) {
      const originTypeId = block.typeId;
      breakWithVanillaDropsSync(player, block);
      applyAnchorBreakEffects(player, block, originTypeId, enchants);
      swimMineStates.set(player.id, {
        blockKey: blockKey(block),
        blockTypeId: originTypeId,
        startTick: now,
        lastSwingTick: now
      });
      return;
    }
    const key2 = blockKey(block);
    const existing = swimMineStates.get(player.id);
    if (existing && existing.blockKey === key2) {
      existing.lastSwingTick = now;
    } else {
      swimMineStates.set(player.id, {
        blockKey: key2,
        blockTypeId: block.typeId,
        startTick: now,
        lastSwingTick: now
      });
    }
  }, { swingSource: EntitySwingSource.Mine });
  system52.runInterval(() => {
    if (swimMineStates.size === 0) return;
    const now = system52.currentTick;
    for (const player of world55.getAllPlayers()) {
      if (!player?.isValid) continue;
      const state = swimMineStates.get(player.id);
      if (!state) continue;
      if (now - state.lastSwingTick > SWIM_MINE_ACTIVITY_WINDOW_TICKS) {
        swimMineStates.delete(player.id);
        continue;
      }
      const anchor = getMainhandAnchor(player);
      if (!anchor) {
        swimMineStates.delete(player.id);
        continue;
      }
      const enchants = getEnchants(anchor);
      const hasWeighted = enchants.includes(ENCHANT_WEIGHTED);
      const heldMining = isHeldMining(player.id, now);
      if (hasWeighted) {
        if (!heldMining) continue;
        const hit = player.getBlockFromViewDirection({ maxDistance: SWIM_MINE_REACH });
        if (!hit) continue;
        const targetBlock = hit.block;
        if (!canSwimMineBlock(player, targetBlock)) continue;
        const originTypeId2 = targetBlock.typeId;
        breakWithVanillaDropsSync(player, targetBlock);
        applyAnchorBreakEffects(player, targetBlock, originTypeId2, enchants);
        state.blockKey = blockKey(targetBlock);
        state.blockTypeId = targetBlock.typeId;
        state.startTick = now;
        continue;
      }
      const baselineThreshold = heldMining ? SWIM_MINE_BASELINE_HELD_TICKS : SWIM_MINE_BASELINE_TICKS;
      if (now - state.startTick < baselineThreshold) continue;
      const parts = state.blockKey.split(":").map(Number);
      if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
        swimMineStates.delete(player.id);
        continue;
      }
      const block = safeGetBlock(player.dimension, { x: parts[0], y: parts[1], z: parts[2] });
      if (!block?.isValid) {
        swimMineStates.delete(player.id);
        continue;
      }
      if (block.typeId !== state.blockTypeId) {
        swimMineStates.delete(player.id);
        continue;
      }
      if (!canSwimMineBlock(player, block)) {
        swimMineStates.delete(player.id);
        continue;
      }
      const originTypeId = block.typeId;
      breakWithVanillaDrops(player, block);
      applyAnchorBreakEffects(player, block, originTypeId, enchants);
      swimMineStates.delete(player.id);
    }
  }, 1);
  world55.afterEvents.playerLeave.subscribe((event) => {
    swimMineStates.delete(event.playerId);
    swingHistory.delete(event.playerId);
  });
}

// data/modules/anchor/index.ts
function initializeAnchor() {
  initializeAnchorMining();
  initializeAnchorCombat();
  initializeAnchorSwimMine();
}

// data/modules/bosses/bloop_core/boss_music.ts
import { EntityHealthComponent as EntityHealthComponent10, system as system53, world as world56 } from "@minecraft/server";
system53.runInterval(() => {
  if (world56.getDynamicProperty(PROP_BLOOP_ALIVE) === false) return;
  const dim = world56.getDimension(DUNGEON_DIMENSION);
  const core = dim.getEntities({ type: BLOOP_CORE_TYPE_ID })[0];
  if (!core?.isValid) return;
  const coreLocation = core.location;
  const players = getAllPlayers();
  players.forEach((player) => {
    if (player.dimension.id !== DUNGEON_DIMENSION) return;
    const health = player.getComponent(EntityHealthComponent10.componentId);
    if (!health || health.currentValue <= 0) return;
    const isInRange = Vector3Utils.distance(player.location, coreLocation) <= 22;
    const musicPlaying = player.getDynamicProperty(BOSS_MUSIC_PROP) === true;
    if (isInRange && !musicPlaying) {
      player.playMusic("mythicus_blp:music.boss", { loop: true });
      player.setDynamicProperty(BOSS_MUSIC_PROP, true);
    } else if (!isInRange && musicPlaying) {
      player.stopMusic();
      player.setDynamicProperty(BOSS_MUSIC_PROP, false);
    }
  });
}, 20);

// data/modules/bosses/bloop_core/dimension_spawn_block.ts
import { world as world57 } from "@minecraft/server";
var BLOCKED_ENTITY_TYPES = /* @__PURE__ */ new Set([
  MinecraftEntityTypes.Slime,
  MinecraftEntityTypes.Creeper,
  MinecraftEntityTypes.Enderman,
  MinecraftEntityTypes.Zombie,
  MinecraftEntityTypes.Skeleton,
  MinecraftEntityTypes.Spider,
  MinecraftEntityTypes.Witch,
  MinecraftEntityTypes.Wither
]);
world57.afterEvents.entitySpawn.subscribe((event) => {
  if (!event.entity.isValid) return;
  if (event.entity.dimension.id !== DIMENSION_BLOOP_CORE) return;
  if (!BLOCKED_ENTITY_TYPES.has(event.entity.typeId)) return;
  event.entity.remove();
});

// data/modules/bosses/bloop_core/prevent_wither_skull_placement.ts
import { world as world58 } from "@minecraft/server";
world58.beforeEvents.playerInteractWithBlock.subscribe((event) => {
  if (event.player.dimension.id !== DIMENSION_BLOOP_CORE) return;
  if (event.itemStack?.typeId !== MinecraftItemTypes.WitherSkeletonSkull) return;
  event.cancel = true;
});

// data/scripts/main.ts
BloopManager.initialize();
BloopDebug.initialize();
DeepSeaArmor.initialize();
SubmarineController.initialize();
initializeSubmarineRepulsion();
initializeVillageMarker();
PrismarineGolemLaser.initialize();
DeepSeaCreatureDepthController.initialize();
DeepSeaCreatureFlopController.initialize();
initializeHarpoon();
initializeMountedHarpoon();
initializeAnchor();
//# sourceMappingURL=main.js.map
