// src/hooks/useProjects.js
import { useState, useEffect, useMemo } from "react";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";

/**
 * Derives distinct project names from the tasks collection.
 * Returns a sorted list of unique project names.
 *
 * @returns {{ projects: string[], loading: boolean }}
 */
export function useProjects() {
  const [allTasks, setAllTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const t = setTimeout(() => {
        setAllTasks([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    const q = query(collection(db, "tasks"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setAllTasks(snapshot.docs.map((d) => d.data()));
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsubscribe();
  }, []);

  const projects = useMemo(() => {
    const names = new Set();
    allTasks.forEach((t) => {
      if (t.projectName) names.add(t.projectName);
    });
    return [...names].sort();
  }, [allTasks]);

  return { projects, loading };
}
