// src/hooks/useUserDetail.js
import { useState, useEffect, useMemo } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  getDoc,
  orderBy,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import useUserDetailFilterStore from "@/store/userDetailFilterStore";
import { isWithinInterval, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { calculateUserScore } from "@/utils/scoring";

export function useUserDetailInfo(userId) {
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || !isFirebaseConfigured) return;
    const fetchUser = async () => {
      try {
        const d = await getDoc(doc(db, "users", userId));
        if (d.exists()) setUserInfo({ id: d.id, ...d.data() });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [userId]);

  return { userInfo, loading };
}

export function useUserTasks(userId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { filters } = useUserDetailFilterStore();

  useEffect(() => {
    if (!userId || !isFirebaseConfigured) {
      const t = setTimeout(() => {
        setTasks([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }
    const q = query(
      collection(db, "tasks"),
      where("userId", "==", userId)
    );
    const unsub = onSnapshot(q, (snap) => {
      setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [userId]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filters.project && filters.project !== "All" && t.projectName !== filters.project) return false;
      if (filters.module && filters.module !== "All" && t.module !== filters.module) return false;
      if (filters.sprint && filters.sprint !== "All" && t.sprint !== filters.sprint) return false;
      if (filters.priority && filters.priority !== "All" && t.priority !== filters.priority) return false;
      if (filters.status && filters.status.length > 0 && !filters.status.includes(t.status)) return false;
      if (filters.onlyDelayed && !t.pdcMissed) return false;
      
      // Date range filtering (by pdc or created date)
      if (filters.dateRange?.from && filters.dateRange?.to) {
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : null;
        if (!pdc || !isWithinInterval(pdc, { start: filters.dateRange.from, end: filters.dateRange.to })) return false;
      }
      if (filters.month) {
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : null;
        const monthStart = startOfMonth(parseISO(`${filters.month}-01`));
        const monthEnd = endOfMonth(parseISO(`${filters.month}-01`));
        if (!pdc || !isWithinInterval(pdc, { start: monthStart, end: monthEnd })) return false;
      }
      return true;
    });
  }, [tasks, filters]);

  return { tasks: filteredTasks, allTasks: tasks, loading };
}

export function useUserDailyUpdates(userId) {
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const { filters } = useUserDetailFilterStore();

  useEffect(() => {
    if (!userId || !isFirebaseConfigured) {
      const t = setTimeout(() => {
        setUpdates([]);
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }
    const q = query(
      collection(db, "dailyUpdates"),
      where("userId", "==", userId),
      orderBy("date", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setUpdates(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [userId]);

  // We filter updates based on tasks that match the task filters
  // (Filter logic previously used filteredTasks, but it was removed. Ensure we still filter correctly if needed, or remove comment)

  const filteredUpdates = useMemo(() => {
    return updates.filter((u) => {
      if (filters.onlyBlocked && (!u.blockers || u.blockers.trim() === "")) return false;
      
      // Date range filtering for updates
      if (filters.dateRange?.from && filters.dateRange?.to) {
        const ud = u.date?.toDate ? u.date.toDate() : null;
        if (!ud || !isWithinInterval(ud, { start: filters.dateRange.from, end: filters.dateRange.to })) return false;
      }
      if (filters.month) {
        const ud = u.date?.toDate ? u.date.toDate() : null;
        const monthStart = startOfMonth(parseISO(`${filters.month}-01`));
        const monthEnd = endOfMonth(parseISO(`${filters.month}-01`));
        if (!ud || !isWithinInterval(ud, { start: monthStart, end: monthEnd })) return false;
      }
      return true;
    });
  }, [updates, filters]);

  return { updates: filteredUpdates, allUpdates: updates, loading };
}

export function useUserStats(userId) {
  const { allTasks: tasks, loading: tasksLoading } = useUserTasks(userId);
  const { userInfo, loading: userLoading } = useUserDetailInfo(userId);

  const stats = useMemo(() => {
    if (!tasks || !userInfo) return null;
    const assigned = tasks.length;
    const completed = tasks.filter(t => t.status === "Done").length;
    const delayed = tasks.filter(t => t.pdcMissed === true).length;
    const inProgress = tasks.filter(t => t.status === "In Progress" || t.status === "Testing" || t.status === "Review").length;
    const blocked = tasks.filter(t => t.isBlocked === true).length;
    const percent = assigned === 0 ? 0 : Math.round((completed / assigned) * 100);
    const scoreData = calculateUserScore(tasks, []); // pass empty updates array for basic grade

    return {
      assigned,
      completed,
      delayed,
      inProgress,
      blocked,
      percent,
      score: scoreData.score,
      grade: scoreData.grade
    };
  }, [tasks, userInfo]);

  return { stats, loading: tasksLoading || userLoading };
}
