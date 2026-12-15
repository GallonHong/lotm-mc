// Build material data and additive animation layers. Never modify base diffuse maps.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateSync,deflateSync,crc32} from 'node:zlib';
const rp=resolve(dirname(fileURLToPath(import.meta.url)),'../test_guns_rp');
const read=n=>JSON.parse(readFileSync(resolve(rp,n),'utf8'));
const store=(n,d)=>{const path=resolve(rp,n);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,JSON.stringify(d,null,2)+'\n')};
const u32=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x>>>0);return b};
function chunk(name,data){
 const b=Buffer.concat([Buffer.from(name),data]);
 return Buffer.concat([u32(data.length),b,u32(crc32(b))]);
}
function png(name,w,h,fn){
 const buf=Buffer.alloc((w*3+1)*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)
  buf.set(fn(x,y).map(Math.round),y*(w*3+1)+1+3*x);
 const path=resolve(rp,'textures/'+name+'.png');
 mkdirSync(dirname(path),{recursive:true});
 writeFileSync(path,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
 chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,2,0,0,0])])),
 chunk('IDAT',deflateSync(buf)),chunk('IEND',Buffer.alloc(0))]));
}
// Decode only the non-interlaced RGBA source albedo format used by these packs.
function sample(name){
 const b=readFileSync(resolve(rp,'textures/'+name+'.png')),w=b.readUInt32BE(16),h=b.readUInt32BE(20);
 if(!b.subarray(24,29).equals(Buffer.from([8,6,0,0,0])))throw Error(name);
 const blocks=[];
 for(let i=8;i<b.length;){
  const n=b.readUInt32BE(i);
  if(b.toString('ascii',i+4,i+8)==='IDAT')blocks.push(b.subarray(i+8,i+8+n));
  i+=n+12;
 }
 const pixels=inflateSync(Buffer.concat(blocks)),stride=w*4+1;
 for(let y=0;y<h;y++)for(let x=1;x<stride;x++){
  const i=y*stride+x,a=x>4?pixels[i-4]:0,c=y?pixels[i-stride]:0,d=y&&x>4?pixels[i-stride-4]:0;
  const p=a+c-d,pa=Math.abs(p-a),pb=Math.abs(p-c),pc=Math.abs(p-d);
  const predict=pa<=pb&&pa<=pc?a:pb<=pc?c:d;
  pixels[i]+=[0,a,c,(a+c)>>1,predict][pixels[y*stride]];
 }
 return {w,h,get(x,y){const i=y*stride+4*x+1;return pixels.subarray(i,i+4)}};
}
function set(name){
 const id=name.split('/').pop();
 store('textures/'+name+'.texture_set.json',{format_version:'1.16.100','minecraft:texture_set':{
  color:id,metalness_emissive_roughness:id+'_mer'}});
}
for(const name of ['entity/tg3d_cyber/malorian_3516','entity/tg3d_cyber/overwatch','entity/tg3d_cyber/overwatch_scope','octo/arreio']){
 const {w,h,get}=sample(name);
 png(name+'_mer',w,h,(x,y)=>{
  const [r,g,b,a]=get(x,y);
  if(a<128)return [0,0,255];
  const light=(r+g+b)/3;
  if(name==='octo/arreio'){
   if(r>185&&g<85&&b<80&&x>=24)return [24,235,57];
   return [185,0,Math.max(62,172-light*.52)];
  }
  if(name.endsWith('3516')){
   if(r>170&&g>65&&r>b*1.5)return [75,175,65];
   if(r>1.45*g&&r>1.35*b)return [28,0,189];
   return [light>74?218:151,0,Math.max(53,140-light*.38)];
  }
  if(name.endsWith('scope')&&g>175&&g>r*1.4)return [15,230,46];
  if(r>b*1.45&&r>g*1.1)return [70,0,186];
  return [light<33?95:169,0,Math.max(98,193-light*.5)];
 });
 set(name);
}
const fxDir='entity/night/';
const pal={
 ember:(u,n)=>[1,.25+.057*n,.05+.032*n],
 ice:()=>[.28,.8,1],
 ruby:()=>[1,.075,.035]
};
for(const [name,rgb] of Object.entries(pal)){
 const pow=(u,n)=>name==='ice'?(u<n?1:.16):name==='ruby'?.3+.7*n/7:n===0?.28:.68+.32*Math.cos((u-n)*Math.PI/4);
 const value=(x,y)=>pow(Math.floor(x/4),Math.floor(y/4));
 png(fxDir+name,32,32,(x,y)=>rgb(x,y>>2).map(v=>v*255*value(x,y)));
 png(fxDir+name+'_mer',32,32,(x,y)=>[12,255*value(x,y),45]);set(fxDir+name);
}
// Four distinct channels for the fortress. Its warning band stays red.
const flux=[[255,175,43],[255,232,130],[255,48,15],[253,212,78]];
const sweep=(x,y)=>x>=16?1:.67+.33*Math.pow(Math.max(0,Math.cos((x-2*(y>>3))*Math.PI/8)),2);
png(fxDir+'flow',32,64,(x,y)=>flux[x>>3].map(c=>c*sweep(x,y)));
png(fxDir+'flow_mer',32,64,(x,y)=>[10,255*sweep(x,y),54]);
set(fxDir+'flow');
const controllers={};
const model=n=>read('models/entity/'+n+'.geo.json')['minecraft:geometry'];
const cube=(origin,size,col)=>({origin,size,uv:Object.fromEntries(['up','down','east','west','south','north'].map(face=>[face,{uv:[4*col+1,1],uv_size:[2,2]}]))});
function layer(id,source,lights,palette,frame){
 const keep=new Set(),byName=new Map(source.bones.map(b=>[b.name,b]));
 for(const k of Object.keys(lights)){
  if(!byName.has(k))throw Error(k);
  for(let b=byName.get(k);b&&!keep.has(b.name);b=byName.get(b.parent))keep.add(b.name);
 }
 const bones=source.bones.filter(b=>keep.has(b.name)).map(({cubes,locators,...bone})=>({...bone,...(lights[bone.name]?{cubes:lights[bone.name]}:{})}));
 const identifier='geometry.night.'+id;
 store('models/entity/night/'+id+'.geo.json',{format_version:id.startsWith('cyber_') && id.endsWith('_tp')?'1.16.0':'1.12.0','minecraft:geometry':[
  {description:{...source.description,identifier,texture_width:32,texture_height:32},bones}]});
 const alias='night_'+id,rc='controller.render.night.'+id;
 controllers[rc]={geometry:'Geometry.'+alias,materials:[{'*':'Material.night_light'}],textures:['Texture.'+alias],
  ignore_lighting:true,uv_anim:{offset:[0,'('+frame+') / 8'],scale:[1,1]}};
 return {alias,identifier,rc,texture:'textures/'+fxDir+palette};
}
const players=['entity/player.entity.json','../../apocalypse_test_guns_pose_compatibility/entity/player.entity.json'];
function attach(path,base,binding){
 const data=read(path),d=(data['minecraft:client_entity']||data['minecraft:attachable']).description;
 d.geometry[binding.alias]=binding.identifier;
 d.materials.night_light='entity_emissive_alpha';d.textures[binding.alias]=binding.texture;
 const list=d.render_controllers;
 const source=list.find(e=>e===base||Object.hasOwn(e,base));
 if(!source)throw Error(path+' '+base);
 if(!list.some(e=>e===binding.rc||Object.hasOwn(e,binding.rc)))list.push(typeof source==='string'?binding.rc:{[binding.rc]:source[base]});
 store(path,data);
}
for(const item of ['malorian_3516','overwatch'])for(const tp of [false,true]){
 const silver=item==='malorian_3516',suffix=tp?'_tp':'',key='cyber_'+item+suffix;
 const base=model('tg3d_cyber/'+key)[0],light={},prefix=silver?'cy40_':'cy42_';
 const offset=tp?model('tg3d_cyber/cyber_'+item)[0].bones.find(b=>b.name===prefix+'thirdperson_hand').pivot:[0,0,0];
 function mark(bone,point,dims,col){
  const third=silver&&tp, name=(third?'silver_tp_':prefix)+bone;
  const coord=point.map((x,i)=>Number((x-offset[i]).toFixed(5)));
  const pos=third?coord.map((x,i)=>Number((x*.8+[0,1.35,-1.65][i]).toFixed(6))):coord;
  (light[name]??=[]).push(cube(pos,third?dims.map(x=>Number((x*.8).toFixed(6))):dims,col));
 }
 for(const side of [-1,1]){
  if(silver){
   for(let i=0;i<7;i++)mark('upper',[side<0?-.415:.4,6.326,-5.41+i*.81],[.015,.082,.63],i);
   mark('lower',[side<0?-.772:.752,3.91,.25],[.02,.1,.94],7);
  }else{
   for(let i=0;i<5;i++){
    mark('scope_body',[side<0?-1.651:1.626,14.5,5.85+i*.67],[.025,.15,.41],i);
    mark('ocular_ring',[side<0?-.96+i*.195:.84-i*.195,15.15-Math.abs(i-4)*.086,13.012],[.12,.072,.02],i);
   }
  }
 }
 // Single equipped weapon: 0 idle, 1..5 Overwatch, 6 Malorian.
 const prop='test_gun:cyber_light';
 const value="(q.has_property('"+prop+"') ? q.property('"+prop+"') : 0)";
 const state=tp?"((c.owning_entity -> q.has_property('"+prop+"')) ? (c.owning_entity -> q.property('"+prop+"')) : 0)":value;
 const frame=silver?state+' == 6 ? 1 + math.mod(math.floor(q.life_time * 12),7) : 0':'math.mod('+state+',6)';
 const lightLayer=layer(key,base,light,silver?'ember':'ice',frame);
 for(const owner of (tp?['attachables/'+item+'.json']:players))attach(owner,'controller.render.tg3d.'+key,lightLayer);
}
const octo=model('arreio');
for(const [index,alias,owners] of [[0,'arreio',['attachables/arreio.json']],[1,'fp',players],[2,'mundo',['entity/tentaculos_mundo.entity.json']]]){
 const lights={};
 for(let t=0;t<4;t++){
  lights['t'+t+'_eye']=[cube([-.521,-3.04,-.521],[1.042,1.042,1.042],0)];
  for(const i of [2,7,12]){
   lights['t'+t+'_l'+i+'_0']=[cube([-1.022,.32,-1.022],[2.044,.15,2.044],i%8)];
  }
 }
 const overlay=layer('octo_'+alias,octo[index],lights,'ruby','math.clamp(math.floor(3.99 + 3.99 * math.sin(q.life_time * 135)),0,7)');
 for(const owner of owners)attach(owner,'controller.render.octo.'+alias,overlay);
}
store('render_controllers/night.render_controllers.json',{format_version:'1.10.0',render_controllers:controllers});
for(const path of ['attachables/baizhan.json','entity/baizhan_mount.entity.json']){
 const data=read(path);(data['minecraft:client_entity']||data['minecraft:attachable']).description.textures.flux='textures/entity/night/flow';
 store(path,data);
}
const path='render_controllers/baizhan.render_controllers.json',fort=read(path);
for(const [name,c] of Object.entries(fort.render_controllers))if(name.endsWith('_flux')){
 c.ignore_lighting=true;
 c.uv_anim={scale:[1,.125],offset:[0,'math.mod(math.floor(q.life_time * 12),8) / 8']};
}
store(path,fort);
