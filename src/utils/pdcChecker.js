// src/utils/pdcChecker.js
import { isToday, isPast } from "date-fns";
import { doc, updateDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";

/**
 * Convert a Firestore Timestamp or Date to a JS Date safely.
 * @param {import('firebase/firestore').Timestamp|Date|string|null} val
 * @returns {Date|null}
 */
function toDate(val) {
  if (!val) return null;
  if (val.toDate) return val.toDate(); // Firestore Timestamp
  if (val instanceof Date) return val;
  return new Date(val);
}

/**
 * Check if a PDC date is due today.
 * @param {string|Date|import('firebase/firestore').Timestamp} pdcDateVal
 * @returns {boolean}
 */
export function isPdcDueToday(pdcDateVal) {
  const date = toDate(pdcDateVal);
  if (!date) return false;
  return isToday(date);
}

/**
 * Check if a PDC date is overdue (past and not today).
 * @param {string|Date|import('firebase/firestore').Timestamp} pdcDateVal
 * @returns {boolean}
 */
export function isPdcOverdue(pdcDateVal) {
  const date = toDate(pdcDateVal);
  if (!date) return false;
  return isPast(date) && !isToday(date);
}

/**
 * Get the PDC status label for a task.
 * @param {string|Date} pdcDateVal
 * @param {boolean} completed
 * @returns {"completed"|"due-today"|"overdue"|"upcoming"}
 */
export function getPdcStatus(pdcDateVal, completed = false) {
  if (completed) return "completed";
  if (!pdcDateVal) return "upcoming";
  if (isPdcDueToday(pdcDateVal)) return "due-today";
  if (isPdcOverdue(pdcDateVal)) return "overdue";
  return "upcoming";
}

/**
 * Check if a task's PDC needs user attention:
 *  - PDC date is today
 *  - pdcChecked is false
 *  - status is not "Done"
 *
 * @param {object} task — Firestore task doc
 * @returns {boolean}
 */
export function isPDCDue(task) {
  if (!task || !task.pdc) return false;
  if (task.pdcChecked === true) return false;
  if (task.status === "Done") return false;
  return isPdcDueToday(task.pdc);
}

/**
 * Mark a task as PDC missed:
 *  - Sets pdcMissed: true
 *  - Sets status: "Delayed"
 *  - Updates timestamp
 *
 * @param {string} taskId
 * @returns {Promise<void>}
 */
export async function markPDCMissed(taskId) {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured.");
  const ref = doc(db, "tasks", taskId);
  await updateDoc(ref, {
    pdcMissed: true,
    status: "Delayed",
    updatedAt: serverTimestamp(),
  });
}

/**
 * Mark PDC as checked + task done.
 * @param {string} taskId
 * @returns {Promise<void>}
 */
export async function markPDCDone(taskId) {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured.");
  const ref = doc(db, "tasks", taskId);
  await updateDoc(ref, {
    pdcChecked: true,
    status: "Done",
    completionPercent: 100,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Extend a task's PDC to a new date.
 * @param {string} taskId
 * @param {Date} newDate
 * @returns {Promise<void>}
 */
export async function extendPDC(taskId, newDate) {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured.");
  const ref = doc(db, "tasks", taskId);
  await updateDoc(ref, {
    pdc: Timestamp.fromDate(newDate),
    pdcChecked: true,       // current PDC check is resolved
    pdcMissed: false,       // reset missed flag for the new PDC
    updatedAt: serverTimestamp(),
  });
}

/**
 * Save a delay reason to task remarks.
 * @param {string} taskId
 * @param {string} reason
 * @returns {Promise<void>}
 */
export async function saveDelayReason(taskId, reason) {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured.");
  const ref = doc(db, "tasks", taskId);
  await updateDoc(ref, {
    remarks: reason,
    updatedAt: serverTimestamp(),
  });
}
