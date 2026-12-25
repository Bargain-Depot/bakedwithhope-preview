/* Read-only order availability bridge. Never submits orders or changes Google Sheets. */
(()=>{'use strict';
const URL='https://script.google.com/macros/s/AKfycbyzHnskl5J9bOdANItTy1B819uoa1zAXd6TgkahTNiAfRC7H8SelhZpZePTeIZIwH6uLA/exec';
const host=document.getElementById('order');
if(!host)return;
const status=document.createElement('section');
status.className='bwh-order-status bwh-status-loading';
status.setAttribute('role','status');
status.setAttribute('aria-live','polite');
status.innerHTML='<div class="bwh-status-inner"><span class="bwh-status-eyebrow">BAKED WITH HOPE ♡</span><h2 id="bwhStatusHeading">Checking this week’s availability…</h2><p id="bwhStatusMessage">Please wait while we check Tina’s ordering schedule.</p></div>';
const heading=host.querySelector('.sectionhead');
(heading||host).insertAdjacentElement('afterend',status);
let state={ready:false,open:false,limitReached:false,approvedDates:[],umassApprovedDates:[],dateTimeframes:{},umassDateTimeframes:{}};
let requestNumber=0;let retryTimer=null;
function updateDisplay(){
 const open=state.ready&&state.open;
 const specialOpen=window.bwhSpecialAvailability?.requestOpen===true;
 document.body.classList.toggle('bwh-sold-out',state.ready&&!open&&!specialOpen);
 document.body.classList.toggle('bwh-orders-open',open);
 document.body.classList.toggle('bwh-status-ready',state.ready);
 status.classList.toggle('bwh-status-loading',!state.ready);
 status.classList.toggle('bwh-status-open',open);
 status.classList.toggle('bwh-status-sold-out',!open&&state.ready);
 document.getElementById('bwhStatusHeading').textContent=!state.ready?'Checking ordering availability…':open?'Treats are available to order ♡':specialOpen?'Special treat requests are open ♡':'Treat ordering is closed ♡';
 document.getElementById('bwhStatusMessage').textContent=!state.ready?'We couldn’t confirm pickup availability yet. Check the request options below if Sweet Sundays is enabled.':open?'Tina is accepting pickup orders. Choose from approved pickup dates and times.':specialOpen?'Regular pickup checkout is closed. You can still build a bag and request Sweet Sundays delivery or a squeeze-in pickup below; both require owner approval.':(state.statusMessage||'Treat ordering is paused.')+' T-shirts are still available to order; Tina will arrange pickup once they arrive.';
 const nodes=document.querySelectorAll('.ux-option,.ux-product,.ux-drink-card,.ux-drink-option,.ux-featured-image,.sodacard');
 nodes.forEach(el=>{if(!el.classList.contains('bwh-stock-item'))el.classList.add('bwh-stock-item');});
 const available=window.bwhOrderAvailability;
 if(available)Object.assign(available,{...state});
}
window.bwhOrderAvailability={...state,refresh:load};
function render(){updateDisplay();window.dispatchEvent(new CustomEvent('bwh:availability',{detail:{...state}}));}
async function load(){
 const request=++requestNumber;
 clearTimeout(retryTimer);
 status.classList.add('bwh-status-loading');
 try{
  const abort=new AbortController();const timeout=setTimeout(()=>abort.abort(),15000);
  let response;
  try{response=await fetch(URL+'?action=orderingState&t='+Date.now(),{method:'GET',cache:'no-store',signal:abort.signal});}
  finally{clearTimeout(timeout)}
  if(!response.ok)throw Error('Availability service unavailable');
  const data=await response.json();
  if(!data||data.ok!==true)throw Error(data?.message||'Availability request unsuccessful');
  if(request!==requestNumber)return;
  state={
   ready:true,
   open:data.acceptingOrders===true&&data.limitReached!==true,
   limitReached:data.limitReached===true,
   statusMessage:typeof data.statusMessage==='string'?data.statusMessage:'',
   approvedDates:Array.isArray(data.approvedDates)?data.approvedDates:[],
   umassApprovedDates:Array.isArray(data.umassApprovedDates)?data.umassApprovedDates:[],
   dateTimeframes:data.dateTimeframes||{},
   umassDateTimeframes:data.umassDateTimeframes||{},
   weeklyLimit:data.weeklyLimit,currentOrderCount:data.currentOrderCount
  };
 }catch(error){
  if(request!==requestNumber)return;
  // Unknown availability is not the same as a confirmed sold-out state.
  // Keep any previously verified status, but disable checkout on failures.
  state={...state,ready:false,open:false};
  retryTimer=setTimeout(()=>{if(!document.hidden)load()},5000);
 }
 if(request===requestNumber)render();
}
document.addEventListener('click',event=>{
 if(!state.ready||state.open)return;
 const specialOpen=window.bwhSpecialAvailability?.requestOpen===true;
 const target=event.target;
 const builderAction=target.closest('[data-ux-plus],[data-ux-action="add"],[data-ux-action="next"],[data-ux-size],[data-ux-drink]');
 const checkoutAction=target.closest('#previewCheckout,#checkout');
 const isShirtBuilder=(typeof category!=='undefined'&&category==='T-Shirts');
 const cart=window.bwhReadCart?.()||[];
 const shirtsOnly=cart.length>0&&cart.every(i=>i.category==='T-Shirts'||/baked with hope t-shirt/i.test(String(i.name||'')));
 if((builderAction&&!isShirtBuilder&&!specialOpen)||(checkoutAction&&!shirtsOnly&&!specialOpen)){
  event.preventDefault();event.stopImmediatePropagation();status.scrollIntoView({behavior:'smooth',block:'center'});
 }
},true);
new MutationObserver(()=>{document.querySelectorAll('.ux-option,.ux-product,.ux-drink-card,.ux-drink-option,.sodacard').forEach(el=>el.classList.add('bwh-stock-item'))}).observe(document.getElementById('builder'),{childList:true,subtree:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
window.addEventListener('focus',()=>{load()});
window.addEventListener('bwh:special-availability',render);
load();
})();