'use strict';
/**
 * Remove ONE QA punch from an exclusively test Firebase account.
 *
 * This tool is intentionally narrow. It refuses non-TEST-SWEETCLUB-
 * IDs and only succeeds if the customer's entire punch history consists
 * of exactly the one test punch and no reward was issued.
 *
 * Authorized Firebase admin only. Do not expose credentials or this action
 * in the customer-facing site.
 *
 * From functions/:
 * GOOGLE_CLOUD_PROJECT=baked-with-hope-preview \
 * CONFIRM_TEST_EMAIL="EXACT_TEST_EMAIL" \
 * node scripts/clear-one-test-punch.js "EXACT_TEST_EMAIL" "TEST-SWEETCLUB-20261128-01"
 */
const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const projectId=(process.env.GOOGLE_CLOUD_PROJECT||'').trim();
const email=(process.argv[2]||'').trim().toLowerCase();
const confirmation=(process.env.CONFIRM_TEST_EMAIL||'').trim().toLowerCase();
const orderId=(process.argv[3]||'').trim();
if(projectId!=='baked-with-hope-preview'||
 !email||email!==confirmation||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||
 !/^TEST-SWEETCLUB-[A-Z0-9-]{6,80}$/.test(orderId)){
 console.error('Refusing cleanup: project, confirmed email or test order ID does not match.');
 process.exit(1);
}
initializeApp({credential:applicationDefault(),projectId});
(async()=>{
 const auth=getAuth();
 const user=await auth.getUserByEmail(email);
 if(user.disabled)throw new Error('Test account is disabled. No records changed.');
 // An admin account must never be used as a throwaway test customer.
 if(user.customClaims?.admin===true)throw new Error('Refusing to change an owner account.');
 const db=getFirestore();
 const profileRef=db.doc('profiles/'+user.uid);
 const orderRef=db.doc('orders/'+orderId);
 const ledgerRef=db.doc('punchLedger/order_'+orderId);
 await db.runTransaction(async tx=>{
  const [profileDoc,orderDoc,ledgerDoc]=await Promise.all([
   tx.get(profileRef),tx.get(orderRef),tx.get(ledgerRef)
  ]);
  if(!profileDoc.exists||!orderDoc.exists||!ledgerDoc.exists)
   throw new Error('One or more test records are missing; nothing was removed.');
  const p=profileDoc.data(),o=orderDoc.data(),l=ledgerDoc.data();
  if(p.uid!==user.uid||p.punches!==1||p.lifetimePunches!==1||p.rewardsEarned!==0)
   throw new Error('Profile is not exactly 1/10 with one lifetime punch and zero rewards. Refusing cleanup.');
  if(o.customerId!==user.uid||o.status!=='completed'||o.punchAwarded!==true||
     l.customerId!==user.uid||l.type!=='completed_order'||l.orderId!==orderId||l.delta!==1)
   throw new Error('Test order or punch ledger does not match this test customer. Refusing cleanup.');
  tx.delete(ledgerRef);
  tx.delete(orderRef);
  tx.update(profileRef,{punches:0,lifetimePunches:0,updatedAt:FieldValue.serverTimestamp()});
 });
 console.log('One QA test punch cleared. Test account remains active with 0/10; no other records were changed.');
})().catch(err=>{console.error('QA cleanup failed safely:',err.message);process.exitCode=1;});
