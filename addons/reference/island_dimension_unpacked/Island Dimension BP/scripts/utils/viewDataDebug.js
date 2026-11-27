import { system, world } from "@minecraft/server";
import { MSG_Creator } from "./MSGcreator";
export function viewDataDebug() {
    system.runInterval(() => {
        const player = world.getAllPlayers()[0];
        if (!player)
            return;
        const block = player.getBlockFromViewDirection({ maxDistance: 5 });
        if (!block)
            return;
        const blockData = block.block.permutation.getAllStates();
        const msg = new MSG_Creator()
            .addText(`§3block:§r §l${block.block.typeId}`, true);
        for (const data of Object.values(blockData)) {
            msg.addText(`${data}`, true);
        }
        player.onScreenDisplay.setActionBar(msg.composite());
    }, 1);
}
