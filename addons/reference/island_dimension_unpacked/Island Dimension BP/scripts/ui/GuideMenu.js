import { BlockTypes, ItemTypes, } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { ACTIVE_FISH_CATALOG } from "../Fishing/FishingRarity";
import { CROP_CATALOG_DATA } from "../Fruits/CropCatalogData";
import { MAX_UNLOCKABLE_CHUNKS } from "../IslandManager/Island";
import { TAG_ADMIN } from "../IslandManager/IslandManager";
import { MSG_Creator } from "../utils/MSGcreator";
import { uiRaw, uiText, uiTr } from "./UITexts";
const ADMIN_TAG_COMMAND_SELF = `/tag @s add ${TAG_ADMIN}`;
const ADMIN_TAG_COMMAND_OTHER = `/tag <player> add ${TAG_ADMIN}`;
function recipeManager() {
    const shell = ItemTypes.get("minecraft:nautilus_shell")?.localizationKey;
    const heart = ItemTypes.get("minecraft:heart_of_the_sea")?.localizationKey;
    const obsidian = ItemTypes.get("minecraft:obsidian")?.localizationKey;
    const conduit = ItemTypes.get("minecraft:conduit")?.localizationKey;
    const msg = new MSG_Creator()
        .addText("§aN: §r")
        .addText(shell ?? "minecraft:nautilus_shell", true)
        .addText("§bH: §r")
        .addText(heart ?? "minecraft:heart_of_the_sea", true)
        .addText("§5O: §r")
        .addText(obsidian ?? "minecraft:obsidian", true)
        .addText("§3C: §r")
        .addText(conduit ?? "minecraft:conduit", true)
        .addText("\n", true)
        .addText("     ")
        .addText("| §aN§r ")
        .addText("| §3C§r |")
        .addText(" §aN§r |", true)
        .addText("     ")
        .addText("| §5O§r ")
        .addText("| §bH§r |")
        .addText(" §5O§r |", true)
        .addText("     ")
        .addText("| §5O§r ")
        .addText("| §5O§r |")
        .addText(" §5O§r |", true);
    return msg.compositeRaw();
}
function pirateShipRecipe() {
    const msg = new MSG_Creator()
        .addText("§bB: §r")
        .addText("finearts_island_dimension.ui.island.guide.boats.any_boat")
        .addText("§7x1§r", true)
        .addText("§6#: §r")
        .addText("finearts_island_dimension.ui.island.guide.boats.any_planks")
        .addText("§7x5§r", true)
        .addText("§a")
        .addText("finearts_island_dimension.ui.island.guide.boats.output")
        .addText(ItemTypes.get("finearts_island_dimension:pirate_ship_item")
        ?.localizationKey ?? "item.finearts_island_dimension:pirate_ship_item")
        .addText("§7x1§r", true)
        .addText("§6")
        .addText("finearts_island_dimension.ui.island.guide.boats.crafting_table", true)
        .addText("\n", true)
        .addText("§o      | §6#§r §o| §bB§r §o| §6#§r §o|", true)
        .addText("§o      | §6#§r §o| §6#§r §o| §6#§r §o|", true)
        .addText("§o      |   |   |   |", true);
    return msg.compositeRaw();
}
function bigPirateShipRecipe() {
    const msg = new MSG_Creator()
        .addText("§bB: §r")
        .addText("finearts_island_dimension.ui.island.guide.boats.banner")
        .addText("§7x2§r", true)
        .addText("§dP: §r")
        .addText(ItemTypes.get("finearts_island_dimension:pirate_ship_item")
        ?.localizationKey ?? "item.finearts_island_dimension:pirate_ship_item")
        .addText("§7x3§r", true)
        .addText("§6W: §r")
        .addText("finearts_island_dimension.ui.island.guide.boats.any_planks")
        .addText("§7x2§r", true)
        .addText("§a")
        .addText("finearts_island_dimension.ui.island.guide.boats.output")
        .addText(ItemTypes.get("finearts_island_dimension:big_pirate_ship_item")
        ?.localizationKey ??
        "item.finearts_island_dimension:big_pirate_ship_item")
        .addText("§7x1§r", true)
        .addText("§6")
        .addText("finearts_island_dimension.ui.island.guide.boats.crafting_table", true)
        .addText("\n", true)
        .addText("§o      |   | §bB§r §o|   |", true)
        .addText("§o      | §dP§r §o| §bB§r §o| §dP§r §o|", true)
        .addText("§o      | §6W§r §o| §dP§r §o| §6W§r §o|", true);
    return msg.compositeRaw();
}
function scarecrowRecipe() {
    const hayBale = ItemTypes.get("minecraft:hay_block")?.localizationKey;
    const pirateBone = ItemTypes.get("finearts_island_dimension:pirate_bone")?.localizationKey;
    const scarecrow = ItemTypes.get("finearts_island_dimension:scarecrow")?.localizationKey;
    const msg = new MSG_Creator()
        .addText("§eH: §r")
        .addText(hayBale ?? "minecraft:hay_block")
        .addText("§7x1§r", true)
        .addText("§aB: §r")
        .addText(pirateBone ?? "finearts_island_dimension:pirate_bone")
        .addText("§7x4§r", true)
        .addText("§aOutput: §r")
        .addText(scarecrow ?? "finearts_island_dimension:scarecrow")
        .addText("§7x1§r", true)
        .addText("\n", true)
        .addText("      ")
        .addText("|   ")
        .addText("| §eH§r |")
        .addText("   |", true)
        .addText("      ")
        .addText("| §aB§r")
        .addText("| §aB§r |")
        .addText(" §aB§r |", true)
        .addText("      ")
        .addText("|   ")
        .addText("| §aB§r |")
        .addText("   |", true);
    return msg.compositeRaw();
}
function backButton() {
    return uiTr("finearts_island_dimension.ui.common.back");
}
function title(key) {
    return uiRaw(uiText("§6§l"), uiTr(key), uiText("§r"));
}
function subtitle(key) {
    return uiRaw(uiText("§o§7"), uiTr(key), uiText("§r"));
}
function subtitleRaw(...parts) {
    return uiRaw(uiText("§o§7"), ...parts, uiText("§r"));
}
function keyValue(labelKey, value) {
    return uiRaw(uiTr(labelKey), uiText(`: §e§o${value}§r`));
}
function bodyPoint(key) {
    return bodyPointRaw(uiTr(key));
}
function bodyPointRaw(...parts) {
    return uiRaw(uiText("§o§9*§r "), ...parts, uiText("§r"));
}
export class GuideMenu {
    show(player, onBack) {
        const isAdmin = player.hasTag(TAG_ADMIN);
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.guide.title"))
            .label(title("finearts_island_dimension.ui.island.guide.player.title"))
            .label(subtitleRaw(uiTr("finearts_island_dimension.ui.island.guide.player.intro"), uiText(" "), uiTr("finearts_island_dimension.ui.island.guide.player.admin_requires_tag"), uiText("\n"), keyValue("finearts_island_dimension.ui.island.guide.command", ADMIN_TAG_COMMAND_SELF)))
            .label(subtitle("finearts_island_dimension.ui.island.guide.player.exploration_intro"))
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.dimension.title"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.dimension.private_world"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.dimension.protected_island"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.dimension.visitor_permissions"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.dimension.one_island"))
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.manager.title"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.manager.recipe"))
            .label(recipeManager())
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.manager.command"));
        const actions = [];
        form.button(uiRaw(uiText("§l"), uiTr("finearts_island_dimension.ui.island.guide.island_manager.button")));
        actions.push(() => this.showIslandManager(player, () => this.show(player, onBack)));
        form.button(uiRaw(uiText("§l"), uiTr("finearts_island_dimension.ui.island.guide.boats.button")));
        actions.push(() => this.boatShipInformation(player, onBack));
        form.button(uiRaw(uiText("§l"), uiTr("finearts_island_dimension.ui.island.guide.fruits.button")));
        actions.push(() => this.fruitsInformation(player, onBack));
        form.button(uiRaw(uiText("§l"), uiTr("finearts_island_dimension.ui.island.guide.fishing.button")));
        actions.push(() => this.fishingInformation(player, onBack));
        if (isAdmin) {
            form.divider();
            form.button(uiRaw(uiText("§l"), uiTr("finearts_island_dimension.ui.island.guide.admin.button")));
            actions.push(() => this.showAdmin(player, () => this.show(player, onBack)));
        }
        form.button(onBack ? backButton() : uiTr("finearts_island_dimension.ui.common.close"));
        actions.push(() => onBack?.());
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
    showIslandManager(player, onBack) {
        const form = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.guide.island_manager.title"))
            .label(subtitle("finearts_island_dimension.ui.island.guide.island_manager.intro"))
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.create_expand.title"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.island_manager.portal_first"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.island_manager.portal_later"))
            .label(bodyPointRaw(uiTr("finearts_island_dimension.ui.island.guide.create_expand.expand_intro"), uiText("\n "), uiTr("finearts_island_dimension.ui.island.guide.create_expand.limit_prefix"), uiText(` §r§l${MAX_UNLOCKABLE_CHUNKS}§r `), uiTr("finearts_island_dimension.ui.island.guide.create_expand.limit_suffix"), uiText("\n\n §6"), uiTr("finearts_island_dimension.ui.island.guide.create_expand.how_title"), uiText("§r\n §e1.§r "), uiTr("finearts_island_dimension.ui.island.guide.create_expand.step_1"), uiText("\n §e2.§r "), uiTr("finearts_island_dimension.ui.island.guide.create_expand.step_2"), uiText("\n §e3.§r "), uiTr("finearts_island_dimension.ui.island.guide.create_expand.step_3"), uiText("\n §e4.§r "), uiTr("finearts_island_dimension.ui.island.guide.create_expand.step_4")))
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.spawn_members.title"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.spawn_members.teleport_point"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.spawn_members.manage_members"))
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.permissions.title"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.permissions.intro"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.permissions.pvp"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.permissions.hit_entities"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.permissions.interact_entities"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.permissions.open_containers"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.permissions.interact_blocks"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.permissions.use_items"))
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.friends_delete_return.title"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.friends_delete_return.friend_islands"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.island_manager.portal_travel"))
            .button(backButton());
        form.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            onBack();
        });
    }
    showAdmin(player, onBack) {
        new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.guide.admin.title"))
            .label(title("finearts_island_dimension.ui.island.guide.admin.access.title"))
            .label(subtitle("finearts_island_dimension.ui.island.guide.admin.access.intro"))
            .label(keyValue("finearts_island_dimension.ui.island.guide.admin.access.give_admin", ADMIN_TAG_COMMAND_OTHER))
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.admin.menu.title"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.admin.menu.stats"))
            .label(uiTr("finearts_island_dimension.ui.island.guide.admin.menu.stats_details"))
            .label(uiTr("finearts_island_dimension.ui.island.guide.admin.menu.stats_manage"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.admin.menu.create_new"))
            .label(uiTr("finearts_island_dimension.ui.island.guide.admin.menu.create_new_details"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.admin.menu.generate_for_other"))
            .label(uiTr("finearts_island_dimension.ui.island.guide.admin.menu.generate_for_other_details"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.admin.menu.add_chunk"))
            .label(uiTr("finearts_island_dimension.ui.island.guide.admin.menu.add_chunk_details"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.admin.menu.delete_chunk"))
            .label(uiTr("finearts_island_dimension.ui.island.guide.admin.menu.delete_chunk_details"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.admin.menu.delete_player_island"))
            .label(uiTr("finearts_island_dimension.ui.island.guide.admin.menu.delete_player_island_details"))
            .button(backButton())
            .show(player)
            .then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            onBack();
        });
    }
    tieredGuide(player, config) {
        const menu = new ActionFormData()
            .title(uiTr(config.titleKey))
            .label(subtitle(config.introKey));
        const actions = [];
        if (config.featured) {
            menu.button(uiRaw(uiText("§l"), uiTr(config.featured.labelKey)), config.featured.asset.icon);
            actions.push(config.featured.select);
        }
        let tier;
        for (const item of config.items) {
            if (item.tier !== tier) {
                tier = item.tier;
                menu.divider().label(subtitle(`${config.tierKeyPrefix}.${tier}`));
            }
            const asset = config.asset(item);
            menu.button(assetLabel(asset.id), asset.icon);
            actions.push(config.select(item));
        }
        menu.button(backButton());
        actions.push(config.back);
        menu.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
    boatShipInformation(player, onBack) {
        const pirateShip = "finearts_island_dimension:pirate_ship_item";
        const bigPirateShip = "finearts_island_dimension:big_pirate_ship_item";
        const menu = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.guide.boats.title"))
            .label(subtitle("finearts_island_dimension.ui.island.guide.boats.intro"))
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.boats.pirate.title"))
            .label(pirateShipRecipe())
            .divider()
            .label(title("finearts_island_dimension.ui.island.guide.boats.big.title"))
            .label(bigPirateShipRecipe())
            .button(assetLabel(pirateShip), itemIcon(pirateShip))
            .button(assetLabel(bigPirateShip), itemIcon(bigPirateShip))
            .button(backButton());
        const actions = [
            () => this.boatShipInformation(player, onBack),
            () => this.boatShipInformation(player, onBack),
            () => this.show(player, onBack),
        ];
        menu.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
    fruitsInformation(player, onBack) {
        this.tieredGuide(player, {
            titleKey: "finearts_island_dimension.ui.island.guide.fruits.title",
            introKey: "finearts_island_dimension.ui.island.guide.fruits.intro",
            tierKeyPrefix: "finearts_island_dimension.ui.island.guide.fruits.tier",
            items: fruitsInformation,
            asset: (fruit) => fruit.product,
            select: (fruit) => () => this.fruitInfo(player, fruit, onBack),
            featured: {
                asset: scarecrowAsset,
                labelKey: "finearts_island_dimension.ui.island.guide.fruits.scarecrow.button",
                select: () => this.scarecrowInfo(player, onBack),
            },
            back: () => this.show(player, onBack),
        });
    }
    fishingInformation(player, onBack) {
        this.tieredGuide(player, {
            titleKey: "finearts_island_dimension.ui.island.guide.fishing.title",
            introKey: "finearts_island_dimension.ui.island.guide.fishing.intro",
            tierKeyPrefix: "finearts_island_dimension.ui.island.guide.fruits.tier",
            items: fishingInformation,
            asset: (fish) => ({ id: fish.item, icon: fishIcon(fish.item) }),
            select: (fish) => () => this.fishInfo(player, fish, onBack),
            back: () => this.show(player, onBack),
        });
    }
    scarecrowInfo(player, onBack) {
        const menu = new ActionFormData()
            .title(uiTr("finearts_island_dimension.ui.island.guide.fruits.scarecrow.title"))
            .label(subtitle("finearts_island_dimension.ui.island.guide.fruits.scarecrow.intro"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.fruits.scarecrow.crows"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.fruits.scarecrow.frighten"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.fruits.scarecrow.range"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.fruits.scarecrow.bones"))
            .label(scarecrowRecipe())
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.fruits.scarecrow.wear"))
            .label(bodyPoint("finearts_island_dimension.ui.island.guide.fruits.scarecrow.replacement"))
            .button(assetLabel(scarecrowAsset.id), scarecrowAsset.icon)
            .button(backButton());
        const actions = [
            () => this.scarecrowInfo(player, onBack),
            () => this.fruitsInformation(player, onBack),
        ];
        menu.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
    fishInfo(player, fish, onBack) {
        const menu = new ActionFormData()
            .title(assetLabel(fish.item))
            .label(subtitle(fishDescriptionKey(fish.item)));
        menu.label(bodyPointRaw({ text: "§9" }, uiTr("finearts_island_dimension.ui.island.guide.fishing.field.tier"), uiText(":§r "), uiTr(`finearts_island_dimension.ui.island.guide.fruits.tier.${fish.tier}`)));
        menu.label(bodyPointRaw({ text: "§9" }, uiTr("finearts_island_dimension.ui.island.guide.fishing.field.location"), uiText(":§r "), uiTr(`finearts_island_dimension.ui.island.guide.fishing.location.${fish.bestLocation}`)));
        menu.label(bodyPoint("finearts_island_dimension.ui.island.guide.fishing.field.item"));
        menu.button(assetLabel(fish.item), fishIcon(fish.item));
        const actions = [
            () => this.fishInfo(player, fish, onBack),
            () => this.fishingInformation(player, onBack),
        ];
        menu.button(backButton());
        menu.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
    fruitInfo(player, fruit, onBack) {
        const menu = new ActionFormData()
            .title(uiTr(fruit.nameKey))
            .label(subtitle(`finearts_island_dimension.ui.island.guide.fruits.info.${fruit.slug}`));
        menu.label(bodyPointRaw({ text: "§9" }, uiTr("finearts_island_dimension.ui.island.guide.fruits.field.tier"), uiText(":§r "), uiTr(`finearts_island_dimension.ui.island.guide.fruits.tier.${fruit.tier}`)));
        menu.label(bodyPointRaw({ text: "§9" }, uiTr("finearts_island_dimension.ui.island.guide.fruits.field.placement"), uiText(":§r "), uiRaw(...fruit.placements.flatMap((placement, index) => [
            index > 0 ? uiText(", ") : uiText(""),
            uiTr(`finearts_island_dimension.ui.island.guide.fruits.placement.${placement}`),
        ]))));
        menu.label(bodyPointRaw({ text: "§9" }, uiTr("finearts_island_dimension.ui.island.guide.fruits.field.acquisition"), uiText(":§r "), uiTr(`finearts_island_dimension.ui.island.guide.fruits.acquisition.${fruit.acquisition}`)));
        const actions = [];
        const addAsset = (labelKey, asset) => {
            menu.label(bodyPoint(labelKey));
            menu.button(assetLabel(asset.id), asset.icon);
            actions.push(() => this.fruitInfo(player, fruit, onBack));
        };
        if (fruit.product.id === fruit.planting.id) {
            addAsset("finearts_island_dimension.ui.island.guide.fruits.field.product_planting", fruit.product);
        }
        else {
            addAsset("finearts_island_dimension.ui.island.guide.fruits.field.product", fruit.product);
            addAsset("finearts_island_dimension.ui.island.guide.fruits.field.planting", fruit.planting);
        }
        for (const block of fruit.growingBlocks) {
            menu.button(assetLabel(block.id), fruit.slug === "volcano_melon" ? block.icon : undefined);
            actions.push(() => this.fruitInfo(player, fruit, onBack));
        }
        if (fruit.spawnedBlocks) {
            menu.label(bodyPoint("finearts_island_dimension.ui.island.guide.fruits.field.produced"));
            for (const block of fruit.spawnedBlocks) {
                menu.button(assetLabel(block.id), block.icon);
                actions.push(() => this.fruitInfo(player, fruit, onBack));
            }
        }
        menu.button(backButton());
        actions.push(() => this.fruitsInformation(player, onBack));
        menu.show(player).then((res) => {
            if (res.canceled || res.selection === undefined)
                return;
            actions[res.selection]?.();
        });
    }
}
const fishTiers = [
    "common",
    "rare",
    "exotic",
    "legendary",
];
const fishBestLocations = {
    common: "ocean",
    rare: "any_dungeon",
    exotic: "dungeon_3",
    legendary: "dungeon_3",
};
const scarecrowAsset = {
    id: "finearts_island_dimension:scarecrow",
    icon: "textures/finearts/island_dimension/items/scarecrow.png",
};
const assetLabel = (id) => {
    const key = ItemTypes.get(id)?.localizationKey ?? BlockTypes.get(id)?.localizationKey;
    return key ? uiTr(key) : uiText(id);
};
const catalog = CROP_CATALOG_DATA;
const itemIconOverrides = {
    "finearts_island_dimension:pirate_ship_item": "textures/finearts/island_dimension/items/boat.png",
    "finearts_island_dimension:big_pirate_ship_item": "textures/finearts/island_dimension/items/pirate_ship.png",
    "finearts_island_dimension:storm_coconut_slice": "textures/finearts/island_dimension/items/storm_coconut.png",
    "finearts_island_dimension:portobello_moshroom_item": "textures/finearts/island_dimension/items/salted_portobello.png",
};
const itemIcon = (id) => {
    return (itemIconOverrides[id] ??
        `textures/finearts/island_dimension/items/${id.split(":").pop()}.png`);
};
const growingBlock = (species) => ({
    id: species.plantBlock,
    icon: `textures/finearts/island_dimension/crops/${species.slug}/stage_0.png`,
});
const fishSlug = (item) => item.split(":").pop() ?? item;
const fishIcon = (item) => `textures/finearts/island_dimension/items/fishes/${fishSlug(item)}.png`;
const fishDescriptionKey = (item) => `finearts_island_dimension.ui.island.guide.fishing.description.${fishSlug(item)}`;
const fishingInformation = fishTiers.flatMap((tier) => ACTIVE_FISH_CATALOG[tier].map((entry) => ({
    item: entry.item,
    tier,
    bestLocation: fishBestLocations[tier],
})));
const fruitsInformation = catalog.species
    .filter(({ slug }) => slug !== "portobello_moshroom_side")
    .map((species) => {
    const sidePortobello = catalog.species.find(({ slug }) => slug === "portobello_moshroom_side");
    const portobello = species.slug === "portobello_moshroom";
    const placements = portobello && sidePortobello
        ? [species.placement, sidePortobello.placement]
        : [species.placement];
    const growingBlocks = [growingBlock(species)];
    if (portobello && sidePortobello) {
        growingBlocks.push(growingBlock(sidePortobello));
    }
    const spawnedBlocks = species.slug === "volcano_melon" && species.producedFruitBlock
        ? [
            {
                id: species.producedFruitBlock,
                icon: "textures/finearts/island_dimension/crops/volcano_melon/fruit.png",
            },
        ]
        : undefined;
    return {
        slug: species.slug,
        nameKey: `finearts_island_dimension.ui.island.guide.fruits.name.${species.slug}`,
        tier: species.tier,
        placements,
        acquisition: species.contexts.includes("wilderness")
            ? "wilderness"
            : "dungeon",
        product: { id: species.productItem, icon: itemIcon(species.productItem) },
        planting: {
            id: species.plantingItem,
            icon: itemIcon(species.plantingItem),
        },
        growingBlocks,
        spawnedBlocks,
    };
});
