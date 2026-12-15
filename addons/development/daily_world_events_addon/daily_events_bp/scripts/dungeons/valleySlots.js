// Outside the shared town and PvP arenas. Each loaded square occupies 10 x 10 chunks.
export const VALLEY_SLOTS = Object.freeze([0,1,2,3].map(i=>({
 id:'valley_0'+(i+1), valleyOnly:true, dimension:'minecraft:overworld',
 origin:{x:5920+256*i,y:250,z:2016}
})));
