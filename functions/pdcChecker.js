/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

// Note: Replace with actual Admin UID in a real environment
const ADMIN_UID = "ADMIN_UID_PLACEHOLDER"; 

/**
 * Runs daily at 8:00 AM IST
 * Checks for tasks due today and notifies the user.
 */
exports.checkPDC = functions.pubsub
  .schedule("0 8 * * *")
  .timeZone("Asia/Kolkata")
  .onRun(async (context) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    try {
      const tasksSnapshot = await db.collection("tasks")
        .where("status", "!=", "Done")
        .get();

      const batch = db.batch();
      let count = 0;

      tasksSnapshot.forEach((doc) => {
        const task = doc.data();
        if (!task.pdc || task.pdcChecked) return;

        const pdcDate = task.pdc.toDate();
        // Check if PDC falls within today
        if (pdcDate >= today && pdcDate <= endOfDay) {
          // 1. Set pdcDueToday = true
          batch.update(doc.ref, { pdcDueToday: true });

          // 2. Write a notification doc
          const notifRef = db.collection(`notifications/${task.userId}/items`).doc();
          batch.set(notifRef, {
            type: "pdc_due",
            taskId: doc.id,
            taskTitle: task.title,
            message: `Your task '${task.title}' was due today. Is it complete?`,
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          
          count++;
        }
      });

      if (count > 0) {
        await batch.commit();
        console.log(`PDC Check completed. Notified ${count} tasks.`);
      }
    } catch (error) {
      console.error("Error in checkPDC:", error);
    }
  });

/**
 * Triggered when a task document is updated.
 * Notifies admin if a task becomes pdcMissed (e.g., status changed to "Delayed" and missed).
 */
exports.onTaskUpdated = functions.firestore
  .document("tasks/{taskId}")
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // If task was marked as Delayed or pdcMissed flag was set
    if (after.status === "Delayed" && before.status !== "Delayed") {
      const notifRef = db.collection(`notifications/${ADMIN_UID}/items`).doc();
      await notifRef.set({
        type: "pdc_missed",
        taskId: context.params.taskId,
        taskTitle: after.title,
        message: `Task '${after.title}' by ${after.userName || 'User'} has missed its PDC.`,
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
  });

/**
 * Runs daily at 6:00 PM IST
 * Checks for users who haven't submitted a daily update today.
 */
exports.checkDailyUpdates = functions.pubsub
  .schedule("0 18 * * *")
  .timeZone("Asia/Kolkata")
  .onRun(async (context) => {
    const todayStr = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    try {
      const usersSnapshot = await db.collection("users").where("active", "==", true).get();
      const updatesSnapshot = await db.collection("dailyUpdates")
        .where("date", "==", todayStr)
        .get();

      const usersWithUpdates = new Set(
        updatesSnapshot.docs.map(doc => doc.data().userId)
      );

      const batch = db.batch();
      let count = 0;

      usersSnapshot.forEach(userDoc => {
        const userId = userDoc.id;
        const user = userDoc.data();
        // Skip admins if they don't submit daily updates
        if (user.role === "admin") return;

        if (!usersWithUpdates.has(userId)) {
          // Write notification to Admin
          const adminNotifRef = db.collection(`notifications/${ADMIN_UID}/items`).doc();
          batch.set(adminNotifRef, {
            type: "missing_update",
            userId: userId,
            userName: user.name || "User",
            message: `${user.name || 'User'} has not submitted their daily update for today.`,
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          // Optionally write notification to the user
          const userNotifRef = db.collection(`notifications/${userId}/items`).doc();
          batch.set(userNotifRef, {
            type: "missing_update_reminder",
            message: `Reminder: Please submit your daily update for today.`,
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          count++;
        }
      });

      if (count > 0) {
        await batch.commit();
        console.log(`Daily Update Check completed. Found ${count} missing updates.`);
      }
    } catch (error) {
      console.error("Error in checkDailyUpdates:", error);
    }
  });
