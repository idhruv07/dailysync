// scripts/seed.js
//
// Creates 12 team users in Firebase Auth + Firestore.
// Run: node scripts/seed.js
//
// Prerequisites:
//   1. npm install firebase-admin
//   2. Place your Firebase Admin service account key at:
//      ./serviceAccountKey.json  (gitignored)
//   3. Set FIREBASE_PROJECT_ID env var or edit the config below.

/* eslint-disable no-undef */
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Config ─────────────────────────────────────────────────
const serviceAccountPath = resolve(__dirname, "../serviceAccountKey.json");
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, "utf8"));

const app = initializeApp({
  credential: cert(serviceAccount),
});

const authAdmin = getAuth(app);
const dbAdmin = getFirestore(app);

// ── User data ──────────────────────────────────────────────
const DEFAULT_PASSWORD = "123456";

const users = [
  { name: "Chandru Shekhar M", role: "user" },
  { name: "Md. Khaja Mohiuddin", role: "user" },
  { name: "D. Anudeepthi", role: "user" },
  { name: "M. Raghu Naik", role: "user" },
  { name: "A. Anitha", role: "user" },
  { name: "Mirza Munawar Ali Baig", role: "user" },
  { name: "Atif Jalal", role: "user" },
  { name: "Aakil Hussain", role: "user" },
  { name: "Shashi Kumar", role: "user" },
  { name: "Teja Kattta", role: "user" },
  { name: "Ruthik Reddy", role: "user" },
  { name: "Mahindra", role: "user" },
  { name: "Siva", role: "admin" },
  { name: "Sivaworks", role: "user" },
];

/**
 * Generate an email from a full name:
 *   "Chandru Shekhar M" → "chandru.shekhar@dailysync.local"
 * Takes first two name parts, lowercased, dot-separated.
 */
function nameToEmail(name) {
  const parts = name
    .replace(/[^a-zA-Z\s]/g, "")
    .trim()
    .split(/\s+/)
    .map((p) => p.toLowerCase());
  const slug = parts.length >= 2 ? `${parts[0]}.${parts[1]}` : parts[0];
  return `${slug}@dailysync.local`;
}

/**
 * Generate a username from a full name:
 *   "Chandru Shekhar M" → "chandru.shekhar"
 */
function nameToUsername(name) {
  const parts = name
    .replace(/[^a-zA-Z\s]/g, "")
    .trim()
    .split(/\s+/)
    .map((p) => p.toLowerCase());
  return parts.length >= 2 ? `${parts[0]}.${parts[1]}` : parts[0];
}

// ── Seed ───────────────────────────────────────────────────
async function seed() {
  console.log("🌱  Starting DailySync user seed…\n");

  for (const userData of users) {
    const email = nameToEmail(userData.name);
    const username = nameToUsername(userData.name);

    try {
      // Create Firebase Auth user
      const userRecord = await authAdmin.createUser({
        email,
        password: DEFAULT_PASSWORD,
        displayName: userData.name,
      });

      // Create Firestore user doc keyed by UID
      await dbAdmin.doc(`users/${userRecord.uid}`).set({
        name: userData.name,
        email,
        username,
        role: userData.role,
        active: true,
        passwordChanged: false,
        createdAt: FieldValue.serverTimestamp(),
      });

      console.log(
        `  ✅  ${userData.name} (${email}) — ${userData.role} — uid: ${userRecord.uid}`
      );
    } catch (err) {
      if (err.code === "auth/email-already-exists") {
        console.log(`  ⚠️  ${userData.name} (${email}) — already exists, skipping`);
      } else {
        console.error(`  ❌  ${userData.name} — ${err.message}`);
      }
    }
  }

  console.log("\n🎉  Seed complete.");
  process.exit(0);
}

seed();
