import { animationsLogic } from "./variables/animations/targetBlocks"
import { system } from "@minecraft/server"
import { Vector } from "./utils/math"

export const blockOffsets = {
    1: { x: 0, y: 0, z: 0 },
    2: { x: 0, y: 1, z: 0 }
}

export function calculateRotation(direction) {
    const directions = {
        "east": 90,
        "north": 0,
        "south": 180,
        "west": -90
    }
    return directions[direction.toLowerCase()] || 0
}

export function targetBlockHit(block) {
    if (!block.dimension.isChunkLoaded(block.location)) return
    if (block?.typeId !== "tacz:target_block") return

    const { dimension, permutation } = block
    if (permutation.getState("tacz:animation") !== 1) return
    
    const currentType = permutation.getState("tacz:y_lvl")
    const targetOrigin = Vector.add(Vector.add(block.location, Vector.scale(blockOffsets[currentType], -1)), {x:0.5, y:0, z:0.5})
    dimension.playSound("target.hit", Vector.offset(targetOrigin, 0.5))

    //// Target Entity
        const rotation = calculateRotation(permutation.getState("minecraft:cardinal_direction"))
        const entityData = { entity: undefined, rotation: rotation, dimension: dimension, targetOrigin: targetOrigin }
        let animTimeline = 0

        for (const index in animationsLogic) {
            const animationLogic = animationsLogic[index]
            animTimeline += Number(animationLogic.time)
            system.runTimeout(() => {
                entityData.entity = animationsLogic[index]["entity"](entityData)
            }, animTimeline*20)
        }
    ////


    //// Target block
        for (const type of Object.keys(blockOffsets)) {
            const blockData = {}
            const offset = blockOffsets[type]
            const blockLocation = Vector.add(targetOrigin, offset)
            
            const block = dimension.getBlock(blockLocation)
            blockData.block = block

            const permutation = block.permutation.getAllStates()
            blockData.permutation = permutation

            let animTimeline = 0
            for (const index in animationsLogic) {
                const animationLogic = animationsLogic[index]
                animTimeline += Number(animationLogic.time)
                system.runTimeout(() => {
                    animationsLogic[index]["block"](blockData)
                }, animTimeline*20)
            }
        }
    ////
}

export function targetDestroy(block, blockPermutation) {
    if (blockPermutation?.type.id !== "tacz:target_block") return

    const currentType = blockPermutation.getState("tacz:y_lvl")
    const blockOffset = blockOffsets[currentType]
    const targetOrigin = Vector.add(block.location, Vector.scale(blockOffset, -1))

    for (const type of Object.keys(blockOffsets)) {
        if (type == currentType) continue
        system.runTimeout(() => block.dimension.setBlockType(Vector.add(targetOrigin, blockOffsets[type]), "minecraft:air") )
    }
}