// Generate the same health events for the native entities in build_archive.mjs.
const tiers = {
 outpost_defense:[36,750], abandoned_clinic:[58,1250], convoy_escort:[70,3200],
 storm_rescue:[95,2100], fogbound_hospital:[135,3500], redhorn_industrial:[150,4200],
 drowned_pumpstation:[165,4800], siren_blackout:[220,9500], mutation_gauntlet:[320,22000]
};
export function archiveHealth(id,group,size) {
 const [base,boss]=tiers[id];
 const factor=({runner:.75,heavy:2.6,mutant:1.8,imperial_captain:3,charger:1.5,tyrant:4})[group.mobKey]||1;
 const hp=group.hp || (group.bossKey ? boss : base*factor);
 return Math.round(hp*(1+Math.max(0,Math.min(3,size-1))*(group.bossKey?.length ? .20 : .10)));
}
