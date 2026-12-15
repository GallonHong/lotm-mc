// Keep the native spatial queries restricted to combat targets.
export function bossSkillTargets(dimension, location, maxDistance) {
 const players = dimension.getEntities({ location, maxDistance, families: ['player'] });
 const patrol = dimension.getEntities({ location, maxDistance, type: 'apoc:imperial_patrol', excludeTags: ['apoc_convoy'] });
 return players.concat(patrol);
}
