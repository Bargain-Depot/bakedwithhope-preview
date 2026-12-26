/* Baked with Hope — manual Sweet Sundays and squeeze-in requests.
 * No automatic payment, order booking, or Google Sheets order creation.
 */
import {getApps,getApp,initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getFunctions,httpsCallable} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js';
import {firebaseConfig,functionsRegion} from './firebase-config.js';
const app=getApps().length?getApp():initializeApp(firebaseConfig);
const fn=getFunctions(app,functionsRegion);
const call=(name,data)=>httpsCallable(fn,name)(data).then(x=>x.data);
const fulfillment=new URLSearchParams(location.search).get('fulfillment');
const selectedMode=['pickup','delivery','squeeze'].includes(fulfillment)?fulfillment:'pickup';
document.body.dataset.fulfillment=selectedMode;
const anchor=document.querySelector('#sweetClub');
if(anchor){
 const section=document.createElement('section');
 section.id='sweetSundays';section.className='bwh-special-section';
 section.innerHTML=[
 '<div class="bwh-special-shell"><div class="bwh-special-intro">',
 '<span class="bwh-special-eyebrow">BAKED WITH HOPE ♡</span><h2>Sweet Sundays 🎀</h2>',
 '<p>Fresh treats, delivered on Sundays. Choose your treats, check the delivery fee, then send a request for approval.</p><div class="bwh-special-note"><strong>How it works</strong><p>1. Add treats to your bag above.</p><p>2. Choose delivery or a squeeze-in pickup below.</p><p>3. Tina confirms your spot and payment details.</p></div>',
 '</div><div class="bwh-special-card">',
 '<p id="specialLoading" role="status" aria-live="polite">Checking delivery availability…</p>',
 '<form id="specialForm" hidden>',
 '<fieldset class="bwh-special-type"><legend>1. Choose your service</legend>',
 '<label><input type="radio" name="requestType" value="delivery" checked> Sweet Sundays delivery</label>',
 '<label><input type="radio" name="requestType" value="squeeze"> Squeeze-in pickup</label></fieldset>',
 '<p class="bwh-special-note" id="specialTerms"></p><h3 style="margin:22px 0 12px;font-size:21px">2. Your details</h3><div class="bwh-special-grid">',
 '<label>Your name<input name="name" autocomplete="name" maxlength="100" required></label>',
 '<label>Email<input name="email" type="email" autocomplete="email" required></label>',
 '<label>Phone<input name="phone" type="tel" autocomplete="tel" maxlength="40" required></label>',
 '<label id="specialCityLabel">Delivery city<select name="city" id="specialCity"><option value="">Choose a city</option></select></label>',
 '<label id="specialAddressLabel" class="bwh-special-wide">Delivery street address<input name="address" maxlength="250" placeholder="Street number, street, apartment or unit" autocomplete="street-address"></label>',
 '<label id="specialSundayLabel">Delivery Sunday<select name="deliveryDate" id="specialSunday"><option value="">Choose a Sunday</option></select></label>',
 '<label id="specialSqueezeDateLabel" hidden>Preferred squeeze-in pickup date<input name="squeezeDate" id="specialSqueezeDate" type="date"></label>',
 '<label id="specialTimeLabel" hidden>Preferred pickup time<input name="requestedTime" maxlength="60" placeholder="e.g. 3:30 PM"></label>',
 '<label class="bwh-special-wide">Special instructions (optional)<textarea name="notes" rows="2" maxlength="600" placeholder="Anything we should know?"></textarea></label>',
 '</div><h3 style="margin:24px 0 10px;font-size:21px">3. Review your estimate</h3><div class="bwh-special-summary" id="specialSummary" aria-live="polite"></div>',
 '<label class="bwh-special-consent"><input name="agree" type="checkbox" required>',
 ' I understand this is a request, not a confirmed order, pickup, or delivery reservation. The bakery will confirm availability and payment instructions.</label>',
 '<button type="submit" class="bwh-special-submit" id="specialSubmit">Request a delivery spot ♡</button>',
 '<p class="bwh-special-result" id="specialResult" role="status" aria-live="polite"></p>',
 '</form><p class="bwh-special-footnote">Sunday deliveries are for treats only—no dirty sodas or T-shirts.',
 ' Squeeze-in pickups are subject to the current fee and bakery approval.',
 ' For regular pickups, use the normal checkout above.</p></div></div>'
 ].join('');
 anchor.before(section);
 const modeLink=document.createElement('a');modeLink.href='order-method.html';modeLink.className='bwh-change-method';modeLink.textContent='← Change ordering method';
 section.querySelector('.bwh-special-intro').prepend(modeLink);
 const sectionTitle=section.querySelector('.bwh-special-intro h2');
 if(selectedMode==='squeeze')sectionTitle.textContent='Squeeze-in pickup ♡';
 if(selectedMode==='pickup')section.hidden=true;
 if(selectedMode!=='pickup'){
  const menuHeading=document.querySelector('#order .sectionhead');
  if(menuHeading){const link=document.createElement('a');link.href='order-method.html';link.className='bwh-change-method';link.textContent='← Change ordering method';menuHeading.prepend(link);
   const h=menuHeading.querySelector('h2');if(h)h.textContent=selectedMode==='delivery'?'Choose your delivery treats':'Choose treats for your squeeze-in request';
   const p=menuHeading.querySelector('p');if(p)p.textContent='Add treats to your bag, then complete your request below. Nothing is confirmed until Tina approves it.';
  }
 }
 if(selectedMode==='pickup'){
  const menuHeading=document.querySelector('#order .sectionhead');if(menuHeading){const link=document.createElement('a');link.href='order-method.html';link.className='bwh-change-method';link.textContent='← Change ordering method';menuHeading.prepend(link);}
 }
 // The section is inserted after the page loads, so external #sweetSundays
 // links need a second anchor scroll once it exists in the document.
 if(location.hash==='#sweetSundays'){
  requestAnimationFrame(()=>section.scrollIntoView({block:'start',behavior:'auto'}));
 }
 const $=id=>document.getElementById(id);
 const form=$('specialForm'),loading=$('specialLoading'),
  summary=$('specialSummary'),submit=$('specialSubmit'),result=$('specialResult');
 let config=null,busy=false,done=false;
 const price=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(n||0));
 const cart=()=>window.bwhReadCart?.()||[];
 const subtotal=()=>cart().reduce((sum,x)=>sum+Number(x.price||0)*Number(x.quantity||1),0);
 const hasShirt=()=>cart().some(x=>x.category==='T-Shirts'||/t-shirt/i.test(String(x.name||'')));
 const noDeliveryItem=()=>cart().some(x=>x.category==='Dirty Sodas'||x.category==='T-Shirts'
   ||/dirty soda|t-shirt/i.test(String(x.name||'')));
 function today(){
  const parts=new Intl.DateTimeFormat('en-US',{
   timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date());
  const val=k=>parts.find(x=>x.type===k)?.value;
  return [val('year'),val('month'),val('day')].join('-');
 }
 function loadDates(){
  const first=new Date(today()+'T12:00:00Z'),sunday=$('specialSunday');
  sunday.replaceChildren(new Option('Choose a Sunday',''));
  for(let i=0;i<=56;i++){
   const date=first.toISOString().slice(0,10);
   if(first.getUTCDay()===0&&!config.blockedDates.includes(date)){
    sunday.add(new Option(first.toLocaleDateString('en-US',{
     dateStyle:'full',timeZone:'UTC'}),date));
   }
   first.setUTCDate(first.getUTCDate()+1);
  }
  $('specialSqueezeDate').min=today();
  const end=new Date(today()+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+56);
  $('specialSqueezeDate').max=end.toISOString().slice(0,10);
 }
 function activeType(){return form.elements.requestType.value}
 function enabledTypes(){return [
  ...(config?.deliveryEnabled?['delivery']:[]),
  ...(config?.squeezeEnabled?['squeeze']:[])
 ]}
 function render(){
  if(!config)return;
  const delivery=activeType()==='delivery',amount=subtotal();
  for(const [id,visible] of [
   ['specialCityLabel',delivery],['specialAddressLabel',delivery],
   ['specialSundayLabel',delivery],['specialSqueezeDateLabel',!delivery],
   ['specialTimeLabel',!delivery]
  ])$(id).hidden=!visible;
  for(const [field,required] of [
   ['city',delivery],['address',delivery],['deliveryDate',delivery],
   ['squeezeDate',!delivery],['requestedTime',!delivery]
  ])form.elements[field].required=required;
  const city=config.cities?.[form.elements.city.value];
  const fee=delivery?Number(city?.fee||0):Number(config.squeezeFee||0);
  $('specialTerms').textContent=delivery
   ?'Sundays only, '+config.startHour+':00–'+config.endHour+':00 Eastern. '+
    price(config.deliveryMinimum)+' treat minimum before delivery fee. Up to '+
    config.deliveryCapacity+' approved deliveries each Sunday.'
   :'Request a pickup outside regular available slots. The '+
    price(config.squeezeFee)+' squeeze-in fee applies only if approved.';
  const bagList=document.createElement('p');
  bagList.textContent=cart().length?cart().map(x=>(x.quantity||1)+'× '+x.name).join(' · '):
   'Your bag is empty—add treats above first.';
  const total=document.createElement('strong');
  total.textContent='Treats '+price(amount)+' + '+
   (delivery&&!city?'delivery fee (select city)':(delivery?'delivery':'squeeze-in')+' fee '+price(fee))+
   ' = '+price(amount+fee)+' estimated';
  const caption=document.createElement('span');caption.textContent='Your selected treats';caption.style.fontWeight='800';
  summary.replaceChildren(caption,bagList,total);
  if(delivery&&noDeliveryItem()){
   summary.append(document.createTextNode('Remove dirty sodas and shirts from your bag for delivery.'));
  }else if(hasShirt()){
   summary.append(document.createTextNode('Shirts must be ordered through the regular checkout, not squeeze-in requests.'));
  }
  if(delivery&&amount<config.deliveryMinimum){
   const notice=document.createElement('p');
   notice.textContent='Add '+price(config.deliveryMinimum-amount)+' more treats to meet the delivery minimum.';
   summary.append(notice);
  }
  submit.disabled=busy||done||!cart().length||hasShirt()||
   (delivery&&(noDeliveryItem()||amount<config.deliveryMinimum));
  submit.textContent=delivery?'Request a delivery spot ♡':'Request a squeeze-in pickup ♡';
 }
 form.addEventListener('change',render);
 window.addEventListener('bwh:cart-changed',render);
 async function load(){
  try{
   const response=await call('getSpecialOrderSettings',{});
   config=response.settings;
   if(!config||!enabledTypes().length){
    loading.textContent='Sweet Sundays and squeeze-in requests are currently closed. You can still browse treats and use regular pickup checkout when available.';
    return;
   }
   for(const radio of form.querySelectorAll('input[name="requestType"]')){
    radio.disabled=!enabledTypes().includes(radio.value);
   }
   if(selectedMode==='pickup'){section.hidden=true;return;}
   if(!enabledTypes().includes(selectedMode)){
    loading.textContent=(selectedMode==='delivery'?'Sunday delivery':'Squeeze-in pickup')+' requests are currently closed. Choose another ordering method.';
    section.hidden=false;return;
   }
   form.elements.requestType.value=selectedMode;
   form.querySelector('.bwh-special-type').hidden=true;
   const city=$('specialCity');city.replaceChildren(new Option('Choose a city',''));
   Object.entries(config.cities||{}).filter(([,v])=>v.enabled).forEach(([name,v])=>
    city.add(new Option(name+' · +'+price(v.fee),name)));
   loadDates();form.hidden=false;loading.hidden=true;render();
   window.bwhSpecialAvailability={
    requestOpen:true,deliveryOpen:!!config.deliveryEnabled,squeezeOpen:!!config.squeezeEnabled
   };
   window.dispatchEvent(new Event('bwh:special-availability'));
  }catch(error){
   loading.textContent='Special requests are temporarily unavailable online. Please contact Baked with Hope or choose another ordering method.';
  }
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(busy||done||!form.reportValidity())return;
  const type=activeType();
  if(!cart().length||hasShirt()||
   (type==='delivery'&&(noDeliveryItem()||subtotal()<config.deliveryMinimum))){
   result.textContent='Please review your bag first.';return;
  }
  let id;
  try{
   id=sessionStorage.getItem('bwh:specialPending');
   if(!id){
    id='bwh_'+crypto.randomUUID();
    sessionStorage.setItem('bwh:specialPending',id);
   }
  }catch{id='bwh_'+crypto.randomUUID();}
  busy=true;render();result.textContent='Sending your request…';
  try{
   const data={
    requestId:id,type,name:form.elements.name.value.trim(),
    email:form.elements.email.value.trim(),phone:form.elements.phone.value.trim(),
    city:form.elements.city.value,address:form.elements.address.value.trim(),
    date:type==='delivery'?form.elements.deliveryDate.value:form.elements.squeezeDate.value,
    requestedTime:type==='squeeze'?form.elements.requestedTime.value.trim():'',
    notes:form.elements.notes.value.trim(),items:cart()
   };
   const answer=await call('submitSpecialOrderRequest',data);
   done=true;
   try{sessionStorage.removeItem('bwh:specialPending')}catch{}
   result.textContent='♡ Request '+answer.requestId+' received! Estimate: '+
    price(answer.total)+'. Not a confirmed order or reservation. The bakery will contact you to confirm a slot and arrange payment. Do not send payment yet.';
  }catch(error){
   result.textContent='Could not confirm the request: '+(error?.message||'Try again.')+
    ' If you received a request number, contact the bakery before retrying.';
  }finally{busy=false;render()}
 });
 void load();
}
