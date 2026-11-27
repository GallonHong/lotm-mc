/** Returns the shortest Euclidean distance from a point to a unit block volume. */
export function distanceToCropVolume(point, crop) {
    const dx = Math.max(crop.x - point.x, 0, point.x - (crop.x + 1));
    const dy = Math.max(crop.y - point.y, 0, point.y - (crop.y + 1));
    const dz = Math.max(crop.z - point.z, 0, point.z - (crop.z + 1));
    return Math.hypot(dx, dy, dz);
}
export function isWithinCropVolumeDistance(point, crop, maximumDistance = 1) {
    const distance = distanceToCropVolume(point, crop);
    const tolerance = Number.EPSILON * Math.max(1, maximumDistance) * 4;
    return distance <= maximumDistance + tolerance;
}
