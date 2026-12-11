import { getMaxAmmo, tacticalReload } from "../utils/guns/reload"
import { getGunData } from "../utils/guns/guns"
import { Inventory } from "../utils/inventory"
import { inspect } from "./inspect"
import { isMinigun } from "../utils/guns/checks"


export function gunRightClick(player) {
    if (player.firing || player.preFiring || player.reloading) return

    const itemHeld = Inventory.getMainHandItem(player)
    const gunID = itemHeld.getDynamicProperty("gun:id")
    const { ammo } = getGunData(gunID)

    let canReload = (ammo > 0) && (ammo < getMaxAmmo(itemHeld) + 1)
    if (isMinigun(itemHeld)) canReload = false
    
    if (canReload) tacticalReload(player, itemHeld)
    else inspect(player, itemHeld, ammo)
}