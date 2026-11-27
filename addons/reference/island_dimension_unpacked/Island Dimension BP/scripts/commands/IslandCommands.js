import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, Player, system, } from "@minecraft/server";
import { Island } from "../IslandManager/Island";
import { IslandManager } from "../IslandManager/IslandManager";
import { returnToSavedLocation } from "../IslandManager/IslandTravel";
import { DUNGEON_VARIANT_REGISTRY } from "../TerrainGenerate/Foorprint";
import { GuideMenu } from "../ui/GuideMenu";
import { UIIslandManager } from "../ui/IslandManagerUI";
import { startDungeonPreview } from "./DungeonPreview";
export const ISLAND_COMMAND_NAMESPACE = "fineislands";
function getPlayerSource(origin) {
    const source = origin.initiator ?? origin.sourceEntity;
    return source instanceof Player ? source : undefined;
}
export function setupIslandCommands() {
    system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
        customCommandRegistry.registerEnum(`${ISLAND_COMMAND_NAMESPACE}:dungeon_variant`, [...DUNGEON_VARIANT_REGISTRY.map((variant) => variant.id)]);
        customCommandRegistry.registerCommand({
            name: `${ISLAND_COMMAND_NAMESPACE}:dungeon_preview`,
            description: "Preview an assembled dungeon footprint.",
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: true,
            mandatoryParameters: [
                {
                    name: `${ISLAND_COMMAND_NAMESPACE}:dungeon_variant`,
                    type: CustomCommandParamType.Enum,
                },
            ],
        }, (origin, variantId) => {
            const player = getPlayerSource(origin);
            if (!player)
                return {
                    status: CustomCommandStatus.Failure,
                    message: "This command can only be used by a player.",
                };
            if (typeof variantId !== "string" ||
                !DUNGEON_VARIANT_REGISTRY.some((variant) => variant.id === variantId))
                return {
                    status: CustomCommandStatus.Failure,
                    message: "Unknown dungeon variant.",
                };
            return startDungeonPreview(player, variantId)
                ? { status: CustomCommandStatus.Success }
                : { status: CustomCommandStatus.Failure };
        });
        customCommandRegistry.registerCommand({
            name: `${ISLAND_COMMAND_NAMESPACE}:menu`,
            description: "Open the Island Manager menu.",
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
        }, (origin) => {
            const player = getPlayerSource(origin);
            if (!player) {
                return {
                    status: CustomCommandStatus.Failure,
                    message: "This command can only be used by a player.",
                };
            }
            if (!Island.forPlayer(player.id) &&
                !IslandManager.getInstance().isPlayerAdmin(player)) {
                return {
                    status: CustomCommandStatus.Failure,
                    message: "Create your island through an island portal first.",
                };
            }
            system.run(() => {
                new UIIslandManager().mainMenu(player);
                player.sendMessage({
                    translate: "finearts_island_dimension.command.menu.opening",
                });
            });
            return {
                status: CustomCommandStatus.Success,
            };
        });
        customCommandRegistry.registerCommand({
            name: `${ISLAND_COMMAND_NAMESPACE}:guide`,
            description: "Open the Island guide.",
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
        }, (origin) => {
            const player = getPlayerSource(origin);
            if (!player) {
                return {
                    status: CustomCommandStatus.Failure,
                    message: "This command can only be used by a player.",
                };
            }
            system.run(() => {
                new GuideMenu().show(player);
                player.sendMessage({
                    translate: "finearts_island_dimension.command.guide.opening",
                });
            });
            return {
                status: CustomCommandStatus.Success,
            };
        });
        customCommandRegistry.registerCommand({
            name: `${ISLAND_COMMAND_NAMESPACE}:return`,
            description: "Return to your saved location.",
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
        }, (origin) => {
            const player = getPlayerSource(origin);
            if (!player) {
                return {
                    status: CustomCommandStatus.Failure,
                    message: "This command can only be used by a player.",
                };
            }
            if (!IslandManager.getInstance().isPlayerAdmin(player)) {
                return {
                    status: CustomCommandStatus.Failure,
                    message: "Only admins can use /fineislands:return. Use a portal to return to the Overworld.",
                };
            }
            system.run(() => {
                const hadSavedLocation = returnToSavedLocation(player);
                if (hadSavedLocation === undefined)
                    return;
                player.sendMessage({
                    translate: hadSavedLocation
                        ? "finearts_island_dimension.ui.island.returned_to_overworld"
                        : "finearts_island_dimension.ui.island.returned_to_spawn",
                });
            });
            return {
                status: CustomCommandStatus.Success,
            };
        });
    });
}
