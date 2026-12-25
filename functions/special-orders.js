'use strict';
/*
 * Baked with Hope — owner-managed Sweet Sundays and squeeze-in requests.
 * This is an independent, manual-approval REQUEST queue. It intentionally
 * does not create an Apps Script order, charge customers, or credit punches.
 * Server-side approval enforces seven (or the configured number of) reserved
 * delivery slots per Sunday. The authenticated owner confirms all requests.
 */
const crypto=require('crypto');

const CITY_NAMES=[
  'Malden','Melrose','Everett','Revere','Medford',
  'Chelsea','East Boston','Charlestown','Somerville'
];
const STANDARD_FEES={
  Malden:3,Melrose:5,Everett:5,Revere:5,Medford:7,
  Chelsea:7,'East Boston':7,Charlestown:7,Somerville:7
};
const DEFAULT=Object.freeze({
  deliveryEnabled:false,squeezeEnabled:false,
  deliveryMinimum:20,deliveryCapacity:7,squeezeFee:5,
  startHour:12,endHour:16,blockedDates:[],
  cities:Object.fromEntries(CITY_NAMES.map(city=>[city,{enabled:true,fee:STANDARD_FEES[city]}]))
});
const NYC_TIMEZONE='America/New_York';
const iso=/^\d{4}-\d{2}-\d{2}$/;
function bad(HttpsError,msg){throw new HttpsError('invalid-argument',msg)}
function asMoney(value,min=0,max=1000){
 return typeof value==='number'&&Number.isFinite(value)
  &&value>=min&&value<=max&&Math.abs(Math.round(value*100)-value*100)<1e-6;
}
function cleanString(value,max){
 return typeof value==='string'?value.trim().slice(0,max):'';
}
function validDate(value){
 if(typeof value!=='string'||!iso.test(value))return false;
 const t=Date.parse(value+'T12:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value;
}
function sunday(value){return validDate(value)&&new Date(value+'T12:00:00Z').getUTCDay()===0}
function localToday(){
 const parts=new Intl.DateTimeFormat('en-US',{
  timeZone:NYC_TIMEZONE,year:'numeric',month:'2-digit',day:'2-digit'
 }).formatToParts(new Date());
 const val=key=>parts.find(x=>x.type===key)?.value;
 return [val('year'),val('month'),val('day')].join('-');
}
function withinEightWeeks(value){
 if(!validDate(value))return false;
 const today=localToday();
 const days=(Date.parse(value+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000;
 return days>=0&&days<=56;
}
function validateSettings(value,HttpsError){
 if(!value||typeof value!=='object')bad(HttpsError,'Settings are missing.');
 const next={};
 for(const key of ['deliveryEnabled','squeezeEnabled']){
  if(typeof value[key]!=='boolean')bad(HttpsError,'Invalid '+key+'.');
  next[key]=value[key];
 }
 for(const [key,min,max] of [
  ['deliveryMinimum',0,250],['squeezeFee',0,100]
 ]){
  if(!asMoney(value[key],min,max))bad(HttpsError,'Invalid '+key+'.');
  next[key]=value[key];
 }
 if(!Number.isInteger(value.deliveryCapacity)||value.deliveryCapacity<1||value.deliveryCapacity>50)
  bad(HttpsError,'Delivery capacity must be 1 to 50.');
 next.deliveryCapacity=value.deliveryCapacity;
 if(!Number.isInteger(value.startHour)||!Number.isInteger(value.endHour)
   ||value.startHour<7||value.endHour>23||value.endHour<=value.startHour)
   bad(HttpsError,'Choose a valid delivery time window.');
 next.startHour=value.startHour;next.endHour=value.endHour;
 if(!Array.isArray(value.blockedDates)||value.blockedDates.length>50
   ||value.blockedDates.some(x=>!sunday(x)))
   bad(HttpsError,'Blocked dates must be Sundays (YYYY-MM-DD).');
 next.blockedDates=[...new Set(value.blockedDates)].sort();
 if(!value.cities||typeof value.cities!=='object')bad(HttpsError,'Delivery cities missing.');
 next.cities={};
 for(const city of CITY_NAMES){
  const detail=value.cities[city];
  if(!detail||typeof detail.enabled!=='boolean'||!asMoney(detail.fee,0,100))
   bad(HttpsError,'Invalid city settings for '+city+'.');
  next.cities[city]={enabled:detail.enabled,fee:detail.fee};
 }
 return next;
}
function sanitizeCart(raw,HttpsError){
 if(!Array.isArray(raw)||!raw.length||raw.length>40)
  bad(HttpsError,'Please select treats first (up to 40 bag lines).');
 let subtotalCents=0,units=0;
 const items=raw.map(item=>{
  const name=cleanString(item?.name,140),detail=cleanString(item?.detail,600),
   category=cleanString(item?.category,70),
   price=Number(item?.price),quantity=Number(item?.quantity||1);
  if(!name||!asMoney(price,0,1000)||!Number.isSafeInteger(quantity)
   ||quantity<1||quantity>30)bad(HttpsError,'One bag item is invalid. Refresh and review your bag.');
  if(category==='T-Shirts'||/t-shirt/i.test(name))
   bad(HttpsError,'Shirts need separate ordering; special requests are for treats only.');
  units+=quantity;subtotalCents+=Math.round(price*100)*quantity;
  return {name,detail,category,price,quantity};
 });
 if(units>100||subtotalCents>250000)
  bad(HttpsError,'Please contact the bakery directly for a bulk order.');
 return {items,subtotal:subtotalCents/100};
}
function registerSpecialOrders(exports,env){
 const {onCall,HttpsError,db,FieldValue,admin,options}=env;
 const settingsRef=db.doc('siteSettings/sweetSundays');
 const loadSettings=async()=>{
  const snap=await settingsRef.get();
  return snap.exists?{...DEFAULT,...snap.data()}:DEFAULT;
 };
 // The public website needs only display/eligibility values.
 // Do not expose staff UIDs or Firestore timestamps stored in the settings doc.
 const publicSettings=cfg=>({
  deliveryEnabled:cfg.deliveryEnabled===true,
  squeezeEnabled:cfg.squeezeEnabled===true,
  deliveryMinimum:cfg.deliveryMinimum,
  deliveryCapacity:cfg.deliveryCapacity,
  squeezeFee:cfg.squeezeFee,
  startHour:cfg.startHour,
  endHour:cfg.endHour,
  blockedDates:Array.isArray(cfg.blockedDates)?cfg.blockedDates:[],
  cities:cfg.cities
 });
 function checkAdmin(request){return admin(request)}
 exports.getSpecialOrderSettings=onCall(options,async()=>{
  const cfg=await loadSettings();
  return {settings:publicSettings(cfg)};
 });
 exports.saveSpecialOrderSettings=onCall(options,async request=>{
  const staff=checkAdmin(request);
  const clean=validateSettings(request.data?.settings,HttpsError);
  await settingsRef.set({...clean,updatedAt:FieldValue.serverTimestamp(),updatedBy:staff});
  return {success:true,settings:clean};
 });
 exports.submitSpecialOrderRequest=onCall(
  {...options,maxInstances:8},
  async request=>{
   const raw=request.data||{};
   const type=raw.type;
   if(type!=='delivery'&&type!=='squeeze')bad(HttpsError,'Choose delivery or squeeze-in pickup.');
   const config=await loadSettings();
   if(type==='delivery'&&!config.deliveryEnabled)
    throw new HttpsError('failed-precondition','Sweet Sundays deliveries are not taking requests right now.');
   if(type==='squeeze'&&!config.squeezeEnabled)
    throw new HttpsError('failed-precondition','Squeeze-in requests are not available right now.');
   const name=cleanString(raw.name,100),email=cleanString(raw.email,254).toLowerCase(),
     phone=cleanString(raw.phone,40),notes=cleanString(raw.notes,600),
     address=cleanString(raw.address,250),date=raw.date;
   if(name.length<2||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||phone.length<7)
    bad(HttpsError,'Enter your name, valid email, and phone number.');
   if(!withinEightWeeks(date))bad(HttpsError,'Choose a date within the next eight weeks.');
   const cart=sanitizeCart(raw.items,HttpsError);
   let fee,city='',timeDescription='';
   if(type==='delivery'){
    if(!sunday(date))bad(HttpsError,'Sweet Sundays delivery is Sunday only.');
    if(config.blockedDates?.includes(date))bad(HttpsError,'That Sunday is unavailable.');
    city=raw.city;
    if(!CITY_NAMES.includes(city)||config.cities?.[city]?.enabled!==true)
     bad(HttpsError,'Select an available delivery city.');
    if(address.length<8)bad(HttpsError,'Enter your full delivery street address.');
    if(cart.items.some(x=>x.category==='Dirty Sodas'||/dirty soda/i.test(x.name)))
     bad(HttpsError,'Dirty sodas are not available for Sunday delivery.');
    if(cart.subtotal<config.deliveryMinimum)
     bad(HttpsError,'Treat minimum for Sunday delivery is $'+config.deliveryMinimum.toFixed(2)+'.');
    fee=config.cities[city].fee;
    timeDescription=config.startHour+':00–'+config.endHour+':00 (Eastern)';
   }else{
    city='';fee=config.squeezeFee;
    timeDescription=cleanString(raw.requestedTime,60);
    if(timeDescription.length<3)bad(HttpsError,'Enter your preferred pickup time.');
   }
   const id=cleanString(raw.requestId,80);
   if(!/^[a-zA-Z0-9_-]{12,80}$/.test(id))
    bad(HttpsError,'Invalid request reference. Refresh and try again.');
   const ref=db.doc('specialOrderRequests/'+id);
   const day=localToday(),hash=crypto.createHash('sha256').update(email+'|'+day).digest('hex');
   const throttle=db.doc('specialRequestRate/'+hash);
   const result=await db.runTransaction(async tx=>{
    const [existing,rate]=await Promise.all([tx.get(ref),tx.get(throttle)]);
    if(existing.exists){
      if(existing.data().email===email)return {requestId:id,alreadySubmitted:true};
      throw new HttpsError('already-exists','Request reference is already used.');
    }
    const prior=rate.exists?Number(rate.data().count||0):0;
    if(prior>=3)throw new HttpsError('resource-exhausted',
      'Please contact Baked with Hope directly for any additional requests today.');
    tx.set(throttle,{count:prior+1,date:day,updatedAt:FieldValue.serverTimestamp()},{merge:true});
    tx.create(ref,{
      type,status:'pending',name,email,phone,notes,address:type==='delivery'?address:'',
      city,date,requestedTime:timeDescription,items:cart.items,
      subtotal:cart.subtotal,fee,total:Number((cart.subtotal+fee).toFixed(2)),
      feeKind:type==='delivery'?'delivery':'squeeze-in',
      createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp(),
      approvedBy:null,approvedAt:null
    });
    return {requestId:id,alreadySubmitted:false};
   });
   return {success:true,...result,
    status:'pending',subtotal:cart.subtotal,fee,total:Number((cart.subtotal+fee).toFixed(2)),
    timeDescription};
  }
 );
 exports.listSpecialOrderRequests=onCall(options,async request=>{
  checkAdmin(request);
  const limitCount=80;
  const snap=await db.collection('specialOrderRequests').orderBy('createdAt','desc').limit(limitCount).get();
  return {requests:snap.docs.map(doc=>{
   const d=doc.data();
   const isoDate=value=>value?.toDate?.()?.toISOString?.()||null;
   return {id:doc.id,...d,createdAt:isoDate(d.createdAt),
    updatedAt:isoDate(d.updatedAt),approvedAt:isoDate(d.approvedAt)};
  })};
 });
 exports.updateSpecialOrderRequest=onCall(options,async request=>{
  const staff=checkAdmin(request);
  const id=cleanString(request.data?.requestId,80);
  const action=request.data?.action;
  if(!/^[a-zA-Z0-9_-]{12,80}$/.test(id)
   ||!['approve','decline','complete'].includes(action))
   bad(HttpsError,'Select a valid request and action.');
  const ref=db.doc('specialOrderRequests/'+id);
  return db.runTransaction(async tx=>{
   const [snap,configSnap]=await Promise.all([tx.get(ref),tx.get(settingsRef)]);
   if(!snap.exists)throw new HttpsError('not-found','Special request not found.');
   const d=snap.data(),config=configSnap.exists?{...DEFAULT,...configSnap.data()}:DEFAULT;
   const oldStatus=d.status;
   if(action==='approve'){
    if(oldStatus==='approved'||oldStatus==='completed')return {status:oldStatus,alreadyProcessed:true};
    if(!withinEightWeeks(d.date))
     throw new HttpsError('failed-precondition','The requested date has passed or is outside the available window.');
    if(oldStatus!=='pending')throw new HttpsError('failed-precondition','Only pending requests can be approved.');
    if(d.type==='delivery'){
     if(config.blockedDates?.includes(d.date))throw new HttpsError('failed-precondition','That date is now blocked.');
     const capRef=db.doc('deliveryReservations/'+d.date);
     const capSnap=await tx.get(capRef);
     const count=Number(capSnap.data()?.reserved||0);
     if(count>=config.deliveryCapacity)
      throw new HttpsError('resource-exhausted','This Sunday is fully booked. Decline the request or adjust availability.');
     tx.set(capRef,{reserved:count+1,date:d.date,updatedAt:FieldValue.serverTimestamp()},{merge:true});
    }
    tx.update(ref,{status:'approved',approvedBy:staff,approvedAt:FieldValue.serverTimestamp(),
      updatedAt:FieldValue.serverTimestamp()});
    return {status:'approved',alreadyProcessed:false};
   }
   if(action==='decline'){
    if(oldStatus==='declined')return {status:'declined',alreadyProcessed:true};
    if(oldStatus==='completed')throw new HttpsError('failed-precondition','Completed requests cannot be declined.');
    if(oldStatus==='approved'&&d.type==='delivery'){
     const capRef=db.doc('deliveryReservations/'+d.date);
     const capSnap=await tx.get(capRef);
     const count=Number(capSnap.data()?.reserved||0);
     if(count<=0)throw new HttpsError('data-loss','Reservation counter needs staff review.');
     tx.update(capRef,{reserved:count-1,updatedAt:FieldValue.serverTimestamp()});
    }
    tx.update(ref,{status:'declined',updatedAt:FieldValue.serverTimestamp(),handledBy:staff});
    return {status:'declined',alreadyProcessed:false};
   }
   if(oldStatus==='completed')return {status:'completed',alreadyProcessed:true};
   if(oldStatus!=='approved')throw new HttpsError('failed-precondition','Approve the request first.');
   tx.update(ref,{status:'completed',completedBy:staff,completedAt:FieldValue.serverTimestamp(),
     updatedAt:FieldValue.serverTimestamp()});
   return {status:'completed',alreadyProcessed:false};
  });
 });
}
module.exports={registerSpecialOrders,CITY_NAMES,DEFAULT};
