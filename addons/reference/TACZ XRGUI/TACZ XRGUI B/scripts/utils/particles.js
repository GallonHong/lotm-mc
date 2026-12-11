import { MolangVariableMap } from "@minecraft/server"
import { Vector } from "./math"


export class Particles {
    static setMolang(data={}) {
        const molang = new MolangVariableMap()
        for (const key of Object.keys(data)) molang.setFloat(`variable.${key}`, data[key])
        return molang
    }


    static spawnBulletHole(dimension, hitLocation, blockLocation) {
        const vectorMap = {}
        vectorMap[Vector.stringifyVector({ x: 1, y: 0, z: 0 })] = "tacz:bullethole_x"
        vectorMap[Vector.stringifyVector({ x: 0, y: 1, z: 0 })] = "tacz:bullethole_y"
        vectorMap[Vector.stringifyVector({ x: 0, y: 0, z: 1 })] = "tacz:bullethole_z"

        const centeredOrigin = Vector.offset(Vector.floor(blockLocation), 0.5)

        const locDiff = Vector.subtract(centeredOrigin, hitLocation)

        let highestValue = 0
        let bestAxis = undefined
        for (const axis of Object.keys(locDiff)) {
            const axisValue = locDiff[axis]
            if (Math.abs(axisValue) <= Math.abs(highestValue)) continue 

            highestValue = axisValue
            bestAxis = axis
        }

        const vector = { x: 0, y: 0, z: 0 }
        vector[bestAxis] = Math.abs(highestValue)/Math.abs(highestValue)

        const particle = vectorMap[Vector.stringifyVector(vector)]
        // world.sendMessage(`${stringifyVector(vector)}: ${particle}`)
        if (particle === undefined) return

        const particleLocation = {}
        for (const axis of Object.keys(hitLocation)) particleLocation[axis] = hitLocation[axis]
        particleLocation[bestAxis] -= (highestValue/Math.abs(highestValue))/100

        if (!dimension.isChunkLoaded(particleLocation)) return
        
        dimension.spawnParticle(particle, particleLocation)
    }


    static spawnTracer(dimension, startingPos, endingPos) {
        const vectorDiff = Vector.subtract(startingPos, endingPos)
        const vectorLength = Vector.getDist({x:0,y:0,z:0}, vectorDiff)

        const finaleLocation = {}
        for (const axis of Object.keys(startingPos)) finaleLocation[axis] = startingPos[axis] - (vectorDiff[axis]/2)

        const molangData = { width: vectorLength/2, height: 0.05 }
        for (const axis of Object.keys(vectorDiff)) molangData[`direct${axis}`] = vectorDiff[axis]
        const molang = this.setMolang(molangData)

        dimension.spawnParticle("tacz:tracer", finaleLocation, molang)
        dimension.spawnParticle("tacz:muzzleflash", startingPos, molang)
    }
}