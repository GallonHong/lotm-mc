import { world, system, EntityComponentTypes, EquipmentSlot, } from "@minecraft/server";
// Entity types considered a "boat" so piranhas jump at the player riding them
const BOAT_TYPE_IDS = new Set([
    "minecraft:boat",
    "minecraft:chest_boat",
    "finearts_island_dimension:pirate_ship",
    "finearts_island_dimension:big_pirate_ship",
]);
// Run the check every 5 ticks (4 times per second) to optimize performance
system.runInterval(() => {
    for (const player of world.getAllPlayers()) {
        // 1. Get the player's inventory
        const equippable = player.getComponent(EntityComponentTypes.Equippable);
        // 2. Check what's in the main hand
        const mainhandItem = equippable?.getEquipment(EquipmentSlot.Mainhand);
        // 3. Check if the item is food
        const isFood = mainhandItem
            ? mainhandItem.hasTag("minecraft:is_food")
            : false;
        // 4. Check if the player is riding a boat (vanilla boat or pirate ship)
        const riding = player.getComponent(EntityComponentTypes.Riding);
        const isOnBoat = riding
            ? BOAT_TYPE_IDS.has(riding.entityRidingOn.typeId)
            : false;
        // Piranhas only jump if there's food in hand or the player is on a boat
        if (!isFood && !isOnBoat)
            continue;
        // 5. Find piranhas within a 4-block radius of the player
        const piranhas = player.dimension.getEntities({
            type: "finearts_island_dimension:piranha",
            location: player.location,
            maxDistance: 4,
        });
        for (const piranha of piranhas) {
            // Prevent them from flying by applying impulses every tick using a cooldown tag
            if (piranha.hasTag("jump_cooldown"))
                continue;
            if (!piranha.isInWater)
                continue;
            // 6. Calculate the direction toward the player
            const dx = player.location.x - piranha.location.x;
            const dz = player.location.z - piranha.location.z;
            // Normalize the distance
            const distance = Math.sqrt(dx * dx + dz * dz);
            if (distance === 0)
                continue;
            // Jump force settings
            const forwardForce = 0.6;
            const jumpHeight = 1;
            // Calculate the X and Z vectors
            const vectorX = (dx / distance) * forwardForce;
            const vectorZ = (dz / distance) * forwardForce;
            // 7. Apply the physical impulse to the piranha
            piranha.applyImpulse({ x: vectorX, y: jumpHeight, z: vectorZ });
            // 8. Apply the cooldown (1.5 seconds = 30 ticks)
            piranha.addTag("jump_cooldown");
            system.runTimeout(() => {
                // Check if the piranha is still valid (alive) before removing the tag
                if (piranha.isValid) {
                    piranha.removeTag("jump_cooldown");
                }
            }, 30);
        }
    }
}, 5);
