import { world, system } from "@minecraft/server";

// Integration layer for the bundled Backrooms script. Keep native controllers,
// gameplay rules and callbacks intact. The only shared player data is membership.
let tick = -1, roster = [];
function invalidate() { tick = -1; }
world.afterEvents.playerSpawn?.subscribe(invalidate);
world.afterEvents.playerLeave?.subscribe(invalidate);
export function backroomsPlayers() {
 if (system.currentTick !== tick) {
  roster = world.getAllPlayers();
  tick = system.currentTick;
 }
 return roster;
}

const LIMINAL = "apoc_backrooms:liminal";
const dimensions = ["overworld", "nether", "the_end", LIMINAL];
function* populationDimensions() {
 yield world.getDimension("overworld");
 try { const dim=world.getDimension(LIMINAL); if(dim)yield dim; } catch {}
}
const controlled = new Map(), boats = new Map(), smilers = new Set();
let population, boatController, countTimer, boatTimer;
let eventsReady = false, seeded = false, boatsSeeded = false;
function refreshTimers() {
 if (population && (!eventsReady || !seeded || controlled.size)) {
  if (countTimer === undefined) countTimer = system.runInterval(() => population.updateEntityCounts(), 60);
 } else if (countTimer !== undefined) {
  system.clearRun(countTimer);
  countTimer = undefined;
  population.entityCount.clear();
  population.backroomsEntityCount.clear();
 }
 if (boatController && (!eventsReady || !boatsSeeded || boats.size)) {
  if (boatTimer === undefined) boatTimer = system.runInterval(() => boatController.update(), 40);
 } else if (boatTimer !== undefined) {
  system.clearRun(boatTimer);
  boatTimer = undefined;
 }
}

function track(entity) {
 if (!entity?.isValid) return;
 const type = entity.typeId;
 if (type.startsWith("xp_backrooms:")) {
  if (type === "xp_backrooms:smiler") smilers.add(entity.id);
  if (population?.isControlledEntity(type)) controlled.set(entity.id,entity);
  else return;
 } else if (type.startsWith("minecraft:") && (type.endsWith("boat") || type.endsWith("raft"))) {
  if (!entity.matches({families:["boat"]})) return;
  boats.set(entity.id,entity);
 } else return;
 refreshTimers();
}

function onEntity({entity}) {
 try { track(entity); } catch {}
}
function forget(id) {
 smilers.delete(id);
 const changed = controlled.delete(id) || boats.delete(id);
 if (changed) refreshTimers();
}
try {
 world.afterEvents.entityLoad.subscribe(onEntity);
 world.afterEvents.entitySpawn.subscribe(onEntity);
 world.afterEvents.entityRemove.subscribe(({removedEntityId}) => forget(removedEntityId));
 eventsReady = true;
} catch {
 // Keep the original cadence and native queries when a lifecycle signal is absent.
}

function seedPopulation() {
 if (!eventsReady || seeded) return;
 try {
  // Index loaded populations once, then update through load/spawn/remove.
  for(const dim of populationDimensions()) for (const entity of dim.getEntities()) track(entity);
  for (const id of ["nether", "the_end"]) {
   for (const entity of world.getDimension(id).getEntities({type:"xp_backrooms:smiler"})) track(entity);
  }
  seeded = true;
 } catch {}
}

export function startBackroomsPopulation(manager) {
 population = manager;
 manager.updateEntityCounts();
 refreshTimers();
}

export function updateBackroomsCounts(manager) {
 seedPopulation();
 manager.entityCount.clear();
 manager.backroomsEntityCount.clear();
 const count = entity => {
  const type = entity.typeId;
  manager.entityCount.set(type,(manager.entityCount.get(type)||0)+1);
  if (manager.isInBackrooms(entity)) {
   manager.backroomsEntityCount.set(type,(manager.backroomsEntityCount.get(type)||0)+1);
  }
 };
 if (!eventsReady || !seeded) {
  for(const dim of populationDimensions()) for (const entity of dim.getEntities()) {
   if (manager.isControlledEntity(entity.typeId)) count(entity);
  }
  return;
 }
 for (const [id,entity] of controlled) {
  try {
   if (!entity.isValid) { forget(id); continue; }
   if (entity.dimension.id === "minecraft:overworld" || entity.dimension.id === LIMINAL) count(entity);
  } catch { forget(id); }
 }
 refreshTimers();
}

export function hasBackroomsSmilers() {
 return !eventsReady || !seeded || smilers.size !== 0;
}

function findBoats() {
 const result = [];
 for (const id of dimensions) {
  let dim; try { dim=world.getDimension(id); } catch { continue; }
  for (const boat of dim.getEntities({families:["boat"]})) {
   if (boat.typeId.startsWith("minecraft:")) result.push(boat);
  }
 }
 return result;
}
export function startBackroomsBoats(controller) {
 boatController = controller;
 if (eventsReady) {
  try {
   for (const boat of findBoats()) boats.set(boat.id,boat);
   boatsSeeded = true;
  } catch {}
 }
 refreshTimers();
}

export function* loadedBackroomsBoats() {
 if (!eventsReady || !boatsSeeded) { yield* findBoats(); return; }
 for (const [id,boat] of boats) {
  try {
   if (!boat.isValid) { forget(id); continue; }
   if (dimensions.includes(boat.dimension.id.replace("minecraft:",""))) yield boat;
  } catch { forget(id); }
 }
}
