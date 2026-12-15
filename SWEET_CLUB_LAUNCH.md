# Sweet Club — safe launch checklist

This repository contains the Baked with Hope Sweet Club customer portal and the
Firebase backend. The public checkout remains managed by Google Apps Script.

## Current rollout state — public signup switched on December 15, 2026

The public member portal on `orders.html` is enabled in
`sweet-club-config.js` (`enabled: true`, `loginEnabled: true`).
New members can register and verify email, existing members can sign in,
and staff with Firebase `admin` permission may manually credit completed orders.

Verified before launch:
- Owner can sign in and search a customer.
- Existing verified member sees the 0/10 punch card.
- Manual test order credited a punch, and the customer saw 1/10.
- The test order/punch was removed safely and the card returned to 0/10.
- Eight automated reward-logic tests and five Firestore security rules tests passed.

Still requiring a supervised, post-launch QA check:
- The complete customer-created signup → verification → initial profile flow.
- Email password-reset delivery and use.
- Real 10th-punch issuance, reward display, owner redemption and retry behavior.

No order is auto-credited: an owner verifies a completed bakery order and
awards its one punch. A free reward is not an automatic pickup order.

## Prerequisites

- Access to the Firebase project **baked-with-hope-preview** as the legitimate owner.
- A Firebase **Blaze** plan/billing account for the Cloud Functions backend.
  Configure Google Cloud budget alerts.
- Node.js 22 and an up-to-date Firebase CLI.
- Owner approval of the policy: **one punch per verified completed order**;
  ten punches yield one free **Signature Pack (four mini cakes)**. Paper-card
  transfer is an owner-reviewed, one-time action.

## 1. Deploy the protected backend

Open a trusted terminal in this GitHub repository root:

```bash
npm install --global firebase-tools
firebase login
npm --prefix functions ci
npm --prefix functions test
npm --prefix functions run lint
firebase deploy --project baked-with-hope-preview --only firestore:rules,functions
```

Firestore rules prevent customer-side edits to punch balances, reward records,
and the ledger. The callable Cloud Functions use a Firebase **admin** custom
claim for order completion, transfers, reward redemption, and customer search.

Make sure the default Firestore database exists in the Firebase Console.
For local Firestore security rule tests run:

```bash
cd functions
npm run test:rules
```

If deployment fails, **do not** turn on Sweet Club registration.

## 2. Configure sign-in and email links

In the Firebase Console > Authentication:

1. Enable **Email/Password** sign-in if it is not already enabled.
2. Under Settings > Authorized domains, allow **bakedwithhope.com**
   (and `www.bakedwithhope.com` if that hostname actually serves the site).
   The `authorizedDomains` metadata in firebase.json is not proof that the
   setting was applied; verify it in the console.
3. Confirm Email Verification and Password Reset email templates.
4. Test that verification/reset links return to
   `https://bakedwithhope.com/orders.html#sweetClub`.

Do not share or commit service-account credentials or passwords.

## 3. Grant Sweet Club owner permission securely

Choose the owner who will maintain the rewards program. Their Firebase
Authentication account must exist, must not be disabled, and the email must
be **verified**. Other bakery owners can be authorized later by repeating
this step for each verified account.

Only a trusted administrator with Firebase Authentication user-management
permission may execute this one-time script. Never expose service account keys
or privileged credentials to the website or GitHub.

From a trusted Google Cloud Shell or other securely authenticated admin
environment, clone or check out this repository, then run:

```bash
cd bakedwithhope-preview/functions
npm ci --omit=dev
GOOGLE_CLOUD_PROJECT=baked-with-hope-preview \
CONFIRM_OWNER_EMAIL="YOUR_VERIFIED_OWNER_EMAIL" \
node scripts/set-owner-claim.js "YOUR_VERIFIED_OWNER_EMAIL"
```

Replace the placeholder **in both places** with the exact verified Firebase
Authentication account email. The two values must match; the script also
refuses a wrong project, unverified account, or disabled account. It preserves
existing custom claims and grants the `admin: true` claim only in the
Firebase project `baked-with-hope-preview`.

Google Cloud Shell has its own Google Cloud credentials and should only be used
when the active identity is authorized to manage Firebase Authentication users.
When running locally, standard `gcloud auth application-default login`
credentials can be rejected by Firebase Authentication; use a supported
trusted admin credential/impersonation flow rather than downloading long-lived
service-account JSON keys.

The code in GitHub **does not** set owner claims by itself. Successfully
executing the script is required. After the script succeeds, sign out of the
Sweet Club owner website and sign in again to refresh the ID token.

## 4. Test the actual rewards flow before exposing signup

Use test customers and separate, unique test order IDs. Confirm:

- A new **verified** member starts at 0/10; email verification is mandatory.
- An unverified or logged-out customer cannot read or change reward records.
- An authorized owner sees a customer by exact email in the protected owner interface.
- One completed order gives **one** punch; retrying its ID does not double-credit.
- At 10 punches, the card returns to 0/10 and **one free Signature Pack reward**
  appears. A 12th lifetime punch means 2/10 on the next card.
- Transferring paper-card punches keeps the correct carryover; a retry with the
  same transfer ID never gives extra punches.
- Only an authorized owner can mark rewards redeemed; a second redemption does not duplicate.
- Try accessing another customer's Firestore records as a normal customer:
  access must be denied.

Owner punch award is **manual for now**. The bakery owner must confirm a completed order in
the Orders spreadsheet or confirmation email before crediting it through the
owner tool. Sending an order from checkout or merely marking it paid does not
automatically grant a punch. The owner tool does not schedule the free pickup.

## 5. Live launch and rollback controls

The website feature switch is now `enabled: true`. The initial launch is
published through GitHub Pages from the website repo. Follow the deployment
status in GitHub Actions and test the actual custom domain before announcing
it broadly.

Owners should validate a fresh signup, verification email, password reset,
new 0/10 balance, and one legitimate verified order on the site. The
10-punch/redeem flow is currently unit-tested but not yet confirmed end-to-end
with a real member and owner.

For signup problems, edit `sweet-club-config.js` and set
`enabled: false` while keeping `loginEnabled: true`; that preserves
existing-member login and hides new registration. For an emergency requiring
all member access to be disabled through the storefront, set both flags false.
Changing the frontend flags does **not** remove Firebase users or revoke
privileged owner backend permissions.

## Architecture

- `orders.html` → `sweet-club-loader.js` (feature switch)
- `rewards-preview.js` → Firebase Auth / Firestore (customer portal)
- `sweet-club-owner.html` → Firebase Auth / protected callable Functions (staff)
- `functions/index.js` + `functions/loyalty.js` → trusted reward transactions
- `firestore.rules` → customer isolation and read-only punch balances
- `functions/scripts/set-owner-claim.js` → one-time private owner setup

The Firebase project ID currently includes the word "preview", but it is the
configured project for the existing storefront. Confirm this is the intended
production customer-data project before accepting real member registrations.
