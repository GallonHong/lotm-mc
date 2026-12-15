import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const source=read('test_guns_bp/scripts/feature/octoTentacles.js');
const digit=Function(source.slice(source.indexOf('function armDigit'),source.indexOf('let propWarned'))+';return armDigit')();
const expected=[];
for(let mode=0;mode<=8;mode++)for(const fixed of [false,true]){
 const t={strikeTimer:mode===8?1:0,grabTimer:mode===7?1:0,anchorFace:mode-1};
 const planted=mode>=1&&mode<=6;
 expected.push({w:mode===8?3:planted?.1+t.anchorFace*.05:mode===7?2:0,r:fixed?0:1,
  bits:[0,1,2,3].map(i=>digit({...t,i},planted,fixed))});
}
for(const [name,count] of [['player',25],['tentaculos_mundo',23]]){
 const p=JSON.parse(read('test_guns_bp/entities/'+name+'.json'))['minecraft:entity'].description.properties;
 assert(Object.keys(p).length<=count);
 assert.deepEqual(p['octo:arm_modes'],{type:'int',range:[0,1048575],default:0,client_sync:true});
 for(const k of ['x','y','z'])for(let i=0;i<4;i++)assert.equal(p['octo:'+k+i].type,'float');
}
const math={floor:Math.floor,mod:(a,b)=>a%b};
for(const file of ['test_guns_rp/entity/player.entity.json','../apocalypse_test_guns_pose_compatibility/entity/player.entity.json',
 'test_guns_rp/attachables/arreio.json','test_guns_rp/entity/tentaculos_mundo.entity.json']){
 const src=read(file);
 assert(!/octo:[wr][0-3]/.test(src));
 const lines=src.split('\n').filter(l=>l.includes('v.octo_digit =')||l.includes('v.rr = (v.octo_digit'));
 assert.equal(lines.length,8);
 const fns=[0,1,2,3].map(i=>{
  const first=lines[i*2].match(/v\.octo_digit = .*?v\.wr\d = [^;]+;/)[0];
  const last=lines[i*2+1].match(/v\.rr = [^;]+;/)[0];
  return Function('v','math',first+last);
 });
 const v={};
 for(let n=0;n<18**4;n++){
  let num=n,packed=0;
  for(let i=0;i<4;i++){packed|=expected[num%18].bits[i];num=Math.floor(num/18);}
  v.octo_modes=Math.fround(packed);
  num=n;
  for(let i=0;i<4;i++){
   const e=expected[num%18];num=Math.floor(num/18);
   fns[i](v,math);
   assert(Math.abs(v['wr'+i]-e.w)<1e-6 && v.rr===e.r,file);
  }
 }
}
console.log('104976 four-arm combinations passed in all four client definitions.');
