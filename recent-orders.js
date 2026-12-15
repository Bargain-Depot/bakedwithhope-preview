/* Baked with Hope — submitted order receipts from this browser.
 * This is NOT the bakery's authoritative order history or proof of payment.
 * Only a successful response from the existing checkout writes a receipt.
 * Verified completed/punch-credited orders are retrieved separately from Firestore.
 */
(()=>{'use strict';
 const KEY='bwh:recentSubmittedOrders:v1';
 const MAX_AGE=90*24*60*60*1000;
 const normalEmail=email=>String(email||'').trim().toLowerCase();
 const clean=raw=>{
  if(!raw||typeof raw!=='object')return null;
  const email=normalEmail(raw.email);
  const orderNumber=String(raw.orderNumber||'').trim().slice(0,100);
  const submittedAt=Number(raw.submittedAt);
  const amount=Number(raw.total);
  if(!email||!email.includes('@')||email.length>254||!orderNumber
    ||!Number.isFinite(submittedAt)||submittedAt>Date.now()+60000
    ||Date.now()-submittedAt>MAX_AGE||!Number.isFinite(amount)
    ||amount<0||amount>100000)return null;
  return {email,orderNumber,submittedAt,total:amount,
    summary:String(raw.summary||'').slice(0,450),
    pickupDate:String(raw.pickupDate||'').slice(0,80),
    pickupTimeframe:String(raw.pickupTimeframe||'').slice(0,80)};
 };
 const load=()=>{
  try{
   const items=JSON.parse(localStorage.getItem(KEY)||'[]');
   return Array.isArray(items)?items.map(clean).filter(Boolean).slice(0,50):[];
  }catch{return [];}
 };
 const record=raw=>{
  const receipt=clean({...raw,submittedAt:Date.now()});
  if(!receipt)return false;
  try{
   const others=load().filter(x=>x.email!==receipt.email||x.orderNumber!==receipt.orderNumber);
   const updated=[receipt,...others].sort((a,b)=>b.submittedAt-a.submittedAt).slice(0,50);
   localStorage.setItem(KEY,JSON.stringify(updated));
   window.dispatchEvent(new Event('bwh:recent-order-saved'));
   return true;
  }catch{return false;}
 };
 const forEmail=email=>{
  const matching=normalEmail(email);
  return matching?load().filter(x=>x.email===matching).slice(0,10):[];
 };
 const renderForEmail=(email,completed=[])=>{
  const target=document.getElementById('clubRecentOrders');
  if(!target)return;
  const byNumber=new Map();
  forEmail(email).forEach(item=>byNumber.set(item.orderNumber,item));
  completed.forEach(item=>{
   if(item.status!=='completed'||item.punchAwarded!==true)return;
   const id=String(item.id||'');
   const old=byNumber.get(id)||{orderNumber:id};
   byNumber.set(id,{...old,completedAt:item.completedAt,verified:true});
  });
  const entries=[...byNumber.values()].sort((a,b)=>
   Number(b.completedAt||b.submittedAt||0)-Number(a.completedAt||a.submittedAt||0)).slice(0,10);
  target.replaceChildren();
  if(!entries.length){
   const p=document.createElement('p');p.className='club-empty';
   p.textContent='No recent orders yet. Submitted orders from this device and completed punch-credit orders will appear here.';
   target.append(p);return;
  }
  entries.forEach(item=>{
   const box=document.createElement('article');box.className='club-list-item';
   const title=document.createElement('strong');
   title.textContent='Order '+item.orderNumber;
   const detail=document.createElement('small');
   const dateMs=item.submittedAt||item.completedAt||0;
   const when=dateMs?new Date(dateMs).toLocaleDateString():'Date unavailable';
   detail.textContent=[when,item.verified?'Completed - Punch awarded':'Submitted on this device (not a payment confirmation)',
    item.summary||'',Number.isFinite(item.total)?new Intl.NumberFormat(undefined,{style:'currency',currency:'USD'}).format(item.total):'',
    item.pickupDate?'Pickup '+item.pickupDate:''].filter(Boolean).join(' · ');
   box.append(title,detail);target.append(box);
  });
 };
 window.bwhOrderHistory=Object.freeze({record,forEmail,renderForEmail});
})();
