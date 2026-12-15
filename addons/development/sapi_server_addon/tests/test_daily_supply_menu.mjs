
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../sapi_server_bp/scripts/modules/operations.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export class','class');
class Form{
 buttons=[];
 title(t){this.heading=t;return this}
 body(t){this.text=t;return this}
 button(t){this.buttons.push(t);return this}
}
let page,click,claims=0,target;
const manager=Function('ActionFormData','Utils','allowOrdinaryAction',code+';return OperationsManager')(Form,{showForm:(_,form,cb)=>{page=form;click=cb}},()=>true);
const s={day:10,date:'2026-12-14',settings:{dailyMoney:[100,200,300,400,500,600,700],dailyEnabled:true,redeemEnabled:true}};
const record={lastDay:9,streak:6,total:11};
manager.getDayInfo=()=>s;
manager.getDailyState=()=>record;
manager.getPending=()=>[{}];
manager.claimDaily=()=>{record.lastDay=s.day;record.streak++;claims++};
manager.openRedeemModal=()=>target='redeem';
manager.openPendingMenu=()=>target='pending';
manager.openPlayerMenu({},()=>target='home');
assert.equal(page.heading,'§l§e每日福利');
assert.equal(page.buttons.length,4);
assert.match(page.buttons[0],/700 金币/);
assert.match(page.buttons[2],/1 项/);
click({selection:0});assert.match(page.buttons[0],/已签到/);
click({selection:0});assert.equal(claims,1);
click({selection:1});assert.equal(target,'redeem');
click({selection:2});assert.equal(target,'pending');
click({selection:3});assert.equal(target,'home');
s.day=14;manager.openPlayerMenu({});
assert.match(page.buttons[0],/100 金币/);
s.settings.dailyEnabled=false;manager.openPlayerMenu({});
assert.match(page.buttons[0],/已关闭/);
click({selection:0});assert.equal(claims,1);
console.log('Daily supply: streak, claimed, expired, disabled and all 4 targets passed.');
