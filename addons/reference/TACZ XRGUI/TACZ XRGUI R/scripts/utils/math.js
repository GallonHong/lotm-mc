export function toRad(degree) { return (Math.PI / 180)*degree }
export function toDeg(rad) { return (180 / Math.PI)*rad }


export class Vector {
    static add(vec1, vec2, ingoredAxies=[]) {
        const result = {...vec1}
        for (const axis of Object.keys(vec1)) {
            if (ingoredAxies.includes(axis)) continue
            result[axis] += vec2[axis]
        }
        return result
    }
    
    static subtract(vec1, vec2, ingoredAxies=[]) {
        const result = {...vec1}
        for (const axis of Object.keys(vec1)) {
            if (ingoredAxies.includes(axis)) continue
            result[axis] -= vec2[axis]
        }
        return result
    }
    
    static scale(vec1, scalar, ingoredAxies=[]) {
        const result = {...vec1}
        for (const axis of Object.keys(vec1)) {
            if (ingoredAxies.includes(axis)) continue
            result[axis] *= scalar
        }
        return result
    }
    
    static offset(vec, offset, ingoredAxies=[]) {
        const result = {...vec}
        for (const axis of Object.keys(vec)) {
            if (ingoredAxies.includes(axis)) continue
            result[axis] += offset
        }
        return result
    }

    static floor(vec, ingoredAxies=[]) {
        const result = {...vec}
        for (const axis of Object.keys(vec)) {
            if (ingoredAxies.includes(axis)) continue
            result[axis] = Math.floor(result[axis])
        }
        return result
    }

    static normalize(vec) {
        const dist = this.getDist({x: 0, y: 0, z: 0}, vec)
        const result = {}
        for (const axis of Object.keys(vec)) result[axis] = vec[axis]/dist
        return vec
    }

    static cross(vec1, vec2) {
        return {
            x: vec1.y * vec2.z - vec1.z * vec2.y,
            y: vec1.z * vec2.x - vec1.x * vec2.z,
            z: vec1.x * vec2.y - vec1.y * vec2.x
        }
    }

    static multiply(vec1, vec2, ingoredAxies=[]) {
        const result = {...vec1}
        for (const axis of Object.keys(vec1)) {
            if (ingoredAxies.includes(axis)) continue
            result[axis] *= vec2[axis]
        }
        return result
    }

    static getDist(p1, p2) {
        let total = 0
        for (const axis of Object.keys(p1)) total += Math.pow((p1[axis] - p2[axis]), 2)
        return Math.sqrt(total)
    }
    
    static stringifyVector(vector) { return JSON.stringify(vector) }
    static parseVector(vector) { return JSON.parse(vector) }

    static applyLocalVec(globalVector, localVector) {
        const forward = Vector.normalize(globalVector)
        const right = Vector.normalize(Vector.cross(forward, { x: 0, y: 1, z: 0 }))
        const up = Vector.cross(right, forward)
    
        return Vector.add(
            Vector.scale(forward, localVector.x),
            Vector.add(Vector.scale(up, localVector.y), Vector.scale(right, localVector.z))
        )
    }
}

export class Degrees {
    static toVector(rotation) {
        const radRotation = {}
        for (const axis of Object.keys(rotation)) radRotation[axis] = toRad(rotation[axis])
        return {
            x: -Math.cos(radRotation.x) * Math.sin(radRotation.y),
            y: -Math.sin(radRotation.x),
            z: Math.cos(radRotation.x) * Math.cos(radRotation.y),
        }
    }
}