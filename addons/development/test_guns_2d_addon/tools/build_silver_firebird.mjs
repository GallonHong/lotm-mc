import {deflateSync,crc32} from 'node:zlib';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../test_guns_rp/textures');
const N=48, blank=(w=N,h=N)=>Array.from({length:h},()=>Array(w).fill(null));
const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b};
function chunk(key,data){
 const buf=Buffer.concat([Buffer.from(key),data]);
 return Buffer.concat([word(data.length),buf,word(crc32(buf))]);
}
function save(path,pix){
 const h=pix.length,w=pix[0].length,bytes=Buffer.alloc((w*4+1)*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const col=pix[y][x];if(!col)continue;
  const off=y*(w*4+1)+1+x*4;
  bytes.writeUInt32BE(parseInt(col+'ff',16),off);
 }
 mkdirSync(dirname(path),{recursive:true});
 writeFileSync(path,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([word(w),word(h),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))]));
}
// Original 12-frame pixel-art firebird. Only one billboard per burst.
const W=128,H=80,count=12,atlas=blank(W*count,H);
const flame=['9b1926','eb3919','ff741d','ffc455','fff3ba'];
function drawWing(frame){
 const t=frame/(count-1),open=Math.min(1,.18+2.35*t),rise=Math.max(0,t-.62);
 function stroke(ax,ay,bx,by,r,color){
  const steps=Math.ceil(Math.hypot(bx-ax,by-ay))+1;
  for(let k=0;k<=steps;k++){
   const u=k/steps,x=Math.round(ax+(bx-ax)*u),y=Math.round(ay+(by-ay)*u);
   const width=Math.max(0,Math.round(r*(1-u)));
   for(let dy=-width;dy<=width;dy++)for(let dx=-width;dx<=width;dx++){
    if(Math.abs(dx)+Math.abs(dy)>width)continue;
    const X=x+dx+64,Y=y+dy;
    if(X<0||X>=W||Y<0||Y>=H)continue;
    const noise=Math.abs(Math.sin(X*14.32+Y*13.7+frame*1.71));
    if(rise>0 && noise<rise*2.4)continue;
    atlas[Y][frame*W+X]=flame[color];
   }
  }
 }
 for(const sign of [-1,1]){
  const x=n=>sign*open*n;
  for(let k=5;k>=0;k--){
   const flutter=Math.sin(t*7+k*.55);
   const a=x(5+k*1.3),b=46+k*1.6-10*t;
   const m=x(32-k*2.5),n=23+k*6+flutter*3+12*(1-open)-12*rise;
   const e=x(60-k*6+flutter*3),f=6+k*8+flutter*4+21*(1-open)-18*rise;
   stroke(a,b,m,n,5,0);stroke(m,n,e,f,4,1);
   stroke(a,b,m,n-1,3,2);stroke(m,n-1,e,f,2,3);
   stroke(a,b,m,n-1,1,4);
   const tip=x(44-k*3+frame*.95);
   stroke(tip,f-1,tip+sign*2,f-4,0,k%2?1:3);
  }
  for(let k=0;k<3;k++)stroke(0,46,x(5+k*6),74-k*4-t*19,4-k,k+1);
 }
 stroke(-1,50,1,29-t*4,6,3);stroke(0,43,0,28-t*4,3,4);
 stroke(0,32-t*4,8,33-t*4,2,3);stroke(-1,30-t*4,-7,20-t*6,2,2);
 stroke(0,44,1,61-7*t,2,4);
}
for(let i=0;i<count;i++)drawWing(i);
save(resolve(root,'particle/silver_firebird.png'),atlas);
const dir=resolve(root,'../particles');
for(const [name,radius,life] of [['kindle',.8,.27],['blaze',1.42,.43],['encore',3.25,.84]]){
 const id='silver_'+name;
 const components={
  'minecraft:emitter_rate_instant':{num_particles:1},
  'minecraft:emitter_lifetime_once':{active_time:.01},
  'minecraft:emitter_shape_point':{},
  'minecraft:particle_initial_speed':0,
  'minecraft:particle_lifetime_expression':{max_lifetime:life},
  'minecraft:particle_motion_dynamic':{linear_acceleration:[0,2,0]},
  'minecraft:particle_appearance_billboard':{size:[radius,radius*H/W],facing_camera_mode:'rotate_xyz',
   uv:{texture_width:W*count,texture_height:H,flipbook:{base_UV:[0,0],size_UV:[W,H],step_UV:[W,0],frames_per_second:16,max_frame:count,stretch_to_lifetime:true}}},
  'minecraft:particle_appearance_tinting':{color:[1,1,1,'math.clamp(3 - 3 * v.particle_age / v.particle_lifetime,0,1)']}
 };
 const data={format_version:'1.10.0',particle_effect:{description:{identifier:'test_gun:'+id,basic_render_parameters:{material:'particles_add',texture:'textures/particle/silver_firebird'}},components}};
 writeFileSync(resolve(dir,'test_gun_'+id+'.particle.json'),JSON.stringify(data,null,2)+'\n');
}
if(process.argv[2])save(resolve(process.argv[2]),atlas.flatMap(row=>Array(3).fill([1,5,9].flatMap(i=>row.slice(i*W,i*W+W).flatMap(c=>Array(3).fill(c||'1e191e'))))));
