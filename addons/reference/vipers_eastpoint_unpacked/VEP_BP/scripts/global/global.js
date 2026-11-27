// This Code Is By @dvixoofficial You Shameless Stealer
const _x6f70t=[[]],_x6f70c={};function _x6f70(i){if(_x6f70c[i]!==undefined)return _x6f70c[i];const a=_x6f70t[i];let r='';for(let j=0;j<a.length;j++){const v=a[j];r+=String.fromCharCode(v>=70000?v-70000:v^((112+j*7)&255));}return _x6f70c[i]=r;}
const _xcf4t=[[6,18,14,191,238,230,246,205,205,219,233],[]],_xcf4c={};function _xcf4(i){if(_xcf4c[i]!==undefined)return _xcf4c[i];const a=_xcf4t[i];let r=_x6f70(0);for(let j=0;j<a.length;j++){const v=a[j];r+=String.fromCharCode(v>=70000?v-70000:v^((112+j*7)&255));}return _xcf4c[i]=r;}
import { damage_list } from "./damage.js";
globalThis.tacg = Object.freeze({ bullets: Object.freeze(Object.fromEntries(Object.entries(damage_list).map(([id, damage]) => [id.replace(_xcf4(0), _xcf4(1)), { damage }]))) });
