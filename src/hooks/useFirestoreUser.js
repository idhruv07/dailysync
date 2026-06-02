// src/hooks/useFirestoreUser.js
import { useState, useEffect } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

/**
 * Real-time listener for a single Firestore user document.
 * @param {string|null} uid — Firebase Auth UID
 * @returns {{ userData, loading, error }}
 */
export function useFirestoreUser(uid) {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!uid) {
      const t = setTimeout(() => {
        setUserData(null);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }

    setTimeout(() => setLoading(true), 0);
    const unsubscribe = onSnapshot(
      doc(db, "users", uid),
      (snapshot) => {
        if (snapshot.exists()) {
          setUserData({ uid: snapshot.id, ...snapshot.data() });
        } else {
          setUserData(null);
        }
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [uid]);

  return { userData, loading, error };
}
