# OurPharma — Vercel Deployment & Firebase Production Guide

This guide walks you through deploying a single independent **OurPharma** pharmacy website and owner dashboard to **Vercel** with permanent **Firebase** cloud persistence (Firestore, Authentication, and Storage).

> **Zero Local Storage Guarantee:** All pharmacy details, drug licences, pharmacist profiles, medicine inventory, audit logs, and uploaded files are stored exclusively in Firebase. Redeploying on Vercel **never** wipes, resets, or overwrites live store data.

---

## 1. Export or Push Code to GitHub

1. Create a **private GitHub repository** for the pharmacy client (for example, `client-pharmacy-web`).
2. Push this project to the `main` branch (or sync using GitHub export).
3. Confirm `.env` files with real credentials are **never** committed (`.env.example` contains placeholders only).
4. Optional for separate client projects: remove or replace `firebase-applet-config.json` once you configure `VITE_FIREBASE_*` variables on Vercel.

---

## 2. Create & Configure Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project (or select your existing client project).
2. Add a **Web App** (`</>` icon) inside **Project settings → General → Your apps**.
3. Copy the Web App config values:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `storageBucket`
   - `messagingSenderId`
   - `appId`

---

## 3. Enable Firebase Authentication

1. Open **Build → Authentication → Get started**.
2. Under **Sign-in method**, enable **Google**.
3. Under **Settings → Authorized domains**, add:
   - `localhost` (already present for local checks)
   - Your Vercel production domain (e.g., `your-pharmacy.vercel.app`)
   - Your custom client domain (e.g., `www.yourpharmacy.in`)

---

## 4. Create Cloud Firestore Database

1. Open **Build → Firestore Database → Create database**.
2. Choose **Production mode** and select a nearby region (for Uttar Pradesh pharmacies, `asia-south1` Mumbai is recommended).
3. Note the Database ID:
   - Default database uses `(default)`
   - Named database uses its exact ID (e.g., `ai-studio-...`)

---

## 5. Enable Firebase Storage

1. Open **Build → Storage → Get started**.
2. Select the same region (`asia-south1`) and create the bucket.
3. Storage stores:
   - Public pharmacy logo & pharmacist photo under `store/public/*`
   - Private drug licence scans under `store/licences/*`

---

## 6. Deploy Firestore & Storage Security Rules

Before opening the dashboard in production, update the bootstrapped admin email in `firestore.rules` (line 48) to the pharmacy owner's verified Google email (or add their UID document in `/storeAdmins/{uid}`):

```text
function isStoreAdmin() {
  return isVerifiedUser() && (
    request.auth.token.email == 'owner@yourpharmacy.in' ||
    exists(/databases/$(database)/documents/storeAdmins/$(request.auth.uid))
  );
}
```

Do the same inside `storage.rules` if it references an admin email.

Deploy rules using the Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase use <YOUR_FIREBASE_PROJECT_ID>
firebase deploy --only firestore:rules,storage:rules
```

*(Alternatively, paste the contents of `firestore.rules` and `storage.rules` directly into the **Rules** tab of Firestore Database and Storage in the Firebase Console and click **Publish**.)*

---

## 7. Required Vercel Environment Variables

In **Vercel → Project Settings → Environment Variables**, add the following keys (for **Production**, **Preview**, and **Development**):

| Variable | Example / Description |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase Web App `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `<project-id>.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `<project-id>` |
| `VITE_FIREBASE_DATABASE_ID` | `(default)` or your named Firestore database ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | `<project-id>.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Web App `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | Firebase Web App `appId` |
| `VITE_ADMIN_EMAIL` | Pharmacy owner's verified Google login email |
| `VITE_STORE_NAME` | Pharmacy display name (e.g., `OurPharma`) |
| `VITE_STORE_DOMAIN` | Public domain without `https://` (e.g., `ourpharmacy.in`) |
| `VITE_PHARMACY_TYPE` | `retail` or `hospital` |
| `VITE_DEMO_MODE` | `true` for live sales demos, **`false`** for real client sites |

> **Client-side variables only:** Never add private Firebase Admin SDK service-account keys or secrets with a `VITE_` prefix.

---

## 8. Import & Build Settings on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
2. Verify the detected settings match:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
3. `vercel.json` is already included in the repository root and configures:
   - SPA routing rewrite (so `?view=login`, `?view=admin`, and deep links always resolve cleanly)
   - Immutable long-term caching headers for hashed `/assets/*` bundles
   - Security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`)
4. Click **Deploy**.

---

## 9. First-Time Production Setup

1. Open your deployed Vercel URL (e.g., `https://your-pharmacy.vercel.app`).
2. Scroll to the footer and click **Owner Login** (or visit `/?view=login`).
3. Sign in with the Google account matching `VITE_ADMIN_EMAIL` and `firestore.rules`.
4. **For a Sales Demo Deployment:**
   - Leave `VITE_DEMO_MODE=true`.
   - Inside **Dashboard → Overview → Demonstration Controls**, click **Reset Retail Demo** (or **Load Hospital Demo**).
   - This idempotently writes the sample Lucknow pharmacy dataset using fixed document IDs (`demo-lic-01`, `demo-ph-01`, `demo-inv-01`…`demo-inv-28`) so repeated resets never create duplicates.
5. **For a Paying Client Store:**
   - Set `VITE_DEMO_MODE=false` in Vercel and redeploy.
   - Click **Clear Demo** in the dashboard to wipe sample placeholders and switch the site to draft mode.
   - Fill in real Store Details, Drug Licences, Registered Pharmacist (mark as Verified & Published), Medicines (manual or CSV/Excel upload), and Billing Counter QR.
   - Click **Publish** to make the website live to customers.

---

## 10. Verify Data Survives Redeployment

Run this quick verification check after deploying:

1. Log in as the owner and edit a medicine status (e.g., toggle one item to **Unavailable**) or update the store tagline.
2. Refresh the public website in an incognito window — confirm the change appears immediately from Firestore.
3. Trigger a fresh **Redeploy** in **Vercel → Deployments → ⋯ → Redeploy**.
4. After the new build goes live, reopen the public site and owner dashboard — confirm the updated medicine status and tagline remain intact.

Because the app **never** auto-seeds on load and **never** stores business records in browser storage or local JSON files, every edit stays permanently in Firebase across deployments and devices.

---

## 11. Custom Domain (Optional)

1. In **Vercel → Project Settings → Domains**, add the pharmacy's domain (e.g., `www.yourpharmacy.in`).
2. Add the DNS records shown by Vercel at your domain registrar.
3. Add the same domain under **Firebase Console → Authentication → Settings → Authorized domains**.
4. Update `VITE_STORE_DOMAIN` on Vercel and generate the new **Billing Counter QR** standee from the admin dashboard.

---

## 12. Firestore Backup & Restore

Enable scheduled or manual backups in Google Cloud / Firebase (Blaze plan required for managed exports):

**Manual Export (Backup):**

```bash
gcloud firestore export gs://<YOUR_BACKUP_BUCKET>/ourpharma-$(date +%Y-%m-%d) \
  --project=<YOUR_FIREBASE_PROJECT_ID>
```

**Restore from Backup:**

```bash
gcloud firestore import gs://<YOUR_BACKUP_BUCKET>/ourpharma-YYYY-MM-DD \
  --project=<YOUR_FIREBASE_PROJECT_ID>
```

For quick spreadsheet backups of medicine inventory on any plan, use the **Export** workflow or export collections from the Firebase Console / Admin SDK script as part of monthly maintenance.
