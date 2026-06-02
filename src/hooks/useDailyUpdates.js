// src/hooks/useDailyUpdates.js
import { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  serverTimestamp,
  Timestamp,
  limit,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { startOfDay, endOfDay } from "date-fns";

/**
 * Submit (or overwrite) a daily update for a given task + date.
 * Uses a deterministic doc ID: `{userId}_{taskId}_{YYYY-MM-DD}` to prevent duplicates.
 *
 * @param {object} updateData — { taskId, userId, yesterdayWork, todayPlan, blockers, hoursSpent }
 * @returns {Promise<string>} — the update doc ID
 */
export async function submitDailyUpdate(updateData) {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured.");

  const today = new Date();
  const dateStr = today.toISOString().split("T")[0]; // YYYY-MM-DD
  const docId = `${updateData.userId}_${updateData.taskId}_${dateStr}`;

  const ref = doc(db, "dailyUpdates", docId);
  await setDoc(ref, {
    ...updateData,
    date: Timestamp.fromDate(startOfDay(today)),
    submittedAt: serverTimestamp(),
  });

  return docId;
}

/**
 * Real-time listener for today's daily update for a specific user + task.
 *
 * @param {string|null} userId
 * @param {string|null} taskId
 * @returns {{ update, loading }}
 */
export function useTodayUpdate(userId, taskId) {
  const [update, setUpdate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || !taskId || !isFirebaseConfigured) {
      const t = setTimeout(() => {
        setUpdate(null);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    const today = new Date();
    const dayStart = Timestamp.fromDate(startOfDay(today));
    const dayEnd = Timestamp.fromDate(endOfDay(today));

    const q = query(
      collection(db, "dailyUpdates"),
      where("userId", "==", userId),
      where("taskId", "==", taskId),
      where("date", ">=", dayStart),
      where("date", "<=", dayEnd)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const d = snapshot.docs[0];
          setUpdate({ id: d.id, ...d.data() });
        } else {
          setUpdate(null);
        }
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsubscribe();
  }, [userId, taskId]);

  return { update, loading };
}

/**
 * Real-time listener for ALL of a user's daily updates today (across all tasks).
 *
 * @param {string|null} userId
 * @returns {{ updates, loading }}
 */
export function useTodayUpdates(userId) {
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || !isFirebaseConfigured) {
      const t = setTimeout(() => {
        setUpdates([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    const today = new Date();
    const dayStart = Timestamp.fromDate(startOfDay(today));
    const dayEnd = Timestamp.fromDate(endOfDay(today));

    const q = query(
      collection(db, "dailyUpdates"),
      where("userId", "==", userId),
      where("date", ">=", dayStart),
      where("date", "<=", dayEnd),
      orderBy("date", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setUpdates(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsubscribe();
  }, [userId]);

  return { updates, loading };
}

/**
 * Real-time listener for ALL today's updates (across all users) — admin only.
 * @returns {{ updates, loading }}
 */
export function useAllTodayUpdates() {
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const t = setTimeout(() => {
        setUpdates([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    const today = new Date();
    const dayStart = Timestamp.fromDate(startOfDay(today));
    const dayEnd = Timestamp.fromDate(endOfDay(today));

    const q = query(
      collection(db, "dailyUpdates"),
      where("date", ">=", dayStart),
      where("date", "<=", dayEnd),
      orderBy("date", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setUpdates(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsubscribe();
  }, []);

  return { updates, loading };
}

/**
 * Real-time listener for the last N updates (across all users) — admin only.
 * @param {number} limitNum
 * @returns {{ recentUpdates, loading }}
 */
export function useAllRecentUpdates(limitNum = 10) {
  const [recentUpdates, setRecentUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const t = setTimeout(() => {
        setRecentUpdates([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    const q = query(
      collection(db, "dailyUpdates"),
      orderBy("submittedAt", "desc"),
      limit(limitNum)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setRecentUpdates(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsubscribe();
  }, [limitNum]);

  return { recentUpdates, loading };
}

/**
 * Real-time listener for updates in the last 14 days (across all users).
 * Used to calculate 10-day rolling missing updates.
 * @returns {{ recentDaysUpdates, loading }}
 */
export function useUpdatesLast14Days() {
  const [recentDaysUpdates, setRecentDaysUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const t = setTimeout(() => {
        setRecentDaysUpdates([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    const today = new Date();
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(today.getDate() - 14);
    
    const dayStart = Timestamp.fromDate(startOfDay(fourteenDaysAgo));

    const q = query(
      collection(db, "dailyUpdates"),
      where("date", ">=", dayStart),
      orderBy("date", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setRecentDaysUpdates(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsubscribe();
  }, []);

  return { recentDaysUpdates, loading };
}
