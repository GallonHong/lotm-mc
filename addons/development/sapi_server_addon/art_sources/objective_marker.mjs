// Regenerate the two original 256px PvP particle sprites with Node 24.
import { crc32, deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
const folder=new URL('../sapi_server_rp/textures/particle/',import.meta.url);
mkdirSync(folder,{recursive:true});
const uint=n=>{const bytes=Buffer.alloc(4);bytes.writeUInt32BE(n);return bytes;};
function chunk(name,bytes){
 const data=Buffer.concat([Buffer.from(name),bytes]);
 return Buffer.concat([uint(bytes.length),data,uint(crc32(data))]);
}
function sprite(file,pixel){
 const rows=Buffer.alloc(256*1025);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const color=pixel(x,y);
  if(color)rows.set(color,y*1025+1+x*4);
 }
 writeFileSync(new URL(file+'.png',folder),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([uint(256),uint(256),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))
 ]));
}
// Columns A/B/C, rows neutral/red/blue/contested.
const letters=[
 ['01110','11011','10001','10001','11111','10001','10001'],
 ['11110','10001','10001','11110','10001','10001','11110'],
 ['01111','11000','10000','10000','10000','11000','01111']
];
const colors=[[49,244,232],[255,78,70],[81,158,255],[255,196,40]];
sprite('objective_pin',(u,v)=>{
 const letter=letters[u>>6];if(!letter)return;
 const color=colors[v>>6],ink=[4,13,26,238],white=[249,254,255,255];
 const x=(u%64)-32,y=v%64,dx=Math.abs(x+.5),dy=Math.abs(y-24);
 const diamond=Math.max(dx+dy,dx*1.17,dy*1.17);
 if(letter[Math.floor((y-14)/3)]?.[Math.floor((x+7)/3)]==='1')return white;
 if(diamond<20)return [7,21,36,232];
 if(diamond<21)return ink;
 if(diamond<24)return [...color,255];
 if(diamond<25)return white;
 if(diamond<27)return ink;
 if(dx<12&&y>=44){
  const n=y+Math.floor(dx*.6);
  if(n>=50&&n<=61)return n===51?white:n>=52&&n<=56?[...color,255]:ink;
 }
 if(dx>=25&&dx<31&&dy<=2)return dy<=1?[...color,255]:ink;
 if(diamond<32)return [...color,Math.round(68*(32-diamond)/5)];
});
// The main stroke is exactly 120 px from the origin. Keep the interior clear.
sprite('objective_zone',(x,y)=>{
 const a=Math.abs(x-127.5),b=Math.abs(y-127.5),r=Math.hypot(a,b);
 const phase=Math.atan2(b,a)*16/Math.PI;
 const d=Math.abs(phase-Math.round(phase));
 const lum=(alpha,value=255)=>[value,value,value,Math.round(alpha)];
 if(Math.abs(r-120)<=1.6)return lum(240);
 if(Math.abs(r-120)<=2.6)return lum(185,24);
 if(r>113&&r<118&&d<.085)return lum(245);
 if(r>110&&r<111.5&&d<.35)return lum(175);
 if(r>95&&r<110&&Math.min(a,b)<9&&Math.abs(Math.max(a,b)-99-Math.min(a,b))<2)return lum(235);
 if(r>9&&r<12&&Math.min(a,b)>1)return lum(235);
 if(r>14&&r<20&&Math.min(a,b)<1.1)return lum(210);
 if(r<3)return lum(255);
 if(Math.abs(r-120)<8)return lum(80*(1-Math.abs(r-120)/8));
});
