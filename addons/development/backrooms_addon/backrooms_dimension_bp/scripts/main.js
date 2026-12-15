import { system } from "@minecraft/server";

// Beta registration stays separate so the main pack can recover old players
// and refuse entry cleanly when the dimension is unavailable.
const id = "apoc_backrooms:liminal";
system.beforeEvents.startup.subscribe((event) => {
  try {
    event.dimensionRegistry.registerCustomDimension(id);
    console.warn("[Backrooms] registered " + id);
  } catch (error) {
    console.error("[Backrooms] dimension registration failed: " + error);
  }
});
