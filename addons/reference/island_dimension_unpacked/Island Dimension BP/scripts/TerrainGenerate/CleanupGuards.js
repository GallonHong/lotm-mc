/** Pure identity gate used immediately before every delayed destructive fill. */
export function cleanupTokenMatches(value, token) {
    if (!value || typeof value !== "object")
        return false;
    const candidate = value;
    return (candidate.reservationId === token.reservationId &&
        candidate.revision === token.revision &&
        candidate.ownerId === token.ownerId);
}
/** Tokenized cleanup also requires a live matching reservation; absence is unsafe. */
export function cleanupReservationMatches(value, token) {
    return cleanupTokenMatches(value, token);
}
