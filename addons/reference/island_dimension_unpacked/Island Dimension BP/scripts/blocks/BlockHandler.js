import { system } from "@minecraft/server";
import { CropFruitSpawner } from "./CustomComponents/CropFruitSpawner";
import { CropGrowth } from "./CustomComponents/CropGrowth";
import { IslandPortal } from "./CustomComponents/IslandPortal";
import { PORTOBELLO_PLANTER_COMPONENT_NAME, PortobelloPlanterComponent, } from "./CustomComponents/PortobelloPlanter";
CropFruitSpawner.start();
system.beforeEvents.startup.subscribe(({ blockComponentRegistry, itemComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent(CropGrowth.componentName, CropGrowth.getComponent());
    blockComponentRegistry.registerCustomComponent(CropFruitSpawner.componentName, CropFruitSpawner.getComponent());
    blockComponentRegistry.registerCustomComponent(IslandPortal.componentName, IslandPortal.getComponent());
    itemComponentRegistry.registerCustomComponent(PORTOBELLO_PLANTER_COMPONENT_NAME, PortobelloPlanterComponent);
    IslandPortal.start();
});
