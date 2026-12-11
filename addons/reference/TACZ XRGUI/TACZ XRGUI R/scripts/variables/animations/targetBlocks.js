import { BlockPermutation } from "@minecraft/server"

export const animationsLogic = [
    { // when proj hit target
        time: 0,
        "entity": (data) => {
            return data.dimension.spawnEntity("tacz:target", data.targetOrigin, {
                initialRotation: data.rotation,
                spawnEvent: "target_down",
                initialPersistence: true
            })
        },
        "block": (data) => {
            const { permutation, block } = data
            const editedPermutation = { ...permutation, "tacz:animation": 2 }
            block.setPermutation(BlockPermutation.resolve(block?.typeId, editedPermutation))
        }
    },

    { // 0.5s later
        time: 0.5,
        "entity": (data) => {
            data.entity.triggerEvent("instant_despawn");
            return undefined
        },
        "block": (data) => {
            const { permutation, block } = data
            const editedPermutation = { ...permutation, "tacz:animation": 3 }
            block.setPermutation(BlockPermutation.resolve(block?.typeId, editedPermutation))
        }
    },
    
    { // 5s later
        time: 5,
        "entity": (data) => {
            return data.dimension.spawnEntity("tacz:target", data.targetOrigin, {
                initialRotation: data.rotation,
                spawnEvent: "target_up",
                initialPersistence: true
            })
        },
        "block": (data) => {
            const { permutation, block } = data
            const editedPermutation = { ...permutation, "tacz:animation": 2 }
            block.setPermutation(BlockPermutation.resolve(block?.typeId, editedPermutation))
        }
    },

    { // 0.5s later ( cleanup )
        time: 0.5,
        "entity": (data) => {
            data.entity.triggerEvent("instant_despawn")
            return undefined
        },
        "block": (data) => {
            const { permutation, block } = data
            const editedPermutation = { ...permutation, "tacz:animation": 1 }
            block.setPermutation(BlockPermutation.resolve(block?.typeId, editedPermutation))
        }
    }
]