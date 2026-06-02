/* eslint-disable no-undef */
// scripts/createAdmins.js
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Initialize Firebase Admin
const serviceAccountPath = resolve(__dirname, "../serviceAccountKey.json");
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, "utf8"));

const app = initializeApp({
  credential: cert(serviceAccount),
});

const authAdmin = getAuth(app);
const dbAdmin = getFirestore(app);

const DEFAULT_PASSWORD = "123456";

// Users from the list
const newAdmins = [
  { name: "Binu S Nair", designation: "SAO" },
  { name: "C S Chakravarthy", designation: "SAO" },
  { name: "Santosh Chandran", designation: "SAO" },
  { name: "K. Ramadevi", designation: "SAO" },
  { name: "V. Naga Prasad", designation: "SAO" },
  { name: "R. Raveendra Prasad", designation: "SAO" },
  { name: "V Udaya Kiran", designation: "SAO" },
  { name: "N. Ramachandran", designation: "SAO" },
  { name: "Partha Ghosh", designation: "SAO" },
  { name: "T Vanaja", designation: "SAO" },
  { name: "Subhendu De", designation: "SAO" },
  { name: "S Vijaya Bhaskar Rao", designation: "AAO" },
  { name: "A Deepak", designation: "AAO" },
  { name: "Dhruv Bhardwaj", designation: "AAO" },
  { name: "KVN Prasad", designation: "AAO" },
  { name: "P Amarnath Reddy", designation: "AAO" },
  { name: "Amber Murtuza Ansari", designation: "AAO" },
  { name: "K Naveen Kumar", designation: "AAO" },
];

function nameToEmail(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ".")
    .split(".")
    .filter(Boolean)
    .join(".");
  return `${slug}@dailysync.local`;
}

function nameToUsername(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ".")
    .split(".")
    .filter(Boolean)
    .join(".");
}

async function run() {
  console.log("🚀 Starting administrator user registration...\n");
  const results = [];

  for (const admin of newAdmins) {
    const email = nameToEmail(admin.name);
    const username = nameToUsername(admin.name);

    try {
      // Create Firebase Auth user
      const userRecord = await authAdmin.createUser({
        email,
        password: DEFAULT_PASSWORD,
        displayName: admin.name,
      });

      // Create Firestore user document with admin privileges and designation
      await dbAdmin.doc(`users/${userRecord.uid}`).set({
        name: admin.name,
        email,
        username,
        role: "admin", // Admin privilege
        designation: admin.designation,
        active: true,
        passwordChanged: false,
        createdAt: FieldValue.serverTimestamp(),
      });

      console.log(`✅ Created: ${admin.name} (${email})`);
      results.push({
        name: admin.name,
        designation: admin.designation,
        email,
        username,
        password: DEFAULT_PASSWORD,
        status: "Successfully Created",
      });
    } catch (err) {
      if (err.code === "auth/email-already-exists") {
        console.log(`⚠️ Already Exists: ${admin.name} (${email}) - Updating role to admin`);
        
        try {
          // Get the user by email to fetch uid
          const existingUser = await authAdmin.getUserByEmail(email);
          
          // Update role in Firestore to admin
          await dbAdmin.doc(`users/${existingUser.uid}`).set({
            name: admin.name,
            email,
            username,
            role: "admin",
            designation: admin.designation,
            active: true,
            passwordChanged: false,
            createdAt: FieldValue.serverTimestamp(),
          }, { merge: true });

          results.push({
            name: admin.name,
            designation: admin.designation,
            email,
            username,
            password: DEFAULT_PASSWORD,
            status: "Updated (Existing user promoted to admin)",
          });
        } catch (updateErr) {
          console.error(`❌ Failed to update existing user: ${admin.name} - ${updateErr.message}`);
        }
      } else {
        console.error(`❌ Failed: ${admin.name} - ${err.message}`);
        results.push({
          name: admin.name,
          designation: admin.designation,
          email,
          username,
          password: DEFAULT_PASSWORD,
          status: `Failed: ${err.message}`,
        });
      }
    }
  }

  // Generate markdown report file
  const reportPath = resolve(__dirname, "../admin_logins.md");
  let reportContent = `# 🔑 DailySync Admin Logins Reference

This file contains the credentials for the newly registered administration users. All users listed below have been granted **admin** privileges.

| Full Name | Designation | Email / Login Username | Username | Password | Creation Status |
|---|---|---|---|---|---|
`;

  results.forEach((r) => {
    reportContent += `| ${r.name} | ${r.designation} | \`${r.email}\` | \`${r.username}\` | \`${r.password}\` | ${r.status} |\n`;
  });

  reportContent += `\n\n> ⚠️ **Security Warning:** Please distribute these credentials safely and ensure users change their default passwords upon their first login.`;

  writeFileSync(reportPath, reportContent, "utf8");
  console.log(`\n🎉 Completed registration. Admin details saved to: ${reportPath}`);
  process.exit(0);
}

run();
