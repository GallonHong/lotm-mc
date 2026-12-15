// Source artwork for the wasteland inventory atlas. No input bitmaps.
import {deflateSync,crc32} from 'node:zlib';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../test_guns_rp/textures');
const N=48, blank=(w=N,h=N)=>Array.from({length:h},()=>Array(w).fill(null));
const colors={
 k:'101216',d:'1b1e23',s:'2d333a',m:'49505a',g:'656e75',l:'949da1',i:'c1c9c7',w:'e6e7d9',
 t:'263535',b:'394e50',c:'577477',a:'89a7a3',
 o:'36372c',v:'57593c',p:'85825a',q:'bbb080',
 h:'492c21',j:'75422a',u:'aa7041',y:'dd9f52',f:'fbd18a',
 r:'581920',x:'922731',e:'cb3c35',z:'ff7543',C:'76dcda'
};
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
// The art grid follows the diagonal of the inventory slot. Integer sampling
// keeps the one-pixel edge lighting at the same width on both sides.
let ink;
function box(x,y,w,h,col){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++) ink.set(i+','+j,col)}
function line(x,y,endX,endY,col,width=1){
 const steps=Math.max(1,Math.abs(endY-y),Math.abs(endX-x));
 for(let i=0;i<=steps;i++)box(Math.round(x+(endX-x)*i/steps),Math.round(y+(endY-y)*i/steps),width,width,col);
}
function stamp(x,y,rows){rows.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.'&&c!==' ')box(x+i,y+j,1,1,c)}))}
function malorian(){
 stamp(0,0,[
 '...ggg....................giig..',
 '.dglilgggggggggggggggggggglmmmg.',
 'glwwwwwwwwwwwwwwwwwwwwwwwwwwwil.',
 'mliliiiiillliiiiiillllllililllgm',
 'slgllggggggggggggggggmmgmggmggsm',
 'dsmlmmmddmmmmmmddmmmmdmmmmmmmmdd',
 'kdmggggggggggggggggggggmmssssd..',
 '.dsddsssssssssssssssddssdddmms..',
 '..kdddddmmmgmgmgdddsmgmmmmdkmgg.',
 '....ssddddddddddd...ddsssssddm..',
 '..............mm...ds.drrrrrdd..',
 '..............m....d..drxxxrdd..',
 '...............m...dd.drxxexrds.',
 '...............dmmmmmdkrxeexrrm.',
 '......................drxxxexrd.',
 '......................drxxeexrd.',
 '.......................rxexxxrd.',
 '.......................dxxxxexr.',
 '.......................drxxexxr.',
 '........................rrxxxxr.',
 '........................drxrrrd.',
 '........................dsssssdd',
 '.........................dmmmmmd'
 ]);
 for(const x of [3,6,9,12,15])line(x,4,x+1,5,'s');
 line(2,2,9,2,'w');box(19,3,5,1,'w');box(24,4,2,1,'u');
 line(23,12,25,19,'e');line(26,12,28,19,'r');
 box(26,14,1,1,'y');box(28,19,1,1,'m');box(1,3,1,4,'d');
}
function yinglong(){
 box(1,1,7,4,'d');box(1,1,6,1,'g');box(0,2,2,3,'s');box(4,0,2,6,'m');
 box(7,0,24,8,'d');box(8,-2,22,3,'g');box(9,-2,20,1,'i');
 box(8,1,21,4,'m');box(10,1,18,1,'g');box(8,5,15,1,'s');
 box(9,-1,9,2,'e');box(10,-1,6,1,'z');box(16,0,6,1,'x');
 for(let x=10;x<20;x+=3)box(x,2,2,1,'d');
 box(20,2,5,2,'d');box(21,2,3,1,'l');box(26,1,2,2,'s');box(28,3,2,1,'C');box(6,0,2,1,'l');
 box(7,6,5,2,'m');box(10,8,6,9,'s');box(10,8,1,8,'g');box(13,8,1,8,'d');
 box(9,16,8,2,'d');box(10,16,6,1,'m');box(16,7,8,1,'m');
 line(21,8,25,16,'d',4);line(22,9,25,16,'m');line(23,10,26,16,'s');
 line(16,10,23,10,'s');box(19,8,1,2,'m');
 box(29,0,4,7,'s');box(30,0,2,2,'l');
 line(32,0,46,0,'g');line(32,1,46,1,'s');line(32,6,45,3,'m');
 box(45,0,3,10,'s');box(45,1,1,8,'g');box(46,6,1,2,'x');
 box(29,-3,2,2,'s');box(7,-3,2,2,'s');
}
function overwatch(){
 box(0,0,13,3,'s');box(1,0,11,1,'g');box(0,1,2,2,'d');box(4,0,3,1,'l');box(11,0,1,3,'m');
 box(13,1,10,2,'m');box(21,0,2,3,'v');box(22,1,12,1,'s');
 box(25,0,19,4,'o');box(26,0,17,1,'q');box(26,1,12,1,'p');
 for(const x of [27,30,33])box(x,1,2,1,'o');
 box(30,4,2,2,'s');line(31,5,26,7,'m');line(31,5,36,7,'s');
 box(37,0,13,4,'s');box(37,0,13,1,'g');box(39,1,6,1,'k');box(40,2,3,1,'u');
 box(37,4,5,4,'d');box(37,4,1,3,'m');box(37,7,5,1,'s');
 box(44,4,5,1,'m');line(48,4,50,9,'h',2);line(48,4,50,8,'u');
 line(50,1,61,2,'v',2);box(51,0,7,1,'p');line(52,7,61,5,'p');
 box(60,1,3,7,'s');box(60,2,1,5,'v');
 box(35,-3,2,3,'s');box(44,-3,2,3,'s');box(33,-5,15,2,'s');
 box(33,-5,15,1,'g');box(29,-6,5,4,'d');box(30,-6,4,1,'l');box(30,-5,1,2,'z');box(40,-5,2,1,'q');
 box(32,-5,1,2,'v');box(39,-7,3,4,'m');box(39,-7,3,1,'l');
 box(46,-6,4,4,'s');box(46,-6,3,1,'g');box(48,-5,1,3,'v');
}
function baizhan(){
 box(0,0,5,3,'t');box(0,0,3,1,'c');box(4,-2,2,5,'b');
 box(5,1,15,2,'c');box(14,0,2,3,'m');box(17,0,2,3,'b');
 box(19,0,16,4,'t');box(19,0,15,1,'a');box(20,1,13,1,'c');
 for(let i=21;i<33;i+=3)box(i,1,2,1,'t');
 box(20,4,12,1,'b');box(32,-1,16,7,'t');box(33,-1,14,1,'a');
 box(33,0,11,2,'c');box(34,0,7,1,'b');box(34,2,6,2,'p');
 box(35,2,2,1,'f');box(40,2,6,2,'b');box(42,2,3,1,'a');box(33,0,1,2,'w');box(41,3,1,2,'q');
 box(32,-3,3,2,'s');box(44,-3,2,2,'b');box(45,0,2,2,'g');
 line(45,5,47,10,'h',2);line(45,5,47,9,'y');
 box(48,1,4,4,'j');line(49,1,59,3,'u',2);line(49,1,59,3,'f');
 line(49,8,59,7,'u');box(58,3,3,6,'j');box(58,3,1,5,'y');
 stamp(31,4,['..vvvvvv..','.vppppppv.','vpqqqpppvo','vpqvovvpvo','vpvpoovpvo','vpvvoovpvo','ovpvvvpovo','.ovpppvvo.','..oooooo..']);
 box(39,4,4,2,'g');box(34,7,2,1,'q');box(40,5,2,1,'y');
}
function sprite(draw,extent){
 ink=new Map();draw();
 const pixels=blank(),pts=[];
 const sample=(u,v)=>ink.get(Math.round(u)+','+Math.round(v));
 const scale=extent*Math.SQRT2;
 for(let y=-32;y<76;y++)for(let x=-32;x<76;x++){
  const col=sample((x+y)/scale,(y-x)/scale);
  if(col)pts.push([x,y,col]);
 }
 const center=a=>Math.floor((N-1-Math.max(...a)-Math.min(...a))/2);
 const dx=center(pts.map(p=>p[0])),dy=center(pts.map(p=>p[1]));
 for(const [x,y] of pts)for(const [i,j] of [[0,1],[1,0],[0,-1],[-1,0]])pixels[y+dy+j][x+dx+i]=colors.k;
 for(const [x,y,col] of pts)pixels[y+dy][x+dx]=colors[col];
 return pixels;
}
function printCard(icon,rank){
 const panel=blank(),palette=[
  ['261733','412754','553565','996dbc','ce99ed','f4dfff'],
  ['301e13','513014','623c16','ad7133','e9ac59','ffe2a3'],
  ['35131e','531629','722339','b44661','f48294','ffdbcf']
 ][rank];
 for(let y=2;y<46;y++)for(let x=2;x<46;x++){
  if(x-y>34)continue;
  const edge=x===2||x===45||y===2||y===45;
  let c=edge?3:x%6===0||y%6===0?2:1;
  if(y>2&&x<45&&x>=36&&y<=11)c=x-y>=25?4:c;
  if(y===3&&x<36||x===3&&y<44)c=4;
  if(y===44||x===44&&y>11)c=0;
  if(y===11&&x>=36||x===36&&y<=11)c=3;
  if(y===40&&x>=6&&x<16||y===42&&x>=6&&x<11)c=3;
  panel[y][x]=palette[c];
 }
 for(let y=0;y<36;y++)for(let x=0;x<36;x++){
  const sx=Math.floor(x*4/3),sy=Math.floor(y*4/3);
  const color=icon[sy][sx] || icon[sy+1][sx] || icon[sy][sx+1];if(!color)continue;
  const luminosity=parseInt(color.slice(0,2),16)*.3+parseInt(color.slice(2,4),16)*.6+parseInt(color.slice(4),16)*.1;
  panel[y+6][x+6]=palette[luminosity<32?3:luminosity<88?4:5];
 }
 return panel;
}
const preview=blank(4*56,2*56).map(row=>row.fill('686966'));
for(const [i,[name,art,size,rank]] of [
 ['malorian_3516',malorian,1.09,1],['yinglong',yinglong,1.01,0],
 ['overwatch',overwatch,.84,1],['baizhan',baizhan,.86,2]
].entries()){
 const icon=sprite(art,size),card=printCard(icon,rank);
 for(const [j,grid] of [icon,card].entries()){
  save(resolve(root,j?'blueprints/wasteland':'items/wasteland',name+'.png'),grid);
  grid.forEach((row,y)=>row.forEach((color,x)=>{if(color)preview[j*56+y+4][i*56+x+4]=color}));
 }
}
if(process.argv[2])save(resolve(process.argv[2]),preview.flatMap(row=>Array(5).fill(row.flatMap(c=>Array(5).fill(c)))));

// Open centers keep the target visible. Sprite scale and tint are client-side.
for (const type of ['lock','nova','pulse']){
 const tile=blank(64,64);
 for(let i=0;i<64;i++)for(let j=0;j<64;j++){
  const x=Math.abs(i-31.5),y=Math.abs(j-31.5),r=Math.hypot(x,y);
  const edge=Math.max(x,y),inner=Math.min(x,y);
  const deg=Math.atan2(y,x)*180/Math.PI;
  const col=type==='lock'?
    (edge>=23&&edge<=26&&inner>14?'ffffff':edge>17&&edge<24&&inner<1?'bccfff':
     Math.abs(r-20)<.8&&deg%30<13?'74aeff':null):
   type==='nova'?
    (Math.abs(r-27)<1.5?'fffefa':Math.abs(r-23)<1&&deg%30<18?'f7ddba':
     Math.abs(r-15)<2&&deg%45<25?'ffa468':edge>19&&edge<32&&inner<1?'fffefa':null):
    (Math.abs(r-25)<1&&deg%45<36?'ffffff':Math.abs(r-21)<.8&&deg%15<6?'bfeaff':
     edge>14&&edge<31&&inner<1.3?'ffffff':null);
  tile[j][i]=col;
 }
 save(resolve(root,'particle/cyber_'+type+'.png'),tile);
}

// White-hot horizontal flash, with a narrow core and soft falloff.
function glow(path,fn){
 const pixels=blank(64,64);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const v=fn(x-31.5,y-31.5);
  if(v>.015)pixels[y][x]=[1,.5+v*.5,.2+.8*v].map(t=>
   Math.min(255,Math.round(v*t*255)).toString(16).padStart(2,'0')).join('');
 }
 save(resolve(root,'particle/cyber_'+path+'.png'),pixels);
}
glow('flare',(x,y)=>1.55*Math.exp(-(x*x+0.32*y*y)/43)+
 1.4*Math.exp(-y*y/2)*Math.exp(-Math.abs(x)/11)+.36*Math.exp(-Math.hypot(x,y)/12));
// Uneven radial sprays. Each streak tapers inward, widest at the leading tip.
for (let layer=0;layer<2;layer++){
 const rays=Array.from({length:layer?9:14},(_,i)=>({
  theta:(i+.36*Math.sin(i*7.7)+.24*layer)*2*Math.PI/(layer?9:14),
  stop:19+11*Math.abs(Math.sin((i+layer)*13.87)),
  length:(layer?3:8)+7*Math.abs(Math.cos(i*4.73)),
  width:(layer?.66:.9)+.45*Math.sin(i*3.8)
 }));
 glow(layer?'chips':'splinters',(x,y)=>Math.max(0,...rays.map(({theta,stop,length,width})=>{
  const u=x*Math.cos(theta)+y*Math.sin(theta),v=y*Math.cos(theta)-x*Math.sin(theta);
  const k=1-(stop-u)/length;
  if(k<0||k>1)return 0;
  return (.22+1.1*k)*Math.max(0,1.24-Math.abs(v)/(width*(.25+.8*k)+.34));
 })));
}
