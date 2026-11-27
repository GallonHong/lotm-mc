import { EntityComponentTypes, system, world, } from "@minecraft/server";
import { Island, IslandAllocationError } from "../../IslandManager/Island";
import { OCEAN_TOP_Y } from "../../TerrainGenerate/TerrainsTypes";
import { spawnOnNewIsland, UIIslandManager } from "../../ui/IslandManagerUI";
import { ISLAND_DIM_ID, OVERWORLD_DIM_ID, returnToSavedLocation, teleportToIslandDimension, } from "../../IslandManager/IslandTravel";
const COUNTDOWN_TICKS = 60;
const PORTAL_ID = "finearts_island_dimension:island_portal";
const PORTAL_PARTICLE_ID = "finearts_island_dimension:portal_block";
const PORTAL_PARTICLE_OFFSET = { x: 0.5, y: 1.1, z: 0.5 };
const ISLAND_SURFACE_Y = OCEAN_TOP_Y + 5;
export class IslandPortal {
    constructor() {
        this.countdowns = new Map();
        this.started = false;
        this.component = {
            beforeOnPlayerPlace: (event, context) => this.beforePlace(event, context),
            onPlayerInteract: (event, _context) => this.onInteract(event.player),
            onTick: (event, _context) => this.onTick(event),
        };
    }
    static getComponent() {
        return IslandPortal.instance.component;
    }
    static start() {
        if (IslandPortal.instance.started)
            return;
        IslandPortal.instance.started = true;
        world.beforeEvents.playerBreakBlock.subscribe((event) => {
            if (event.dimension.id === ISLAND_DIM_ID &&
                event.block.typeId === PORTAL_ID)
                event.cancel = true;
        });
        system.runInterval(() => IslandPortal.instance.tick(), 1);
    }
    onTick(event) {
        if (!event.dimension.isChunkLoaded(event.block.location))
            return;
        const { location } = event.block;
        event.dimension.spawnParticle(PORTAL_PARTICLE_ID, {
            x: location.x + PORTAL_PARTICLE_OFFSET.x,
            y: location.y + PORTAL_PARTICLE_OFFSET.y,
            z: location.z + PORTAL_PARTICLE_OFFSET.z,
        });
    }
    beforePlace(event, _context) {
        if (event.dimension.id !== OVERWORLD_DIM_ID) {
            event.cancel = true;
            event.player?.sendMessage("This portal can only be placed in the Overworld.");
        }
    }
    onInteract(player) {
        if (!player)
            return;
        if (player.dimension.id !== OVERWORLD_DIM_ID &&
            player.dimension.id !== ISLAND_DIM_ID)
            return;
        this.begin(player);
    }
    tick() {
        for (const player of this.getPlayers()) {
            const portal = this.portalUnderPlayer(player);
            const countdown = this.countdowns.get(player.id);
            if (!portal || !this.canContinue(player)) {
                this.countdowns.delete(player.id);
                continue;
            }
            if (!countdown) {
                this.begin(player);
                continue;
            }
            if (!this.sameBlock(portal, countdown.block)) {
                this.countdowns.delete(player.id);
                continue;
            }
            countdown.remaining--;
            player.onScreenDisplay.setActionBar({
                translate: player.dimension.id === OVERWORLD_DIM_ID
                    ? "finearts_island_dimension.portal.countdown"
                    : "finearts_island_dimension.portal.return_countdown",
                with: [String(Math.ceil(countdown.remaining / 20))],
            });
            if (countdown.remaining <= 0) {
                this.countdowns.delete(player.id);
                this.complete(player);
            }
        }
    }
    getPlayers() {
        try {
            return [...world.getAllPlayers()];
        }
        catch {
            return [];
        }
    }
    begin(player) {
        const block = this.portalUnderPlayer(player);
        if (!block || !this.canContinue(player))
            return;
        if (!this.countdowns.has(player.id)) {
            this.countdowns.set(player.id, { block, remaining: COUNTDOWN_TICKS });
        }
    }
    complete(player) {
        if (!this.canContinue(player))
            return;
        if (player.dimension.id === ISLAND_DIM_ID) {
            returnToSavedLocation(player);
            return;
        }
        let island;
        let isFirstIsland = false;
        try {
            const existingIsland = Island.forPlayer(player.id);
            isFirstIsland = !existingIsland;
            island = existingIsland ?? Island.assign(player);
            island.ensureReturnPortal();
        }
        catch (error) {
            const diagnostic = error instanceof IslandAllocationError ? error.code : String(error);
            console.warn(`[IslandPortal] island-allocation-failed: ${diagnostic}`);
            player.sendMessage("Your island could not be created yet. Please try again.");
            return;
        }
        try {
            player.runCommand("camerashake add @s 0.5 1 positional");
        }
        catch {
            // Camera shake is optional on runtimes that do not expose the command.
        }
        const fallback = {
            x: island.centerChunk.chunkX * 16 + 8,
            y: ISLAND_SURFACE_Y,
            z: island.centerChunk.chunkZ * 16 + 8,
        };
        const teleported = isFirstIsland
            ? spawnOnNewIsland(player, island, 10)
            : teleportToIslandDimension(player, island.teleportPoint ?? fallback);
        if (!teleported)
            return;
        if (isFirstIsland) {
            system.waitTicks(40).then(() => {
                island.unlockChunk(island.centerChunk);
                new UIIslandManager().renameIslandMenu(player, island);
            });
        }
    }
    canContinue(player) {
        if (!player.isValid ||
            (player.dimension.id !== OVERWORLD_DIM_ID &&
                player.dimension.id !== ISLAND_DIM_ID))
            return false;
        if (player.getComponent(EntityComponentTypes.Riding))
            return false;
        try {
            const rideable = player.getComponent(EntityComponentTypes.Rideable);
            if (rideable && rideable.getRiders().length > 0)
                return false;
        }
        catch {
            return false;
        }
        return true;
    }
    portalUnderPlayer(player) {
        if (player.dimension.id !== OVERWORLD_DIM_ID &&
            player.dimension.id !== ISLAND_DIM_ID)
            return undefined;
        const location = {
            x: Math.floor(player.location.x),
            y: Math.floor(player.location.y - 0.01),
            z: Math.floor(player.location.z),
        };
        try {
            return player.dimension.getBlock(location)?.typeId === PORTAL_ID
                ? location
                : undefined;
        }
        catch {
            return undefined;
        }
    }
    sameBlock(a, b) {
        return a.x === b.x && a.y === b.y && a.z === b.z;
    }
}
IslandPortal.componentName = "finearts_island_dimension:island_portal";
IslandPortal.instance = new IslandPortal();
