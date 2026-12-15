import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>readFileSync(new URL('../apocalypse_life_bp/scripts/story/'+f+'.js',import.meta.url),'utf8');
class ItemStack{
 constructor(typeId,amount){Object.assign(this,{typeId,amount,maxAmount:4});}
 clone(){return new ItemStack(this.typeId,this.amount);}
 isStackableWith(s){return s.typeId===this.typeId;}
}
const trade=Function('ItemStack',read('Workshop').replace(/^import .*$/gm,'').replaceAll('export ','')+';return trade;')(ItemStack);
const src=read('ChapterOne');let money=5000,choose;
const board={getScore:()=>money,setScore:(_,n)=>{money=n;}};
const shop=Function('world','trade','panel',src.slice(src.indexOf('const chenGoods='),src.indexOf('function answer('))+';return chenShop;')({scoreboard:{getObjective:()=>board}},trade,(_,at,t,b,buttons,fn)=>{assert.equal(buttons.length,3);choose=fn;});
const bag={size:1,getItem(i){return this[i]?.clone();},setItem(i,it){this[i]=it;}};
const p={getComponent:()=>({container:bag}),sendMessage(){}};
for(let i=0;i<4;i++){shop(p,{});choose(0);}
assert.equal(money,1000);assert.equal(bag[0].amount,4);
shop(p,{});choose(0);assert.equal(money,1000);
bag[0]=undefined;shop(p,{});choose(1);assert.equal(money,0);assert.equal(bag[0].typeId,'sapi:pvp_flash');
bag[0]=undefined;shop(p,{});choose(2);assert(!bag[0]);
money=1000;board.setScore=()=>{throw Error('write failed');};shop(p,{});assert.throws(()=>choose(2));assert(!bag[0]);assert.equal(money,1000);
console.log('Chen: price, stacking, no space, insufficient balance and rollback passed.');
