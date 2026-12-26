/* Owner-only controls for Baked with Hope special requests.
 * Backend independently verifies admin permission for every read/write.
 */
import {getApps,getApp,initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,onAuthStateChanged,getIdTokenResult} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getFunctions,httpsCallable} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js';
import {firebaseConfig,functionsRegion} from './firebase-config.js';

const root=document.getElementById('adminSection');
if(root){
 const app=getApps().length?getApp():initializeApp(firebaseConfig);
 const auth=getAuth(app),fn=getFunctions(app,functionsRegion);
 const call=(name,data)=>httpsCallable(fn,name)(data).then(x=>x.data);
 const card=document.createElement('section');
 card.className='card';card.id='bwhSpecialAdmin';
 card.hidden=true;
 card.innerHTML=[
 '<h2>Delivery & squeeze-in manager ♡</h2>',
 '<p class="bwh-owner-help">Manage special orders in one place. First review incoming requests, then update availability and pricing below.</p><div class="bwh-owner-special-settings"><div class="bwh-owner-special-card"><strong>🚗 Sweet Sundays</strong><p id="bwhDeliveryState">Loading…</p></div><div class="bwh-owner-special-card"><strong>♡ Squeeze-in pickup</strong><p id="bwhSqueezeState">Loading…</p></div></div><p class="hint">Owner-only controls. You set cities, fees, delivery windows and the number of Sunday slots.',
 ' Customers send a request first. You must confirm each one before taking payment or preparing treats.</p>',
 '<p class="notice" id="bwhOwnerSpecialStatus" role="status">Checking request tools…</p>',
 '<div class="bwh-owner-request-header"><h3 class="bwh-owner-section-title">Customer requests</h3><button type="button" class="secondary" id="bwhRefreshSpecial">↻ Refresh</button></div><p class="bwh-owner-help">Pending requests appear first. Approving a Sunday delivery reserves one of your available slots. Contact customers separately to confirm and arrange payment.</p><p id="bwhRequestCount" class="bwh-owner-special-status"></p><div id="bwhRequests" class="bwh-owner-request-list"></div><details id="bwhOwnerSettingsDisclosure"><summary style="cursor:pointer;font-weight:800;font-size:18px;margin:24px 0 10px">⚙️ Edit availability, fees & cities</summary><p class="bwh-owner-help">Changes apply to new requests. Save when you are finished.</p><form id="bwhOwnerSettingsForm">',
 '<div class="bwh-owner-special-settings">',
 '<label><input type="checkbox" name="deliveryEnabled"> Enable Sunday delivery requests</label>',
 '<label><input type="checkbox" name="squeezeEnabled"> Enable squeeze-in pickup requests</label>',
 '<label>Delivery treat minimum ($)<input type="number" name="deliveryMinimum" min="0" max="250" step=".01" required></label>',
 '<label>Max confirmed deliveries / Sunday<input type="number" name="deliveryCapacity" min="1" max="50" step="1" required></label>',
 '<label>Squeeze-in fee ($)<input type="number" name="squeezeFee" min="0" max="100" step=".01" required></label>',
 '<label>Delivery starts (24-hour)<input type="number" name="startHour" min="7" max="22" step="1" required></label>',
 '<label>Delivery ends (24-hour)<input type="number" name="endHour" min="8" max="23" step="1" required></label>',
 '</div><h3>City delivery fees</h3>',
 '<div class="bwh-owner-special-settings" id="bwhOwnerCities"></div>',
 '<label>Blocked Sunday dates (YYYY-MM-DD, one per line)<textarea id="bwhOwnerBlockedDates" rows="3" placeholder="2026-12-27"></textarea></label>',
 '<p class="hint">Dates not blocked are available for requests, subject to manual approval and the per-Sunday limit. Changes to fees affect new requests, not previously submitted estimates.</p>',
 '<button id="bwhSaveSpecial" type="submit">Save changes</button></form></details>',

 ].join('');
 const firstCard=root.querySelector('.card');
 if(firstCard)firstCard.before(card);else root.append(card);
 const $=id=>document.getElementById(id),status=(message,error=false)=>{
  const box=$('bwhOwnerSpecialStatus');box.textContent=message;
  box.classList.toggle('error',error);
 };
 const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(n||0));
 const mk=(tag,cls,text)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=String(text);
  return el;
 };
 const form=$('bwhOwnerSettingsForm');
 let settings=null,saving=false,fetching=false;
 function fillSettings(value){
  settings=value;
  $('bwhDeliveryState').textContent=value.deliveryEnabled?'Accepting requests':'Requests closed';
  $('bwhSqueezeState').textContent=value.squeezeEnabled?'Accepting requests':'Requests closed';
  for(const key of ['deliveryEnabled','squeezeEnabled'])form.elements[key].checked=!!value[key];
  for(const key of ['deliveryMinimum','deliveryCapacity','squeezeFee','startHour','endHour'])
   form.elements[key].value=String(value[key]);
  $('bwhOwnerBlockedDates').value=(value.blockedDates||[]).join('\n');
  const cities=$('bwhOwnerCities');cities.replaceChildren();
  for(const [city,data] of Object.entries(value.cities||{})){
   const group=mk('div','bwh-owner-special-card');
   const toggle=mk('label','');toggle.append(document.createTextNode(city+' enabled '));
   const checkbox=mk('input','');checkbox.type='checkbox';
   checkbox.checked=!!data.enabled;checkbox.dataset.cityEnabled=city;
   toggle.append(checkbox);
   const field=mk('label','','Fee ($)');
   const input=mk('input','');input.type='number';input.step='.01';input.min='0';input.max='100';
   input.value=String(data.fee);input.required=true;input.dataset.cityFee=city;
   field.append(input);group.append(toggle,field);cities.append(group);
  }
 }
 function formSettings(){
  const config={...settings,cities:{},blockedDates:$('bwhOwnerBlockedDates').value
   .split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean)};
  for(const key of ['deliveryEnabled','squeezeEnabled'])config[key]=form.elements[key].checked;
  for(const key of ['deliveryMinimum','squeezeFee','deliveryCapacity','startHour','endHour'])
   config[key]=Number(form.elements[key].value);
  for(const item of $('bwhOwnerCities').querySelectorAll('[data-city-fee]')){
   const city=item.dataset.cityFee;
   const checkbox=[...$('bwhOwnerCities').querySelectorAll('[data-city-enabled]')]
     .find(x=>x.dataset.cityEnabled===city);
   config.cities[city]={enabled:!!checkbox?.checked,fee:Number(item.value)};
  }
  return config;
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(saving||!form.reportValidity())return;
  if(!confirm('Save delivery availability, city pricing, and squeeze-in fee?'))return;
  saving=true;$('bwhSaveSpecial').disabled=true;status('Saving owner settings…');
  try{
   const result=await call('saveSpecialOrderSettings',{settings:formSettings()});
   fillSettings(result.settings);
   status('Settings saved! New requests will use the updated schedule and fees.');
   $('bwhOwnerSettingsDisclosure').open=false;
  }catch(error){status('Settings were not saved: '+(error?.message||'Unknown error'),true)}
  finally{saving=false;$('bwhSaveSpecial').disabled=false}
 });
 function renderRequests(rows){
  const box=$('bwhRequests');box.replaceChildren();
  const ordered=[...rows].sort((a,b)=>
   (a.status==='pending'?0:1)-(b.status==='pending'?0:1)
   ||String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
  $('bwhRequestCount').textContent=ordered.length+' recent requests · '+
   ordered.filter(x=>x.status==='pending').length+' awaiting review';
  if(!ordered.length){
   box.append(mk('p','hint','No special requests yet.'));return;
  }
  for(const item of ordered){
   const el=mk('article','bwh-owner-special-card');
   const head=mk('div','bwh-owner-request-header');
   const h=mk('h3','',item.type==='delivery'?'🚗 Sunday delivery':'♡ Squeeze-in pickup');
   const pill=mk('span','bwh-owner-pill',String(item.status||'pending').toUpperCase());
   head.append(h,pill);el.append(head);
   const name=mk('p','');
   name.append(mk('strong','',item.name||'Customer'),
    document.createTextNode(' · '+(item.date||'Date not specified')));
   el.append(name);
   const fields=[
    'Date: '+(item.date||'')+' · '+(item.requestedTime||''),
    'City: '+(item.city||'Pickup')+(item.address?' · '+item.address:''),
    'Contact: '+(item.email||'')+' · '+(item.phone||''),
    'Items: '+(Array.isArray(item.items)?item.items.map(x=>(x.quantity||1)+'× '+x.name+
      (x.detail?' ('+x.detail+')':'')).join(' · '):''),
    'Treats: '+money(item.subtotal)+' · '+(item.type==='delivery'?'Delivery':'Squeeze-in')+
      ' fee: '+money(item.fee)+' · Total estimate: '+money(item.total),
    'Instructions: '+(item.notes||'None'),
    'Request ID: '+item.id
   ];
   const details=mk('details','');
   const sum=mk('summary','','View contact, items & order details');
   sum.style.cursor='pointer';sum.style.fontWeight='800';
   details.append(sum);
   const detailGrid=mk('div','bwh-owner-request-details');
   for(const text of fields)detailGrid.append(mk('p','',text));
   details.append(detailGrid);el.append(details);
   const actions=mk('div','bwh-owner-actions');
   const addAction=(label,action)=>{
    const button=mk('button','secondary',label);button.type='button';
    button.addEventListener('click',async()=>{
     if(!confirm(action==='approve'
      ?'Approve this request? Delivery approvals reserve one Sunday slot.'
      :action==='complete'?'Mark this request completed after arranging the bakery order?'
      :'Decline this request and release its delivery slot if approved?'))return;
     button.disabled=true;status('Updating request…');
     try{
      const response=await call('updateSpecialOrderRequest',{requestId:item.id,action});
      status('Request updated: '+response.status+'. Contact the customer manually.');
      await refreshRequests();
     }catch(error){status('Could not update request: '+(error?.message||'Unknown error'),true)}
     finally{button.disabled=false}
    });
    actions.append(button);
   };
   if(item.status==='pending'){
    addAction('Approve & reserve spot','approve');
    addAction('Decline','decline');
   }else if(item.status==='approved'){
    addAction('Mark completed','complete');
    addAction('Decline & release spot','decline');
   }
   el.append(actions);box.append(el);
  }
 }
 async function refreshRequests(){
  if(fetching)return;fetching=true;$('bwhRefreshSpecial').disabled=true;
  try{
   const response=await call('listSpecialOrderRequests',{});
   renderRequests(response.requests||[]);
  }catch(error){
   $('bwhRequestCount').textContent='Unable to load requests: '+(error?.message||'Unknown error');
  }finally{fetching=false;$('bwhRefreshSpecial').disabled=false}
 }
 $('bwhRefreshSpecial').addEventListener('click',()=>{void refreshRequests()});
 async function load(){
  card.hidden=false;status('Loading current delivery and squeeze-in settings…');
  try{
   const response=await call('getSpecialOrderSettings',{});
   fillSettings(response.settings);
   status('Settings loaded. Review requests below or expand the settings panel to make changes.');
   await refreshRequests();
  }catch(error){
   form.hidden=true;
   status('Owner settings are not available yet. The new Firebase special-order functions must be deployed before these tools work. Other Sweet Club controls are unaffected.',true);
  }
 }
 onAuthStateChanged(auth,async user=>{
  card.hidden=true;
  if(!user||!user.emailVerified)return;
  try{
   const token=await getIdTokenResult(user,true);
   if(token.claims.admin===true)void load();
  }catch(error){console.warn('Could not verify owner special-order access',error)}
 });
}
