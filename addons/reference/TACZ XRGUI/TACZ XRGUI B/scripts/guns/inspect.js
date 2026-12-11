import { getGunConfig } from "../utils/guns/guns"

export function inspect(player, itemStack, ammo) {
    if (player.preFiring || player.reloading || player.firing) return
    let category = "attachable_inspect"

    if (ammo === 0) {
        category = "attachable_emptyinspect"
        
        const gunConfig = getGunConfig(itemStack)
        const sound = gunConfig?.emptyInspectSound ?? `${itemStack?.typeId.split(":")[1]}.emptyinspect`
        player.dimension.playSound(sound, player.getHeadLocation())
    }
    
    player.startItemCooldown(category, 4)
}