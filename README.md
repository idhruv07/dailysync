# DailySync

An office automation and task management web application built with React, Firebase, and TailwindCSS.

---

## 🚀 Live Deployment

| Property | Value |
|---|---|
| **Live URL** | https://dailysync-83ec7.web.app |
| **Backup URL** | https://dailysync-83ec7.firebaseapp.com |
| **Firebase Console** | https://console.firebase.google.com/project/dailysync-83ec7/overview |
| **Firebase Project ID** | `dailysync-83ec7` |
| **Hosting Account** | dhruv.bhardwaj1632@gmail.com |
| **Hosting Plan** | Firebase Spark (Free — 24/7 uptime) |

> The app is deployed on **Firebase Hosting** (free tier). It runs 24/7 on Firebase's global CDN even when the local machine is off. No Neon, Render, or PostgreSQL is used — the backend is entirely Firebase (Firestore + Firebase Auth + Firebase Functions).

---

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19 + Vite |
| **Styling** | TailwindCSS 3 |
| **Database** | Firebase Firestore (NoSQL) |
| **Auth** | Firebase Authentication |
| **Server Functions** | Firebase Cloud Functions |
| **Hosting** | Firebase Hosting (free) |
| **State Management** | Zustand |
| **Forms** | React Hook Form + Zod |
| **Charts** | Recharts |
| **PDF Export** | jsPDF + jsPDF-AutoTable |

---

## 🛠️ Local Development

### Prerequisites
- Node.js (v18+)
- Firebase CLI installed globally: `npm install -g firebase-tools`
- Logged into Firebase: `firebase login`

### Setup
```bash
# 1. Clone the repo
git clone <repo-url>
cd DailySync

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Fill in your Firebase credentials in .env

# 4. Start the dev server
npm run dev
```

The app will run at `http://localhost:5173`.

---

## 📦 Deploying to Production

Every time you make changes and want to push them live, run these **two commands**:

```bash
# Step 1: Build the production bundle
npm run build

# Step 2: Deploy to Firebase Hosting
firebase deploy --only hosting
```

That's it. The updated app will be live at https://dailysync-83ec7.web.app within seconds.

### Deploy Cloud Functions (if changed)
```bash
firebase deploy --only functions
```

### Deploy Everything at Once
```bash
firebase deploy
```

---

## 📁 Project Structure

```
/DailySync
  /src
    /assets         ← Static assets (images, icons)
    /components     ← Reusable React components
    /hooks          ← Custom React hooks
    /lib            ← Firebase config & utility libs
    /pages          ← Page-level components (Admin, User, etc.)
    /store          ← Zustand global state stores
    /utils          ← Helper functions
    App.jsx         ← Root app with routing
    main.jsx        ← React entry point
    index.css       ← Global styles
  /public           ← Static public files
  /functions        ← Firebase Cloud Functions (server-side logic)
  /dist             ← Production build output (auto-generated, do not edit)
  .env              ← Local environment variables (never commit this)
  .env.example      ← Template for required environment variables
  firebase.json     ← Firebase hosting + firestore config
  vite.config.js    ← Vite build configuration
  tailwind.config.js← TailwindCSS configuration
```

---

## 🔑 Environment Variables

Create a `.env` file in the root (copy from `.env.example`) with your Firebase project credentials:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

> ⚠️ Never commit `.env` or `serviceAccountKey.json` to version control. Both are listed in `.gitignore`.

---

## 📋 Available Scripts

| Script | Command | Description |
|---|---|---|
| Dev server | `npm run dev` | Start local development at localhost:5173 |
| Build | `npm run build` | Build optimized production bundle to /dist |
| Preview | `npm run preview` | Preview production build locally |
| Lint | `npm run lint` | Run ESLint checks |
| Deploy hosting | `firebase deploy --only hosting` | Push /dist to Firebase Hosting |
| Deploy functions | `firebase deploy --only functions` | Deploy Cloud Functions |
| Deploy all | `firebase deploy` | Deploy everything |

---

## ⚠️ Important Notes for AI Assistants

- **Do NOT suggest PostgreSQL, SQLite, Neon, or Render** — this project uses Firebase exclusively.
- **Do NOT suggest Node.js/Express server setup** — backend logic lives in `/functions` as Firebase Cloud Functions.
- **The database is Firestore (NoSQL)** — not relational. Use collections and documents, not tables and rows.
- **Styling uses TailwindCSS** — not vanilla CSS. The user has explicitly approved Tailwind for this project.
- **All environment variables are prefixed with `VITE_`** — required for Vite to expose them to the browser.
- **Deployment = `npm run build` + `firebase deploy --only hosting`** — no Docker, no CI/CD pipeline needed.
