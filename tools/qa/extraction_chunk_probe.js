// For a disposable offline world only. Append temporarily to the extraction
// pack's main.js after an interrupted rebuild. Never include in a release.
// No actor, block or world property mutations. All temporary chunk tickets
// belong to this run and are released before advancing to the next region.
{
 const qaEnabled = false;
 let qaStarted = false;
 async function qaReadChunks() {
  const d = extractionDimension();
  if (!d || d.getPlayers().length || world.getDynamicProperty(CONFIG.cityReadyKey) !== false) return;
  const say = s=>console.warn("[QA columns] " + s);
  const read = p=>{try{return d.getBlock(p)?.typeId || "?";}catch(e){return "!"+e.name;}};
  const checks=[0,1,2,4,8,12];
  async function audit(label, bounds, index, target) {
   const name="qa_column_"+label;
   const [x,z,x1,z1]=bounds;
   const all=[];
   for(let a=Math.floor(x/16);a<=Math.floor(x1/16);a++)for(let b=Math.floor(z/16);b<=Math.floor(z1/16);b++)
    all.push({x:a*16+8,y:63,z:b*16+8});
   let created=false;
   try {
    const result=d.runCommand("tickingarea add "+x+" 56 "+z+" "+x1+" 192 "+z1+" "+name+" true");
    created = result?.successCount>0;
    const samples=[],start=system.currentTick;
    for(const delay of checks){
     const wait=delay-(system.currentTick-start);
     if(wait>0)await waitTicks(wait);
     const good=all.filter(loc=>read(loc).startsWith("minecraft:")).length;
     samples.push([system.currentTick-start,good,read(target).slice(10)||"?"]);
     if (good===all.length && delay>=4) break;
    }
    const missing=all.filter(p=>read(p)==="?");
    let accepts=0,example="";
    for(const p of missing.slice(0,3)){
     try{if(d.runCommand("testforblock "+p.x+" "+p.y+" "+p.z+" minecraft:deepslate_tiles").successCount)accepts++;}
     catch(err){example=String(err).slice(0,100);}
    }
    const xs=missing.map(p=>p.x-x),zs=missing.map(p=>p.z-z);
    const bbox=missing.length?[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]:[];
    const types={},rotations={},unread=[];
    if(index!==null) for(const point of districtStructureCrateMarkers(index)){
     const type=read(point.location);
     const kind=type===CRATE_BLOCK_BY_TIER[point.tier]?"ok":type;
     types[kind]=(types[kind]||0)+1;
     if(kind!=="ok") {
      const [,i,r,c]=point.id.split("_").map(Number);
      const rot=houseAt(i,r,c).rot;
      rotations[rot]=(rotations[rot]||0)+1;
      if(unread.length<3)unread.push([point.location,point.tier,kind]);
     }
    }
    say(JSON.stringify({label,success:result?.successCount,n:all.length,samples,types,bbox,accepts,example}));
    return missing;
   }finally{if(created)d.runCommand("tickingarea remove "+name);}
  }
  say("begin "+CONFIG.version+" "+d.id+" native "+(typeof d.isChunkLoaded)+" "+(typeof system.waitTicks));
  for(const gap of [0,1,2,4,8]){
   for(const i of [0,1,2,3,4]){
    if(d.getPlayers().length || cityBuildPromise)return;
    const {x,z}=CONFIG.districtCenters[i+5*(gap%5)];
    if(gap)await waitTicks(gap);
    await audit("g"+gap+"d"+i,[x-64,z-64,x+79,z+79],null,{x:x-4,y:65,z:z-20});
   }
  }
  for(const size of [16,48,64,96,128])for(const i of [0,1,2,3,4]){
   if(d.getPlayers().length || cityBuildPromise) return;
   const {x,z}=CONFIG.districtCenters[(i*7)%25];
   const dx=x-32,dz=z-32;
   await audit("s"+size+"i"+i,[dx,dz,dx+size-1,dz+size-1],null,{x:dx+8,y:63,z:dz+8});
  }
  await audit("again",[0,0,15,15],null,{x:1,y:62,z:0});
  say("end");
 }
 if (qaEnabled) world.afterEvents.playerSpawn.subscribe(() => {
  if(qaStarted)return;
  qaStarted=true;
  system.runTimeout(()=>qaReadChunks().catch(e=>console.warn("[QA columns] failed "+e)),80);
 });
}
