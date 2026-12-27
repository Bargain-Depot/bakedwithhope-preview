/* Customer checkout connected to the existing Baked with Hope Apps Script. */
(()=>{'use strict';
const ENDPOINT='https://script.google.com/macros/s/AKfycbyzHnskl5J9bOdANItTy1B819uoa1zAXd6TgkahTNiAfRC7H8SelhZpZePTeIZIwH6uLA/exec';
const trigger=document.getElementById('checkout');
if(!trigger||typeof window.bwhReadCart!=='function')return;
const section=document.createElement('section');
section.id='bwhTestCheckout';section.className='bwh-test-checkout';section.hidden=true;
section.innerHTML=`<div class="bwh-test-checkout-inner"><button type="button" id="bwhTestClose" aria-label="Close checkout">×</button>
<span class="bwh-test-flag">LIVE ORDER REQUEST</span><h2>Finish your order ♡</h2><button type="button" id="bwhCheckoutAddMore" style="border:2px solid #d49ab1;background:#fff0f6;color:#753e58;border-radius:999px;padding:10px 18px;font:inherit;font-weight:700;cursor:pointer;margin:4px 0 16px">＋ Add More Items</button>
<p class="bwh-test-warning">This submits an order to the existing bakery dashboard and uses weekly capacity. Please review before sending. Payment is not collected online.</p>
<form id="bwhTestForm">
<div class="bwh-test-fields">
<label>Full name<input name="name" autocomplete="name" maxlength="100" required></label>
<label>Email<input type="email" name="email" autocomplete="email" required><small>Use your Sweet Club email to see this order under Recent orders in this browser.</small></label>
<label>Phone<input type="tel" name="phone" autocomplete="tel" maxlength="40" required></label>
<label>Payment preference<select name="payment" required><option value="">Select method</option><option>Venmo</option><option>Cash App</option><option>Zelle</option><option>Cash</option></select></label><label id="bwhCashDepositField" style="grid-column:1/-1" hidden>How would you like to pay your 50% cash deposit?<select name="depositMethod"><option value="">Choose deposit payment method</option><option value="Venmo">Venmo</option><option value="Cash App">Cash App</option><option value="Zelle">Zelle</option></select></label><p id="bwhPaymentInstructions" role="status" aria-live="polite" style="grid-column:1/-1;margin:0;padding:12px 14px;border:1px solid #dcc7b7;border-radius:12px;background:#fff8f2;color:#593d34;font-size:14px;line-height:1.5" hidden></p>
<label id="bwhPickupLocationField">Pickup location<select name="location"><option value="regular">Regular pickup</option><option value="umass">UMass Boston pickup</option></select><small id="bwhSodaPickupNote" class="bwh-soda-pickup-note" role="status" hidden>Dirty sodas are available for regular pickup only so they stay cold and fresh. Remove all dirty sodas from your bag to select UMass Boston pickup.</small></label>
<label id="bwhPickupDateField">Approved pickup date<select name="pickupDate" required><option value="">Choose a date</option></select></label>
<label id="bwhPickupTimeField">Approved pickup timeframe<select name="pickupTimeframe" required><option value="">Choose a timeframe</option></select></label>
<p id="bwhShirtPickupNotice" role="status" style="grid-column:1/-1;padding:14px;border:1px solid #e4b5c9;background:#fff0f6;border-radius:12px;line-height:1.55" hidden></p><label class="bwh-test-notes">Additional instructions<textarea name="notes" rows="2" maxlength="500"></textarea></label>
</div>
<p id="bwhTestSummary"></p><p class="bwh-payment-deadline" style="font-size:14px;line-height:1.55;background:#fff8f2;border-left:3px solid #d89ab0;padding:12px 14px;border-radius:8px"><strong>Payment policy:</strong> Payment (or the required deposit for cash orders) must be received within 24 hours of placing your order, otherwise the order will be cancelled. Cash orders require a 50% deposit through Venmo, Cash App, or Zelle; the remaining 50% is paid in cash at pickup.</p>
<label class="bwh-test-policy"><input type="checkbox" name="policy" required> I agree to the <a href="https://bakedwithhope.com/order-policy.html" target="_blank" rel="noopener noreferrer">Baked with Hope order policy</a>.</label>
<button type="submit" id="bwhTestSubmit" class="primary">Submit order ♡</button>
<p id="bwhTestResult" role="status" aria-live="polite"></p>
</form></div>`;
document.getElementById('order').querySelector('.shell').append(section);
const form=section.querySelector('form'),date=form.elements.pickupDate,time=form.elements.pickupTimeframe,loc=form.elements.location;
const result=document.getElementById('bwhTestResult'),submit=document.getElementById('bwhTestSubmit');
const sodaPickupNote=document.getElementById('bwhSodaPickupNote');
// Restore the exact payment destinations from the original Baked with Hope checkout.
const paymentMessages={
 'Venmo':'Send payment to Venmo: @ttina003',
 'Cash App':'Send payment to Cash App: $ttina003',
 'Zelle':'Send payment through Zelle: 617-888-3636'
};
const paymentSelect=form.elements.payment;
const depositSelect=form.elements.depositMethod;
const cashDepositField=document.getElementById('bwhCashDepositField');
const paymentInstructions=document.getElementById('bwhPaymentInstructions');
function orderTotal(){
 return (window.bwhReadCart?.()||[]).reduce((sum,item)=>sum+Number(item.price||0)*Number(item.quantity||1),0);
}
function syncPaymentInstructions(){
 const isCash=paymentSelect.value==='Cash';
 cashDepositField.hidden=!isCash;
 depositSelect.required=isCash;
 if(!isCash)depositSelect.value='';
 const method=isCash?depositSelect.value:paymentSelect.value;
 const destination=paymentMessages[method]||'';
 const totalCents=Math.round(orderTotal()*100);
 const deposit=Math.ceil(totalCents/2)/100;
 const remaining=(totalCents-Math.ceil(totalCents/2))/100;
 const message=isCash
  ? 'Cash payment requires a 50% deposit of $'+deposit.toFixed(2)+' within 24 hours. '+(destination||'Choose Venmo, Cash App, or Zelle above to see where to send it.')+' The remaining $'+remaining.toFixed(2)+' is due in cash at pickup.'
  : destination ? destination+' — Payment is required within 24 hours of placing your order or the order will be cancelled.' : '';
 paymentInstructions.hidden=!message;
 paymentInstructions.textContent=message;
}
depositSelect.addEventListener('change',syncPaymentInstructions);
paymentSelect.addEventListener('change',syncPaymentInstructions);
syncPaymentInstructions();

const umassOption=loc.querySelector('option[value="umass"]');
function isShirtItem(item){return item?.category==='T-Shirts'||/baked with hope t-shirt/i.test(String(item?.name||''));}
function cartItems(){return window.bwhReadCart?.()||[];}
function shirtOnly(){const items=cartItems();return items.length>0&&items.every(isShirtItem);}
function syncShirtPickup(){
 const items=cartItems(),only=shirtOnly(),hasShirts=items.some(isShirtItem);
 ['bwhPickupLocationField','bwhPickupDateField','bwhPickupTimeField'].forEach(id=>{
  const el=document.getElementById(id);if(el){el.hidden=only;el.style.display=only?'none':'';}
 });
 date.disabled=only;time.disabled=only;date.required=!only;time.required=!only;
 const notice=document.getElementById('bwhShirtPickupNotice');
 if(notice){notice.hidden=!hasShirts;notice.textContent=only
  ?'T-shirt pickup: No date is needed today. When your shirts arrive, Tina will contact you directly to arrange pickup.'
  :'T-shirts in this order will be ready separately. Tina will reach out when the shirts arrive to arrange their pickup; the date and time selected here are for the desserts.';
 }
 return only;
}
function isDirtySoda(item){
 return item?.category==='Dirty Sodas'||/dirty soda/i.test(String(item?.name||''));
}
function syncSodaPickup(){
 const sodaInBag=(window.bwhReadCart?.()||[]).some(isDirtySoda);
 if(umassOption)umassOption.disabled=sodaInBag;
 if(sodaPickupNote)sodaPickupNote.hidden=!sodaInBag;
 if(sodaInBag&&loc.value==='umass'){
  loc.value='regular';
  refreshDates();
 }
 return sodaInBag;
}
window.addEventListener('bwh:cart-changed',()=>{
 const oldLocation=loc.value;
 syncSodaPickup();syncShirtPickup();syncCheckoutButtons();
 if(!section.hidden&&oldLocation!==loc.value)refreshDates();
});
const drawerTrigger=document.getElementById('previewCheckout');
function syncCheckoutButtons(){
 const a=window.bwhOrderAvailability||{};
 const enabled=shirtOnly()||(a.ready===true&&a.open===true);
 const specialOpen=window.bwhSpecialAvailability?.requestOpen===true;
 const specialMode=['delivery','squeeze'].includes(new URLSearchParams(location.search).get('fulfillment'));
 [trigger,drawerTrigger].filter(Boolean).forEach(button=>{
  button.disabled=specialMode?!specialOpen:!enabled&&!specialOpen;
  button.textContent=specialMode?(new URLSearchParams(location.search).get('fulfillment')==='delivery'?'Continue to Sunday delivery details →':'Continue to squeeze-in details →'):enabled?'Checkout →':specialOpen?'Request delivery / squeeze-in ♡':a.ready?'Sold Out ♡':'Checking availability…';
 });
}
drawerTrigger?.addEventListener('click',()=>{
 if(drawerTrigger.disabled)return;
 document.getElementById('closeDrawer')?.click();
 trigger.click();
});

let sending=false;
function current(){return window.bwhOrderAvailability||{};}
function options(select,values,placeholder){
 select.replaceChildren(new Option(placeholder,''));
 values.forEach(v=>select.add(new Option(v,v)));
}
function refreshDates(){
 const a=current(),dates=loc.value==='umass'?a.umassApprovedDates:a.approvedDates;
 const times=loc.value==='umass'?a.umassDateTimeframes:a.dateTimeframes;
 options(date,Array.isArray(dates)?dates.filter(d=>Array.isArray(times?.[d])&&times[d].length):[],'Choose an approved pickup date');
 refreshTimes();
}
function refreshTimes(){
 const a=current(),times=loc.value==='umass'?a.umassDateTimeframes:a.dateTimeframes;
 options(time,Array.isArray(times?.[date.value])?times[date.value]:[],'Choose a timeframe');
}
loc.addEventListener('change',()=>{if(syncSodaPickup()&&loc.value==='umass'){loc.value='regular'}refreshDates()});date.addEventListener('change',refreshTimes);
trigger.addEventListener('click',()=>{
 const specialMode=new URLSearchParams(location.search).get('fulfillment');
 if(specialMode==='delivery'||specialMode==='squeeze'){
  const destination=document.getElementById('specialForm')?.hidden?document.getElementById('sweetSundays'):document.getElementById('specialForm');
  destination?.scrollIntoView({behavior:'smooth',block:'start'});
  return;
 }
 const a=current();
 if(!shirtOnly()&&(a.ready!==true||a.open!==true)){
  if(window.bwhSpecialAvailability?.requestOpen===true)
   document.getElementById('sweetSundays')?.scrollIntoView({behavior:'smooth',block:'start'});
  return;
 }
 const items=window.bwhReadCart();
 if(!items.length){result.textContent='Add a treat to your bag first.';section.hidden=false;section.scrollIntoView({behavior:'smooth'});return;}
 syncSodaPickup();
 syncShirtPickup();
 syncPaymentInstructions();
 refreshDates();
 document.getElementById('bwhTestSummary').textContent=items.map(i=>i.name+' — $'+Number(i.price).toFixed(2)).join(' · ');
 section.hidden=false;section.scrollIntoView({behavior:'smooth',block:'start'});
});
document.getElementById('bwhTestClose').addEventListener('click',()=>{if(!sending)section.hidden=true;});
document.getElementById('bwhCheckoutAddMore').addEventListener('click',()=>{if(sending)return;section.hidden=true;(document.getElementById('tabs')||document.getElementById('builder'))?.scrollIntoView({behavior:'smooth',block:'start'});});
window.addEventListener('bwh:availability',()=>{
 syncCheckoutButtons();
 if(!section.hidden)refreshDates();
});
window.addEventListener('bwh:special-availability',syncCheckoutButtons);
async function send(data){
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),25000);
 try{
  const response=await fetch(ENDPOINT,{method:'POST',body:JSON.stringify(data),signal:controller.signal,redirect:'follow'});
  if(!response.ok)throw Error('Order service returned HTTP '+response.status);
  const answer=await response.json();
  if(!answer.ok)throw Error(answer.message||'Order not accepted');
  return answer;
 }finally{clearTimeout(timeout)}
}
syncCheckoutButtons();syncSodaPickup();syncShirtPickup();
form.addEventListener('submit',async event=>{
 event.preventDefault();if(sending||!form.reportValidity())return;
 const a=current(),items=window.bwhReadCart();
 const onlyShirts=syncShirtPickup();
 if(!onlyShirts&&(!a.ready||!a.open)){result.textContent='Ordering is unavailable. Please refresh the status.';return;}
 if(!items.length){result.textContent='Your bag is empty.';return;}
 const requestedUmass=loc.value==='umass';
 if(paymentSelect.value==='Cash'&&!depositSelect.value){result.textContent='Please choose Venmo, Cash App, or Zelle for your 50% deposit.';return;}
 if(requestedUmass&&items.some(isDirtySoda)){result.textContent='UMass Boston pickup is unavailable for dirty sodas. Please choose regular pickup or remove the drinks.';return;}
 const allowedDates=loc.value==='umass'?a.umassApprovedDates:a.approvedDates;
 const allowedTimes=loc.value==='umass'?a.umassDateTimeframes:a.dateTimeframes;
 if(!onlyShirts&&(!Array.isArray(allowedDates)||!allowedDates.includes(date.value)||!Array.isArray(allowedTimes?.[date.value])||!allowedTimes[date.value].includes(time.value))){result.textContent='Select an approved pickup date and timeframe.';return;}
 // A mixed cart is one dashboard order, but preserve its distinct product
 // categories and complete flavor selections for Tina's prep sheet.
 const categoryOf=item=>{
  const name=String(item.name||'');
  if(item.category==='Dirty Sodas'||/dirty soda/i.test(name))return 'DIRTY SODAS';
  if(item.category==='T-Shirts'||/baked with hope t-shirt/i.test(name))return 'T-SHIRTS';
  if(item.category==='Cookie Bars'||/cookie bar/i.test(name))return 'COOKIE BARS';
  if(item.category==='8×8 Cakes'||/8[×x]8|celebration cake/i.test(name))return 'CELEBRATION CAKES';
  if(item.category==='Sweet Bundles'||/bundle/i.test(name))return 'SWEET BUNDLES';
  if(item.category==='Build Your Own Treat Box'||/mix.*match|treat box/i.test(name))return 'MIXED TREAT BOXES';
  return 'MINI CAKES';
 };
 const grouped=new Map();
 items.forEach(item=>{
  const category=categoryOf(item);
  if(!grouped.has(category))grouped.set(category,[]);
  grouped.get(category).push(item);
 });
 const total=items.reduce((sum,x)=>sum+Number(x.price||0)*Number(x.quantity||1),0);
 const summary=[...grouped.entries()].map(([category,entries])=>
  category+': '+entries.map(item=>{
   const qty=Number(item.quantity||1);
   return (qty>1?qty+'× ':'')+String(item.name||'Treat');
  }).join('; ')
 ).join(' | ');
 const detailLines=[...grouped.entries()].flatMap(([category,entries])=>[
  '['+category+']',
  ...entries.map(item=>
   (Number(item.quantity||1)>1?Number(item.quantity)+'× ':'')+
   String(item.name||'Treat')+' — '+String(item.detail||'No flavor details')+
   ' ($'+(Number(item.price||0)*Number(item.quantity||1)).toFixed(2)+')'
  )
 ]);
 const data={
  action:onlyShirts?'submitShirtOrder':'submitOrder',
  orderType:onlyShirts?'T-Shirts — Pickup after arrival':(loc.value==='umass'?'UMass Boston — ':'')+(items.some(isShirtItem)?'Mixed Treats + T-Shirts':'Mixed Treat Order'),
  name:form.elements.name.value.trim(),email:form.elements.email.value.trim(),phone:form.elements.phone.value.trim(),
  box:summary,
  flavor:detailLines.join('\n'),
  quantity:items.reduce((n,x)=>n+Number(x.quantity||1),0),
  total:total.toFixed(2),
  payment:paymentSelect.value==='Cash'?'Cash (50% deposit via '+depositSelect.value+')':paymentSelect.value,
  pickupDate:onlyShirts?'':date.value,pickupTimeframe:onlyShirts?'':time.value,
  shirts:onlyShirts?items.map(item=>({variant:String(item.detail||'').split(' · ')[0],size:String(item.detail||'').split(' · ')[1],quantity:Number(item.quantity||1)})):[],
  notes:form.elements.notes.value.trim()+(onlyShirts?'':items.some(isShirtItem)?'\nShirts: Contact customer to arrange separate pickup once shirts arrive.':''),
  customPackaging:{enabled:false},
  policyAccepted:form.elements.policy.checked
 };
 sending=true;submit.disabled=true;result.textContent='Submitting your order… Please do not click twice.';
 try{
  const answer=await send(data);
  const selectedPaymentInstruction=paymentInstructions.textContent||'';
  result.textContent='Order '+answer.orderNumber+' received by the bakery. '+(onlyShirts?'Tina will contact you to arrange pickup after the shirts arrive. Check your email. ':'Watch for an email confirmation. ')+'Payment is due within 24 hours or the order will be cancelled.'+(selectedPaymentInstruction?' '+selectedPaymentInstruction:'');
  // A local receipt is saved only when the bakery returns a successful order number.
  // It is labeled Submitted, not Paid or Completed, until staff verification.
  window.bwhOrderHistory?.record?.({
   email:data.email,
   orderNumber:answer.orderNumber,
   total,
   summary:items.map(item=>
     (Number(item.quantity||1)>1?Number(item.quantity)+'× ':'')+
     String(item.name||'Treat')).join(' · '),
   pickupDate:data.pickupDate,
   pickupTimeframe:data.pickupTimeframe
  });
  window.bwhClearCart?.();form.reset();syncPaymentInstructions();refreshDates();section.hidden=false;
 }catch(error){
  result.textContent='Could not confirm the order: '+(error.name==='AbortError'?'request timed out':error.message)+'. Contact the bakery before retrying to avoid duplicates.';
 }finally{sending=false;submit.disabled=false;}
});
})();
