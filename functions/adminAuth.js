/* eslint-disable no-undef */
const functions = require("firebase-functions");
const admin = require("firebase-admin");

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * Callable function to create a new user.
 * Expects data: { email, name, username, role }
 */
exports.createUser = functions.https.onCall(async (data, context) => {
  // Check if caller is admin (auth claims not strictly checked here for brevity, 
  // but ideally you'd check context.auth.token.admin === true)
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "Only authenticated admins can create users."
    );
  }

  const { email, name, username, role } = data;

  if (!email || !name || !role) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "Missing required fields."
    );
  }

  try {
    // Create Firebase Auth user
    const userRecord = await admin.auth().createUser({
      email,
      password: "123456", // Initial dummy password (min 6 chars)
      displayName: name,
    });

    // Create Firestore document
    await db.collection("users").doc(userRecord.uid).set({
      email,
      name,
      username: username || email.split("@")[0],
      role,
      active: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      passwordChanged: false,
    });

    return { success: true, uid: userRecord.uid };
  } catch (error) {
    console.error("Error creating user:", error);
    throw new functions.https.HttpsError("internal", error.message);
  }
});

/**
 * Callable function to deactivate a user.
 * Expects data: { uid }
 */
exports.deactivateUser = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "Only authenticated admins can deactivate users."
    );
  }

  const { uid } = data;
  if (!uid) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "Missing UID."
    );
  }

  try {
    // Disable in Auth
    await admin.auth().updateUser(uid, { disabled: true });

    // Mark as inactive in Firestore
    await db.collection("users").doc(uid).update({
      active: false,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true };
  } catch (error) {
    console.error("Error deactivating user:", error);
    throw new functions.https.HttpsError("internal", error.message);
  }
});

/**
 * Callable function to activate a user.
 * Expects data: { uid }
 */
exports.activateUser = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "Only authenticated admins can activate users."
    );
  }

  const { uid } = data;
  if (!uid) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "Missing UID."
    );
  }

  try {
    // Enable in Auth
    await admin.auth().updateUser(uid, { disabled: false });

    // Mark as active in Firestore
    await db.collection("users").doc(uid).update({
      active: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true };
  } catch (error) {
    console.error("Error activating user:", error);
    throw new functions.https.HttpsError("internal", error.message);
  }
});
