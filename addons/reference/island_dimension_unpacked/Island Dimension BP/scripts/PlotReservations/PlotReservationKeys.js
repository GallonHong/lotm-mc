export function reservationKey(plot) {
    return `plotReservation_v1_${plot.plotX}_${plot.plotZ}`;
}
export function legacyOwnerKey(plot) {
    return `plotOwner_${plot.plotX}_${plot.plotZ}`;
}
export function operationKey(reservationId) {
    return `plotReservationOp_v1_${reservationId}`;
}
export function issueKey(plot) {
    return `plotReservationIssue_v1_${plot.plotX}_${plot.plotZ}`;
}
export function playerPlotsKey(ownerId) {
    return `plots_${ownerId}`;
}
/** Stable key for the guarded, per-dungeon progress record. */
export function dungeonProgressKey(reservationId) {
    return `dungeonProgress_v1_${reservationId}`;
}
