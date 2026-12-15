import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const bp = join(root, "test_guns_bp");
const rp = join(root, "test_guns_rp");
const json = path => JSON.parse(readFileSync(path, "utf8"));
function files(directory) { return readdirSync(directory).flatMap(name => { const path = join(directory, name); return statSync(path).isDirectory() ? files(path) : [path]; }); }
for (const path of [...files(bp), ...files(rp)].filter(path => path.endsWith(".json"))) assert.doesNotThrow(() => json(path), `invalid JSON: ${path}`);
const bpManifest = json(join(bp, "manifest.json"));
const rpManifest = json(join(rp, "manifest.json"));
assert.deepEqual(bpManifest.header.version, [3, 16, 205]);
assert.deepEqual(rpManifest.header.version, [3, 16, 187]);
assert.deepEqual(bpManifest.dependencies.find(value => value.uuid === rpManifest.header.uuid)?.version, rpManifest.header.version);
assert.equal(json(join(bp, "items/blueprint_usas12.json"))["minecraft:item"].description.identifier, "test_gun:blueprint_usas12");
assert(readFileSync(join(bp, "recipes/recipe_usas12.json"), "utf8").includes("test_gun:blueprint_usas12"));
assert.equal(json(join(bp, "items/blueprint_dbss.json"))["minecraft:item"].description.identifier, "test_gun:blueprint_dbss");
assert.equal(json(join(bp, "items/dbss.json"))["minecraft:item"].description.identifier, "test_gun:dbss");
assert(readFileSync(join(bp, "recipes/recipe_dbss.json"), "utf8").includes("test_gun:blueprint_dbss"));
for (const id of ["ak47_commander", "pkm", "m1014_ward", "flash_shield", "titan_chest", "dbss", "armor_mob_chest", "armor_mob_pants", "armor_mob_mask"]) assert.equal(existsSync(join(bp, "recipes", `recipe_blueprint_${id}.json`)), false, `${id} limited blueprint recipe remains`);
const textureMap = json(join(rp, "textures/item_texture.json"));
assert.equal(textureMap.texture_data.test_gun_ammo_belt_100.textures, "textures/ammo/ammo_belt_100_generated");
const png = readFileSync(join(rp, "textures/ammo/ammo_belt_100_generated.png"));
assert.equal(png.readUInt32BE(16), 32);
assert.equal(png.readUInt32BE(20), 32);
const geometryIds = new Set(files(join(rp, "models/entity"))
  .filter(path => path.endsWith(".json"))
  .flatMap(path => {
    const model = json(path);
    return [
      ...Object.keys(model).filter(key => key.startsWith("geometry.")),
      ...(model["minecraft:geometry"] ?? []).map(entry => entry.description?.identifier)
    ];
  })
  .filter(Boolean));
const attachables = new Map(files(join(rp, "attachables"))
  .filter(path => path.endsWith(".json"))
  .map(path => json(path)["minecraft:attachable"]?.description)
  .filter(Boolean)
  .map(description => [description.identifier, description]));
for (const itemPath of files(join(bp, "items")).filter(path => path.endsWith(".json"))) {
  const item = json(itemPath)["minecraft:item"];
  const wearable = item?.components?.["minecraft:wearable"];
  if (!wearable || !wearable.slot?.startsWith("slot.armor.")) continue;
  const id = item.description.identifier;
  const description = attachables.get(id);
  assert(description, `wearable has no attachable: ${id}`);
  assert(geometryIds.has(description.geometry.default), `missing wearable geometry ${description.geometry.default}: ${id}`);
  assert(existsSync(join(rp, `${description.textures.default}.png`)), `missing wearable texture ${description.textures.default}: ${id}`);
}
const raycastUtils = await import(new URL("../test_guns_bp/scripts/feature/utils/raycastUtils.js", import.meta.url));
const blockHit = { block: { location: { x: 260, y: 70, z: 276 } }, faceLocation: { x: 0.3, y: 0.7, z: 0 } };
const resolvedHit = raycastUtils.resolveBlockRaycastHit(blockHit, { x: 0, y: 0, z: 1 });
assert.deepEqual(resolvedHit.surface, { x: 260.3, y: 70.7, z: 276 });
assert.equal(resolvedHit.visual.z, 275.97, "block impact particle must be offset outside the surface");
const shootUtils = readFileSync(join(bp, "scripts/feature/utils/shootUtils.js"), "utf8");
const arcEngine = readFileSync(join(bp, "scripts/feature/arcEngine.js"), "utf8");
assert(shootUtils.includes("resolveBlockRaycastHit(blockHit, dir)"));
assert(arcEngine.includes("resolveBlockRaycastHit(blockHit, viewDir)"));
assert.equal(/impactLoc\s*=\s*\{[\s\S]{0,180}blockHit\.faceLocation\.x/.test(shootUtils), false, "local block hit coordinates must never be used as world coordinates");
const teamRules = readFileSync(join(bp, "scripts/feature/utils/teamRules.js"), "utf8");
assert(teamRules.includes("sapi_team_") && teamRules.includes("isProtectedTeammate"), "SAPI team friendly-fire contract missing");
for (const file of ["damageHandler.js", "rocketEngine.js", "grenadeEngine.js", "arcEngine.js", "artilleryEngine.js", "meleeEngine.js", "skillManager.js", "shieldEngine.js"]) {
  assert(readFileSync(join(bp, "scripts/feature", file), "utf8").includes("isProtectedTeammate"), `friendly-fire guard missing: ${file}`);
}
for(const color of ["black","red"]){
 const recipe=JSON.parse(readFileSync(join(bp,"recipes","recipe_armor_goggles_"+color+".json"),"utf8"))["minecraft:recipe_shaped"];
 assert.deepEqual(recipe.pattern,["GSG"," F "]);
 assert.equal(recipe.key.G.item,"minecraft:"+color+"_stained_glass_pane");
 assert(!recipe.key.B);
}
const newArmorIds = [
  "armor_mob_chest", "armor_mob_pants", "armor_mob_mask",
  "armor_night_vision", "armor_wasp_rig", "armor_wasp_pants", "armor_wasp_boots", "armor_wasp_mask",
  "armor_immortal_vest", "armor_immortal_pants", "armor_immortal_mask",
  "armor_analyzer", "armor_tech", "armor_fraternity"
];
const damageHandlerCode = readFileSync(join(bp, "scripts/feature/damageHandler.js"), "utf8");
for (const armorId of newArmorIds) {
  assert(existsSync(join(bp, "items", `${armorId}.json`)), `missing item: ${armorId}`);
  assert(existsSync(join(bp, "items", `blueprint_${armorId}.json`)), `missing blueprint item: blueprint_${armorId}`);
  assert(existsSync(join(bp, "recipes", `recipe_${armorId}.json`)), `missing armor recipe: recipe_${armorId}`);
  const armorRecipe = readFileSync(join(bp, "recipes", `recipe_${armorId}.json`), "utf8");
  const green=armorId==="armor_analyzer";
  assert.equal(armorRecipe.includes(`test_gun:blueprint_${armorId}`),!green,`armor blueprint tier mismatch: ${armorId}`);
  assert(damageHandlerCode.includes(`${armorId}:`), `ARMOR_PIECE_VALUES missing ${armorId}`);
}
assert(existsSync(join(bp, "items/part_tech_data.json")), "missing part_tech_data");
assert(existsSync(join(bp, "items/part_mech_chip.json")), "missing part_mech_chip");
assert(existsSync(join(bp, "recipes/recipe_part_tech_data.json")), "missing recipe_part_tech_data");
for (const armorId of ["armor_epic_titan_vest", "armor_assault_vest", "armor_police_vest", "armor_tactical_helmet", "flash_shield", "armor_gorka_bottom", "armor_bdu_woodland_bottom"]) {
  assert(damageHandlerCode.includes(`${armorId}:`), `ARMOR_PIECE_VALUES missing tactical armor: ${armorId}`);
}
assert(damageHandlerCode.includes("armor_epic_titan_vest") && damageHandlerCode.includes("armor_tactical_helmet"), "damage reductions must include imported tactical armors");
assert(existsSync(join(rp, "particles/test_gun_damage_pop.particle.json")), "missing test_gun_damage_pop particle");
assert(existsSync(join(rp, "textures/particle/damage_font_mc.png")), "missing damage_font_mc texture");
assert(existsSync(join(bp, "scripts/feature/damageIndicator.js")), "missing damageIndicator script");
const mainCode = readFileSync(join(bp, "scripts/main.js"), "utf8");
assert(mainCode.includes("DamageIndicator.handleEntityHurt"), "main.js missing DamageIndicator hook");

const atgArmorIds = [
  "armor_mlt_hg2", "armor_killa_6b13",
  "armor_ocf_gpnvg18", "armor_ocf_gpnvg18_desert", "armor_ocf_gpnvg18_up",
  "armor_mch_fc",
  "armor_ca_pvs31", "armor_ca_pvs31_desert", "armor_ca_pvs_31_up",
  "armor_jpc_2",
  "armor_emr_6b13", "armor_ala_spc", "armor_oc_amp", "armor_black_ghillie", "armor_m50",
  "armor_oak_ghillie", "armor_goggles_black", "armor_goggles_red"
];
for (const armorId of atgArmorIds) {
  assert(existsSync(join(bp, "items", `${armorId}.json`)), `missing ATG armor item: ${armorId}`);
  assert(existsSync(join(rp, "attachables", `${armorId}.json`)), `missing ATG attachable: ${armorId}`);
  assert(damageHandlerCode.includes(`${armorId}:`), `ARMOR_PIECE_VALUES missing ${armorId}`);
}

const uncraftableAtgBlueprints = [
  "armor_mlt_hg2",
  "armor_killa_6b13",
  "armor_ocf_gpnvg18",
  "armor_mch_fc"
];
for (const id of uncraftableAtgBlueprints) {
  assert.equal(existsSync(join(bp, "recipes", `recipe_blueprint_${id}.json`)), false, `${id} must NOT have a blueprint crafting recipe`);
}

const craftableAtgBlueprints = [
  "armor_ca_pvs31",
  "armor_jpc_2",
  "armor_emr_6b13",
  "armor_ala_spc",
  "armor_oc_amp",
  "armor_black_ghillie",
  "armor_oak_ghillie",
  "armor_m50",
  "armor_goggles_black"
];
for (const id of craftableAtgBlueprints) {
  assert(existsSync(join(bp, "recipes", `recipe_blueprint_${id}.json`)), `missing craftable blueprint recipe: recipe_blueprint_${id}.json`);
}

assert(damageHandlerCode.includes("critRate"), "damageHandler missing critRate");
assert(damageHandlerCode.includes("critMultiplier"), "damageHandler missing critMultiplier");
assert(damageHandlerCode.includes("DamageIndicator.markCritical"), "damageHandler missing markCritical hook");

const armorEngineCode = readFileSync(join(bp, "scripts/feature/armorEngine.js"), "utf8");
assert(armorEngineCode.includes("ARMOR_KNOCKBACK_VALUES"), "armorEngine missing ARMOR_KNOCKBACK_VALUES");
assert(armorEngineCode.includes("getKnockbackResistance"), "armorEngine missing getKnockbackResistance");
const goldHeavyArmors = ["armor_mlt_hg2", "armor_killa_6b13", "armor_mob_chest", "armor_titan_chest", "armor_epic_titan_vest"];
for (const heavyId of goldHeavyArmors) {
  assert(new RegExp(`${heavyId}:\\s*1\\.0`).test(armorEngineCode), `Gold heavy armor ${heavyId} must have 1.0 (100%) knockback resistance`);
}
assert(damageHandlerCode.includes("getKnockbackResistance") && damageHandlerCode.includes("kbResistance"), "damageHandler missing knockback resistance logic");
assert(readFileSync(join(bp, "scripts/feature/grenadeEngine.js"), "utf8").includes("getKnockbackResistance"), "grenadeEngine missing knockback resistance");
assert(readFileSync(join(bp, "scripts/feature/rocketEngine.js"), "utf8").includes("getKnockbackResistance"), "rocketEngine missing knockback resistance");

// 枪械类型穿甲、动能保底与爆炸减免验证
assert(damageHandlerCode.includes("WEAPON_ARCHETYPE_STATS"), "damageHandler missing WEAPON_ARCHETYPE_STATS");
assert(damageHandlerCode.includes("floorRatio"), "damageHandler missing floorRatio guaranteed damage");
assert(armorEngineCode.includes("BLAST_REDUCTION_VALUES"), "armorEngine missing BLAST_REDUCTION_VALUES");
assert(armorEngineCode.includes("getBlastReduction"), "armorEngine missing getBlastReduction");
for (const scriptFile of ["rocketEngine.js", "grenadeEngine.js", "artilleryEngine.js"]) {
  const code = readFileSync(join(bp, "scripts/feature", scriptFile), "utf8");
  assert(code.includes("getBlastReduction"), `${scriptFile} missing getBlastReduction`);
  assert(code.includes("trueDamage"), `${scriptFile} missing 50% true explosion damage logic`);
}
assert(armorEngineCode.includes("bluntTrauma"), "armorEngine missing Boss blunt trauma logic");

console.log(`Test Guns 2D v${bpManifest.header.version.join(".")} validation passed.`);
