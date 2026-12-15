// [merchant price, units per purchase, maximum stack]. Keep in sync with armory.
export const bundles={
 rifle:[180,30,64],"45acp":[180,50,64],shotgun:[220,12,64],belt_100:[700,1,16],
 "50cal":[400,10,64],battery:[350,20,64],"40mm":[1200,4,64],rocket:[800,1,16]
};
export function clearBill(p){
 for(const t of p.getTags())if(t.startsWith("case_spent:"))p.removeTag(t);
}
export function replaceExcess(p,coins,grant){
 let budget=Math.floor(coins*.6),types=0;
 for(const [key,[price,count,stack]] of Object.entries(bundles)){
  const prefix="case_spent:"+key+":";
  const spent=Number(p.getTags().find(t=>t.startsWith(prefix))?.slice(prefix.length));
  if(!Number.isSafeInteger(spent)||spent<=0)continue;
  const packs=Math.min(Math.ceil(spent/count),Math.floor(budget/price));
  budget-=packs*price;
  let refund=spent-packs*count;
  if(refund>0)types++;
  while(refund>0){
   const amount=Math.min(stack,refund);
   grant(p,{id:"test_gun:ammo_"+key,amount});
   refund-=amount;
  }
 }
 clearBill(p);
 return types;
}
