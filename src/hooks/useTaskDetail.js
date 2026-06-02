// src/hooks/useTaskDetail.js
import { useState, useEffect } from "react";
import { doc, collection, query, where, orderBy, onSnapshot, updateDoc, arrayUnion, serverTimestamp } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";

export function useTaskById(taskId) {
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!taskId || !isFirebaseConfigured) {
      const t = setTimeout(() => {
        setTask(null);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }
    const unsub = onSnapshot(doc(db, "tasks", taskId), (docSnap) => {
      if (docSnap.exists()) {
        setTask({ id: docSnap.id, ...docSnap.data() });
      } else {
        setTask(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [taskId]);

  return { task, loading };
}

export function useTaskDailyHistory(taskId) {
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!taskId || !isFirebaseConfigured) {
      const t = setTimeout(() => {
        setUpdates([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }
    const q = query(
      collection(db, "dailyUpdates"),
      where("taskId", "==", taskId),
      orderBy("date", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setUpdates(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [taskId]);

  return { updates, loading };
}

export function useTaskPDCLog(taskId) {
  const [pdcLog, setPdcLog] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!taskId || !isFirebaseConfigured) {
      const t = setTimeout(() => {
        setPdcLog([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }
    const q = query(
      collection(db, "tasks", taskId, "pdcHistory"),
      orderBy("changedAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setPdcLog(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (err) => {
      console.warn("PDC History read failed or missing:", err);
      setPdcLog([]);
      setLoading(false);
    });
    return () => unsub();
  }, [taskId]);

  return { pdcLog, loading };
}

export async function updateTaskField(taskId, field, value) {
  if (!taskId || !isFirebaseConfigured) return;
  const ref = doc(db, "tasks", taskId);
  if (field === "adminNotes") {
    await updateDoc(ref, {
      adminNotes: arrayUnion({ text: value, timestamp: new Date() })
    });
  } else {
    const data = { [field]: value, updatedAt: serverTimestamp() };
    if (field === "status" && value === "Done") {
      data.completion = 100;
      data.completedAt = serverTimestamp();
    }
    await updateDoc(ref, data);
  }
}
