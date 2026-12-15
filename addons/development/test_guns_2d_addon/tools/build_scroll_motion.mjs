// Type 19: lightweight ornament layer, animated locally by the client.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const rp=resolve(dirname(fileURLToPath(import.meta.url)),'../test_guns_rp');
const read=k=>JSON.parse(readFileSync(resolve(rp,k),'utf8'));
function save(k,data){
 const f=resolve(rp,k);mkdirSync(dirname(f),{recursive:true});
 writeFileSync(f,JSON.stringify(data,null,2)+'\n');
}
const palette=[[19,28,36],[47,68,78],[75,116,126],[130,176,177],[193,219,209],[250,239,208],
 [157,45,46],[222,66,56],[255,142,83],[255,218,127],[229,195,132],[239,157,148]];
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b};
function chunk(key,data){
 const bytes=Buffer.concat([Buffer.from(key),data]);
 return Buffer.concat([u32(data.length),bytes,u32(crc32(bytes))]);
}
const texture='textures/entity/tg3d_trio/ink_drift';
for(const mer of [false,true]){
 const bytes=Buffer.alloc(8*193);
 for(let y=0;y<8;y++)for(let x=0;x<64;x++){
  const i=Math.min(11,x>>2);
  bytes.set(mer?[16,[0,0,6,20,50,82,14,56,212,255,90,39][i],153]:palette[i],y*193+1+x*3);
 }
 writeFileSync(resolve(rp,texture+(mer?'_mer':'')+'.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([u32(64),u32(8),Buffer.from([8,2,0,0,0])])),
  chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))]));
}
save(texture+'.texture_set.json',{format_version:'1.16.100','minecraft:texture_set':{color:'ink_drift',metalness_emissive_roughness:'ink_drift_mer'}});
const round=n=>Math.round(n*10000)/10000;
const point=(x,y,z)=>[x,y,z].map(round);
function cube(origin,size,color,rotation,pivot){
 const uv=Object.fromEntries(['up','down','east','west','north','south'].map(face=>[face,{uv:[color*4+1,2],uv_size:[2,2]}]));
 return {origin:origin.map(round),size:size.map(round),uv,...(rotation?{rotation,pivot:pivot.map(round)}:{})};
}
const decor=[],tracks={};
function bone(name,parent,pivot,cubes,track){
 decor.push({name,parent,pivot:pivot.map(round),...(cubes.length?{cubes}:{})});
 if(track)tracks[name]=track;
}
const sin=(rate,phase=0)=>'math.sin(q.life_time * '+rate+' + '+phase+')';
const wave=(power,rate,phase=0)=>power+' * '+sin(rate,phase);
const breath=sin(90);
tracks.pa_bone14={rotation:[wave(2.5,90),wave(2.2,45),wave(.9,90,90)],position:[0,'.16 * '+breath,0]};
for(const [j,s] of [[19,1],[20,-1],[15,1],[16,-1]]){
 tracks['pa_bone'+j]={rotation:[wave(j<18?6:3,135,j*30),wave(s*3,90,j*12),wave(3,180,j*9)]};
}
for(const [j,s] of [[6,-1],[21,1]])tracks['pa_bone'+j]={rotation:[wave(1.7,90,30),wave(2*s,90,90),wave(s*2.6,90)]};
// A tapering articulated ink stroke with forked, broken highlights.
function stroke(id,parent,start,n,length,width,angle,rate,phase,side){
 const [x,y,z]=start;
 for(let i=0;i<n;i++){
  const name='ink_'+id+i, pivot=point(x,y,z+length*i);
  const w=width*(1-i/(n+.45));
  const cs=[cube([x-w*.31,y-w*.42,pivot[2]-.045],[w*.62,w*.84,length+.09],i<n*.6?1:0),
   cube([x-w*.34,y+w*.17,pivot[2]],[w*.68,w*.24,length*.93],i%3===1?4:3)];
  if(i===0)cs.push(cube([x-w*.22,y+w*.47,pivot[2]],[w*.5,w*.12,length*.68],5));
  bone(name,parent,pivot,cs,{rotation:[angle[i]+' + '+wave(5+i*.6,rate,phase+360-i*54),
    wave(2.7*side,rate,phase+400-i*36),wave(4.5,90,phase+i*20)]});
  parent=name;
 }
}
stroke('tail','pa_stock',[0,10.86,19.32],7,1.34,.69,[-20,-9,1,11,15,10,6],90,0,1);
for(const side of [-1,1]){
 const id=side<0?'near':'far';
 stroke(id+'mane','pa_bone14',[side*.53,13.37,-5.42],5,1.22,.34,[-15,4,8,-6,12],135,side*32,side);
 stroke(id+'mist','pa_body',[side*1.26,9.92,.94],5,1.06,.41,[-29,4,8,9,-9],90,70+side*33,side);
 // Seat the light on the matching side plate. Its local X face lies at
 // +/-1.28533; rotation about X leaves that contact plane unchanged.
 const x=side*1.28533,y=8.32,z=3.65;
 const cs=[cube([x-.045,y-.14,z-.25],[.09,.28,.5],6,[-19,0,0],[x,y,z]),
  cube([x-.064,y-.087,z-.17],[.128,.174,.34],8,[-19,0,0],[x,y,z]),
  cube([x-.071,y-.051,z-.053],[.142,.102,.106],9)];
 bone('ink_heart_'+id,side<0?'pa_bone6':'pa_bone21',[x,y,z],cs,{scale:'1 + .075 * '+sin(180)+' + .025 * '+sin(360)});
}
// Keep airborne ornaments on a separate scale gate from the attached strokes.
bone('ink_air','pa_default_gun',[0,10,0],[],{scale:'v.trio_action == 5 ? 1 : 0'});
for(let i=0;i<3;i++){
 const side=i===1?1:-1,x=side*1.48,y=10.58,z=-4.7+i*2.8;
 const t='math.mod(q.life_time / 4 + '+round(i/3)+',1)';
 const arc='math.sin(180 * '+t+')';
 const center=[x,y,z];
 const cs=[
  cube([x-.07,y-.021,z-.12],[.14,.042,.20],7,[-10,0,0],center),
  cube([x-.093,y-.016,z-.139],[.092,.034,.145],11,[-12,18,-22],center),
  cube([x+.002,y-.013,z-.136],[.088,.032,.139],7,[-14,-18,24],center),
  cube([x-.034,y-.017,z+.065],[.068,.032,.076],6,[16,0,0],center)];
 bone('ink_petal'+i,'ink_air',center,cs,{
  position:[side+' * .56 * '+arc,'1.45 * '+arc+' - .85 * '+t,'2.4 * '+t],
  rotation:['260 * '+t,'200 * '+t,side+' * 340 * '+t],
  scale:'math.max(0,math.min(1,2.8 * '+arc+'))'});
}
// Swept, tapering wings with a light leading edge and a forked tail.
for(let i=0;i<2;i++){
 const x=-.34-i*.43,y=12.25+i*.58,z=-4.5+i*1.25;
 const t='math.mod(q.life_time / 5 + '+(i*.095)+',1)';
 const name='ink_bird'+i;
 bone(name,'ink_air',[x,y,z],[
  cube([x-.058,y-.058,z-.19],[.116,.116,.38],0),
  cube([x-.053,y+.028,z-.212],[.106,.085,.14],1),
  ...[-1,1].map(s=>cube([x-.028,y-.046,z+.14],[.056,.048,.21],1,[0,s*22,0],[x,y,z+.14]))
 ],{position:['-.46 * '+t,'.92 * '+t,'3.5 * '+t],scale:'math.max(0,math.sin(360 * '+t+'))'});
 for(const s of [-1,1]){
  const pivot=[x,y,z],tip=[x+s*.3,y+.08,z-.04];
  bone(name+(s>0?'a':'b'),name,pivot,[
   cube([x+(s>0?0:-.33),y-.02,z-.12],[.33,.056,.18],0,[0,s*10,s*16],pivot),
   cube([x+(s>0?.28:-.6),y+.062,z-.09],[.32,.045,.095],1,[0,-s*30,-s*9],tip),
   cube([x+(s>0?.1:-.32),y+.012,z-.137],[.22,.03,.045],4,[0,s*10,s*16],pivot)
  ],{rotation:[0,0,s+' * (6 + '+wave(24,600,i*100)+')']});
 }
}
const controllers={};
for(const tp of [false,true]){
 const suffix=tp?'_tp':'',key='scroll_drift'+suffix;
 const base=read('models/entity/tg3d_trio/scroll'+suffix+'.geo.json')['minecraft:geometry'][0];
 const orig=new Map(base.bones.map(b=>[b.name,b])), keep=new Set();
 for(const part of decor)for(let b=orig.get(part.parent);b&&!keep.has(b.name);b=orig.get(b.parent))keep.add(b.name);
 const parents=base.bones.filter(b=>keep.has(b.name)).map(({cubes,locators,...b})=>b);
 const bones=[...parents,...decor];
 for(const b of bones)if(b.parent&&!bones.some(o=>o.name===b.parent))throw Error(b.name);
 const identifier='geometry.tg3d.'+key;
 save('models/entity/tg3d_trio/'+key+'.geo.json',{'format_version':'1.12.0','minecraft:geometry':[
  {description:{...base.description,identifier,texture_width:64,texture_height:8},bones}]});
 const rc='controller.render.tg3d.'+key;
 controllers[rc]={geometry:'Geometry.scroll_drift',textures:['Texture.scroll_drift'],
  materials:[{'*':'Material.default'},{'ink_heart_*':'Material.scroll_ember'}]};
 const paths=tp?['attachables/type19_scroll.json']:['entity/player.entity.json','../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json'];
 for(const file of paths){
  const data=read(file),d=(data['minecraft:attachable']||data['minecraft:client_entity']).description;
  d.geometry.scroll_drift=identifier;
  d.textures.scroll_drift=texture;
  d.materials.scroll_ember='entity_emissive_alpha';
  d.animations.tg_ink_motion='animation.tg3d.scroll.ink_motion'+suffix;
  for(const [list,key,gate] of [
   [d.render_controllers,rc,tp?'!c.is_first_person && q.distance_from_camera < 36':'v.scroll_fp && v.trio_ads < 0.93'],
   [d.scripts.animate,'tg_ink_motion',tp?'!c.is_first_person && q.distance_from_camera < 36':'v.scroll_fp ? (1 - v.trio_ads) : 0']]){
    const old=list.findIndex(x=>typeof x==='object'&&key in x);
    if(old>=0)list.splice(old,1);
    list.push({[key]:gate});
   }
  save(file,data);
 }
}
const tpTracks={...tracks,ink_air:{scale:1}};
save('animations/tg3d_ink_motion.animation.json',{format_version:'1.8.0',animations:{
 'animation.tg3d.scroll.ink_motion':{loop:true,bones:tracks},
 'animation.tg3d.scroll.ink_motion_tp':{loop:true,bones:tpTracks}
}});
save('render_controllers/tg3d_ink_motion.render_controllers.json',{format_version:'1.10.0',render_controllers:controllers});
console.log(decor.length,'ornament bones',decor.reduce((n,b)=>n+(b.cubes?.length||0),0),'cubes');
