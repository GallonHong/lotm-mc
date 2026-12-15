// Generate a vertical Bedrock flip_book strip. The fixed pointer and the
// decelerating twelve-sector rotor are both rasterized at native UI scale.
import {deflateSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
const size=120, frames=32;
const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
const colors=['f7ba53','31595c','913f33','38626b','b58b46','29414d','6e4758','345760','bb6f3a','334859','446f71','7f4c3d'].map(rgb);
const [ink,brass,light,coal,cyan,orange,face]=['0a1419','a57237','ffe5a0','213138','86d4c8','ff9949','122028'].map(rgb);
const data=Buffer.alloc((4*size+1)*size*frames);
const pi=Math.PI,step=pi/6;
for(let f=0;f<frames;f++){
 const angle=2*pi*2*(1-(1-f/(frames-1))**2.45);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=x-59.5,dy=y-59.5,r=Math.hypot(dx,dy);
  const polar=Math.atan2(dx,-dy);
  const a=(polar-angle+10*pi+step/2)%(2*pi);
  const i=Math.floor(a/step)%12, delta=a%step-step/2;
  let color=null;
  if(r<57)color=ink;
  if(r<55.5)color=brass;
  if(r<54)color=coal;
  if(r<53&&r>49&&Math.abs(Math.sin(polar*24))<.27)color=Math.abs(Math.sin(polar*6))<.2?light:brass;
  if(r<49)color=ink;
  if(r<47.5&&Math.abs(delta)<step/2-.017){
   color=colors[i];
   if(r>46)color=light;
   const u=Math.abs(delta)*r,v=Math.abs(r-37);
   if(u+v<(i===0?6:3))color=i===0?ink:light;
   if(i===0&&u+v<3.6)color=light;
   if(r<30)color=ink;
  }
  if(r<29)color=brass;
  if(r<27)color=face;
  if(r<25.5&&r>25)color=cyan;
  if(y<19&&Math.abs(dx)<(19-y)*.52)color=ink;
  if(y>=2&&y<16&&Math.abs(dx)<(16-y)*.49)color=y<5?light:orange;
  if(color)data.set([...color,255],(f*size+y)*(4*size+1)+1+x*4);
 }
}
function int(n){const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
function chunk(key,buf){
 const block=Buffer.concat([Buffer.from(key),buf]);
 let crc=-1;
 for(const n of block){crc^=n;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return Buffer.concat([int(buf.length),block,int(~crc)]);
}
const base=new URL('../addons/development/apocalypse_ui_addon/apocalypse_ui_rp/textures/ui/apocalypse/',import.meta.url);
function png(name,n){
 const bytes=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
 chunk('IHDR',Buffer.concat([int(size),int(size*n),Buffer.from([8,6,0,0,0])])),
 chunk('IDAT',deflateSync(data.subarray(0,(4*size+1)*size*n),{level:9})),chunk('IEND',Buffer.alloc(0))]);
 writeFileSync(new URL(name+'.png',base),bytes);
}
png('prize_rotor',frames);
png('prize_stop',1);
