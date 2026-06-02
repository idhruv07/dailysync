// src/hooks/useTasks.js
import { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";

/**
 * Real-time listener for the current user's tasks.
 * @param {string|null} userId
 * @returns {{ tasks, loading, error }}
 */
export function useMyTasks(userId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userId || !isFirebaseConfigured) {
      const t = setTimeout(() => {
        setTasks([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    setTimeout(() => setLoading(true), 0);
    const q = query(
      collection(db, "tasks"),
      where("userId", "==", userId),
      orderBy("updatedAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const result = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTasks(result);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  return { tasks, loading, error };
}

/**
 * Real-time listener for ALL tasks — admin only.
 * @returns {{ tasks, loading, error }}
 */
export function useAllTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const t = setTimeout(() => {
        setTasks([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    setTimeout(() => setLoading(true), 0);
    const q = query(
      collection(db, "tasks"),
      orderBy("updatedAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const result = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTasks(result);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { tasks, loading, error };
}

/**
 * Create or update a task document.
 * If taskId is provided, updates. Otherwise creates a new doc.
 *
 * @param {object} taskData — the task fields
 * @param {string|null} taskId — existing task ID to update, or null for new
 * @returns {Promise<string>} — the task ID
 */
export async function saveTask(taskData, taskId = null) {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured.");

  const now = serverTimestamp();
  const data = {
    ...taskData,
    updatedAt: now,
  };

  if (taskId) {
    // Update existing
    const ref = doc(db, "tasks", taskId);
    await updateDoc(ref, data);
    return taskId;
  } else {
    // Create new
    const ref = doc(collection(db, "tasks"));
    await setDoc(ref, { ...data, createdAt: now });
    return ref.id;
  }
}
