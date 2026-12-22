/* Baked with Hope — local shopping bag persistence.
 * Saves only product selections; no customer contact or payment information.
 * Keeps the bag on this browser/device for up to seven days.
 */
(()=>{'use strict';
 const KEY='bwh:sweetBag:v1';
 const AGE=7*24*60*60*1000;
 const clean=raw=>{
  if(!Array.isArray(raw))return [];
  return raw.slice(0,40).flatMap(item=>{
   if(!item||typeof item!=='object')return [];
   const name=String(item.name||'').trim().slice(0,180);
   const detail=String(item.detail||'').slice(0,1200);
   const category=String(item.category||'').slice(0,80);
   const price=Number(item.price);
   const quantity=Number(item.quantity||1);
   // Remove old saved 8×8 cake drafts that contain the discontinued
   // chocolate-writing add-on. Do not silently charge for an unavailable service.
   if(category==='8×8 Cakes'&&/custom message on cake:|chocolate for writing/i.test(detail))return [];
   if(!name||!Number.isFinite(price)||price<0||price>1000
     ||!Number.isSafeInteger(quantity)||quantity<1||quantity>20)return [];
   return [{name,detail,category,price,quantity}];
  });
 };
 const read=()=>{
  try{
   const saved=JSON.parse(localStorage.getItem(KEY)||'null');
   if(!saved||saved.version!==1||!Number.isFinite(saved.savedAt)
     ||Date.now()-saved.savedAt>AGE||saved.savedAt>Date.now()+60000)return [];
   return clean(saved.items);
  }catch{return [];}
 };
 const write=items=>{
  try{
   const cleanItems=clean(items);
   if(!cleanItems.length){localStorage.removeItem(KEY);return;}
   localStorage.setItem(KEY,JSON.stringify({version:1,savedAt:Date.now(),items:cleanItems}));
  }catch{/* Storage can be disabled in private browsing. Ordering still works. */}
 };
 window.bwhCartStore=Object.freeze({load:read,save:write});
})();
