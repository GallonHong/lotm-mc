import { world } from "@minecraft/server"


export class AttachmentVariables {
    static getPlayerVariables(player) { return player.variables }
    static clearBeforeVars(player) {
        if (player?.variables?.beforeVars === undefined) {
            player.variables = { currentVars: {}, beforeVars: {} }
            return
        }
        player.variables.beforeVars = {}
    }

    static setVariables(player, data) {
        if (player?.variables?.currentVars === undefined || player.variables?.beforeVars === undefined) {
            player.variables = { currentVars: { ...data }, beforeVars: {} }
            return
        }
        for (const variableID in data) player.variables.currentVars[variableID] = data[variableID]
    }

    static applyVariables() {
        for (const player of world.getAllPlayers()) {
            const playerVariables = this.getPlayerVariables(player)
            if (!playerVariables) return

            const currentVars = playerVariables?.currentVars
            const beforeVars = playerVariables?.beforeVars
            
            for (const variableID of Object.keys(currentVars)) {
                if (currentVars[variableID] === beforeVars[variableID]) delete currentVars[variableID]
                else beforeVars[variableID] = currentVars[variableID]
            }
            if (Object.keys(currentVars).length === 0) return
            
            const combinedData = { ...currentVars, "t.player_name": `'${player.name}'` }
            for (let i = 0; i < 3; i++) combinedData[`v.__random_${i}__`] = (Math.random() * 1e3) << 0
            
            let stringifiedData = ""
            for (const variableID of Object.keys(combinedData)) stringifiedData += `${variableID}=${combinedData[variableID]}; `

            player.playAnimation(
                "animation.attachment.data_transfer.empty", {
                    controller: "__animation.attachment.data_transfer.empty_send_data__",
                    stopExpression: (stringifiedData + "return 0;")
                }
            )
            player.variables.currentVars = {}
        }
    }
}


export function padString(string) { return (string.padEnd(50, "\t")) }
export function displayUI(player, data) {
    const { icons, ammo, minigun } = data
    
    let stringifiedData = `ammo:`
    stringifiedData += `${padString(icons.gun)}`
    stringifiedData += `${padString(icons.bullet)}`
    
    stringifiedData += `:${ammo.count},${ammo.max},`
    stringifiedData += `${minigun.state},${Math.floor(minigun.percentage*10)}`
    
    player.onScreenDisplay.setTitle(stringifiedData)
}

export function hideUI(player) {
    player.onScreenDisplay.setTitle("ammo:")
}