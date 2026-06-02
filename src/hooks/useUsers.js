// src/hooks/useUsers.js
import { useState, useEffect } from "react";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";

/**
 * Real-time listener for all users (Admin only)
 * @returns {{ users, loading, error }}
 */
export function useAllUsers(includeAdmins = false) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const t = setTimeout(() => {
        setUsers([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    setTimeout(() => setLoading(true), 0);
    const q = query(collection(db, "users"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        let result = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (!includeAdmins) {
          result = result.filter(u => u.role !== "admin");
        }
        setUsers(result);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [includeAdmins]);

  return { users, loading, error };
}
