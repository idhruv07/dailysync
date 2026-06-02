// src/hooks/useAnalytics.js
import { useState, useEffect, useMemo } from "react";
import { collection, query, onSnapshot, orderBy } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import useMasterFilterStore from "@/store/masterFilterStore";
import {
  isWithinInterval, startOfDay, endOfDay,
  startOfMonth, endOfMonth, parseISO, format, isSameDay,
  eachDayOfInterval, eachMonthOfInterval, startOfYear,
} from "date-fns";
import { calculateUserScore } from "@/utils/scoring";

// Native helpers
const groupBy = (arr, fn) =>
  arr.reduce((acc, item) => {
    const key = fn(item);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

const sumBy = (arr, fn) => arr.reduce((acc, item) => acc + (Number(fn(item)) || 0), 0);

function applyTaskFilters(tasks, filters) {
  return tasks.filter((t) => {
    if (filters.users.length && !filters.users.includes(t.userId)) return false;
    if (filters.projects.length && !filters.projects.includes(t.projectName)) return false;
    if (filters.modules.length && !filters.modules.includes(t.module)) return false;
    if (filters.sprints.length && !filters.sprints.includes(t.sprint)) return false;
    if (filters.priorities.length && !filters.priorities.includes(t.priority)) return false;
    if (filters.statuses.length && !filters.statuses.includes(t.status)) return false;
    if (filters.dateRange?.from && filters.dateRange?.to) {
      const pdc = t.pdc?.toDate ? t.pdc.toDate() : null;
      if (!pdc || !isWithinInterval(pdc, { start: filters.dateRange.from, end: filters.dateRange.to })) return false;
    }
    if (filters.month) {
      const pdc = t.pdc?.toDate ? t.pdc.toDate() : null;
      if (!pdc) return false;
      const ms = startOfMonth(parseISO(`${filters.month}-01`));
      const me = endOfMonth(parseISO(`${filters.month}-01`));
      if (!isWithinInterval(pdc, { start: ms, end: me })) return false;
    }
    return true;
  });
}

function applyUpdateFilters(updates, filters, filteredTasks) {
  // First apply standard update filters (date, users)
  let filtered = updates.filter((u) => {
    if (filters.users.length && !filters.users.includes(u.userId)) return false;
    if (filters.dateRange?.from && filters.dateRange?.to) {
      const d = u.date?.toDate ? u.date.toDate() : null;
      if (!d || !isWithinInterval(d, { start: filters.dateRange.from, end: filters.dateRange.to })) return false;
    }
    if (filters.month) {
      const d = u.date?.toDate ? u.date.toDate() : null;
      if (!d) return false;
      const ms = startOfMonth(parseISO(`${filters.month}-01`));
      const me = endOfMonth(parseISO(`${filters.month}-01`));
      if (!isWithinInterval(d, { start: ms, end: me })) return false;
    }
    return true;
  });

  // Then filter out updates for tasks that don't match the project/module/sprint/status/priority filters
  // Only do this if any task-specific filters are active
  const hasTaskFilters = filters.projects.length || filters.modules.length || filters.sprints.length || filters.statuses.length || filters.priorities.length;
  if (hasTaskFilters && filteredTasks) {
    const validTaskIds = new Set(filteredTasks.map(t => t.id));
    filtered = filtered.filter(u => validTaskIds.has(u.taskId));
  }

  return filtered;
}

// ---------- Raw Firestore hooks ----------
export function useAllTasksRaw() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!isFirebaseConfigured) { 
      const t = setTimeout(() => { setLoading(false); }, 0); 
      return () => clearTimeout(t); 
    }
    const q = query(collection(db, "tasks"));
    const unsub = onSnapshot(q, (snap) => {
      setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);
  return { tasks, loading };
}

export function useAllUpdatesRaw() {
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!isFirebaseConfigured) { 
      const t = setTimeout(() => { setLoading(false); }, 0); 
      return () => clearTimeout(t); 
    }
    const q = query(collection(db, "dailyUpdates"), orderBy("date", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setUpdates(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);
  return { updates, loading };
}

// ---------- Filtered hooks ----------
export function useFilteredTasks() {
  const { filters } = useMasterFilterStore();
  const { tasks: allTasks, loading } = useAllTasksRaw();
  const tasks = useMemo(() => applyTaskFilters(allTasks, filters), [allTasks, filters]);
  return { tasks, allTasks, loading };
}

export function useFilteredUpdates(filteredTasks) {
  const { filters } = useMasterFilterStore();
  const { updates: allUpdates, loading } = useAllUpdatesRaw();
  const updates = useMemo(() => applyUpdateFilters(allUpdates, filters, filteredTasks), [allUpdates, filters, filteredTasks]);
  return { updates, allUpdates, loading };
}

// ---------- Aggregate hooks ----------
export function useUserSummaries(users, tasks, updates) {
  return useMemo(() => {
    return users.map((u) => {
      const ut = tasks.filter((t) => t.userId === u.id);
      const uu = updates.filter((up) => up.userId === u.id);
      const assigned = ut.length;
      const completed = ut.filter((t) => t.status === "Done").length;
      const delayed = ut.filter((t) => t.pdcMissed && t.status !== "Done").length;
      const blocked = ut.filter((t) => t.isBlocked).length;
      const hours = sumBy(uu, (up) => Number(up.hoursSpent || 0));
      const avgCompletion = assigned === 0 ? 0 : Math.round(sumBy(ut, (t) => Number(t.completion || 0)) / assigned);
      const donePdc = ut.filter((t) => t.status === "Done" && !t.pdcMissed).length;
      const totalDone = ut.filter((t) => t.status === "Done").length;
      const pdcHitRate = totalDone === 0 ? 0 : Math.round((donePdc / totalDone) * 100);
      const scoreData = calculateUserScore(ut, uu);
      const lastUpdate = uu.length ? uu[0] : null;
      const lastSubmission = lastUpdate?.date?.toDate ? format(lastUpdate.date.toDate(), "MMM d, yyyy") : "Never";
      return { ...u, assigned, completed, delayed, blocked, hours, avgCompletion, pdcHitRate, score: scoreData.score, grade: scoreData.grade, lastSubmission };
    });
  }, [users, tasks, updates]);
}

export function useProjectSummaries(tasks, updates) {
  return useMemo(() => {
    const groups = groupBy(tasks, (t) => t.projectName || "Unassigned");
    return Object.entries(groups).map(([project, ptasks]) => {
      const userIds = [...new Set(ptasks.map((t) => t.userId))];
      const pupdates = updates.filter((u) => ptasks.some((t) => t.id === u.taskId));
      return {
        project,
        total: ptasks.length,
        users: userIds.length,
        completed: ptasks.filter((t) => t.status === "Done").length,
        delayed: ptasks.filter((t) => t.pdcMissed && t.status !== "Done").length,
        hours: Math.round(sumBy(pupdates, (u) => Number(u.hoursSpent || 0))),
        sprint: [...new Set(ptasks.map((t) => t.sprint).filter(Boolean))].join(", "),
        avgCompletion: ptasks.length === 0 ? 0 : Math.round(sumBy(ptasks, (t) => Number(t.completion || 0)) / ptasks.length),
      };
    }).sort((a, b) => b.total - a.total);
  }, [tasks, updates]);
}

export function useModuleSummaries(tasks, updates) {
  return useMemo(() => {
    const groups = groupBy(tasks, (t) => t.module || "Unassigned");
    return Object.entries(groups).map(([module, mtasks]) => {
      const mupdates = updates.filter((u) => mtasks.some((t) => t.id === u.taskId));
      const projectName = [...new Set(mtasks.map((t) => t.projectName).filter(Boolean))].join(", ");
      return {
        module,
        project: projectName || "—",
        total: mtasks.length,
        completed: mtasks.filter((t) => t.status === "Done").length,
        delayed: mtasks.filter((t) => t.pdcMissed && t.status !== "Done").length,
        hours: Math.round(sumBy(mupdates, (u) => Number(u.hoursSpent || 0))),
      };
    }).sort((a, b) => b.total - a.total);
  }, [tasks, updates]);
}

export function useDateSummaries(tasks, updates, dateRange, month) {
  return useMemo(() => {
    let start, end;
    if (dateRange?.from && dateRange?.to) {
      start = startOfDay(dateRange.from);
      end = endOfDay(dateRange.to);
    } else if (month) {
      const m = parseISO(`${month}-01`);
      start = startOfMonth(m);
      end = endOfMonth(m);
    } else {
      const now = new Date();
      start = startOfMonth(now);
      end = endOfMonth(now);
    }
    const days = eachDayOfInterval({ start, end });
    return days.map((day) => {
      const dayUpdates = updates.filter((u) => {
        const d = u.date?.toDate ? u.date.toDate() : null;
        return d && isSameDay(d, day);
      });
      const dayTasks = tasks.filter((t) => {
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : null;
        return pdc && isSameDay(pdc, day);
      });
      const submittedUserIds = new Set(dayUpdates.map((u) => u.userId));
      const newDelayed = tasks.filter((t) => {
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : null;
        return pdc && isSameDay(pdc, day) && t.pdcMissed;
      }).length;
      return {
        date: day,
        dateStr: format(day, "MMM dd"),
        dayName: format(day, "EEE"),
        submissions: dayUpdates.length,
        submittedUsers: submittedUserIds.size,
        tasksUpdated: [...new Set(dayUpdates.map((u) => u.taskId))].length,
        hours: Math.round(sumBy(dayUpdates, (u) => Number(u.hoursSpent || 0))),
        pdcsDue: dayTasks.length,
        pdcsMissed: newDelayed,
        newDelayed,
      };
    });
  }, [tasks, updates, dateRange, month]);
}

export function useMonthSummaries(allTasks, allUpdates) {
  return useMemo(() => {
    if (!allTasks.length) return [];
    const now = new Date();
    const months = eachMonthOfInterval({ start: startOfYear(now), end: endOfMonth(now) });
    return months.map((monthStart) => {
      const monthEnd = endOfMonth(monthStart);
      const mt = allTasks.filter((t) => {
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : null;
        return pdc && isWithinInterval(pdc, { start: monthStart, end: monthEnd });
      });
      const mu = allUpdates.filter((u) => {
        const d = u.date?.toDate ? u.date.toDate() : null;
        return d && isWithinInterval(d, { start: monthStart, end: monthEnd });
      });
      // Compute per-user completed counts for top performer
      const userScores = {};
      mt.forEach((t) => {
        if (t.status === "Done") userScores[t.userId] = (userScores[t.userId] || 0) + 1;
      });
      const topEntry = Object.entries(userScores).sort((a, b) => b[1] - a[1])[0];
      const topPerformer = topEntry ? allTasks.find((t) => t.userId === topEntry[0])?.userName || topEntry[0] : "—";
      const delayedScores = {};
      mt.forEach((t) => {
        if (t.pdcMissed && t.status !== "Done") delayedScores[t.userId] = (delayedScores[t.userId] || 0) + 1;
      });
      const mostDelayedEntry = Object.entries(delayedScores).sort((a, b) => b[1] - a[1])[0];
      const mostDelayed = mostDelayedEntry ? allTasks.find((t) => t.userId === mostDelayedEntry[0])?.userName || mostDelayedEntry[0] : "—";
      return {
        month: format(monthStart, "MMM yyyy"),
        monthKey: format(monthStart, "yyyy-MM"),
        total: mt.length,
        completed: mt.filter((t) => t.status === "Done").length,
        delayed: mt.filter((t) => t.pdcMissed && t.status !== "Done").length,
        hours: Math.round(sumBy(mu, (u) => Number(u.hoursSpent || 0))),
        topPerformer,
        mostDelayed,
      };
    });
  }, [allTasks, allUpdates]);
}

export function useSprintSummaries(allTasks, allUpdates) {
  return useMemo(() => {
    const groups = groupBy(allTasks, (t) => t.sprint || "No Sprint");
    return Object.entries(groups).map(([sprint, stasks]) => {
      const total = stasks.length;
      const completed = stasks.filter((t) => t.status === "Done").length;
      const delayed = stasks.filter((t) => t.pdcMissed && t.status !== "Done").length;
      const inProgress = stasks.filter((t) => ["In Progress", "Review", "Testing"].includes(t.status)).length;
      const delayPct = total === 0 ? 0 : (delayed / total) * 100;
      const health = delayPct < 10 ? "On Track" : delayPct <= 25 ? "At Risk" : "Delayed";
      const userBreakdown = Object.entries(groupBy(stasks, (t) => t.userId)).map(([uid, ut]) => ({
        userId: uid,
        userName: ut[0]?.userName || uid,
        done: ut.filter((t) => t.status === "Done").length,
        total: ut.length,
      }));
      const supdates = allUpdates.filter((u) => stasks.some((t) => t.id === u.taskId));
      const burndown = (() => {
        const grouped = groupBy(supdates, (u) => {
          const d = u.date?.toDate ? u.date.toDate() : new Date();
          return format(d, "MMM dd");
        });
        return Object.entries(grouped).slice(-14).map(([date, upds]) => ({
          date,
          done: upds.filter((u) => {
            const t = stasks.find((t) => t.id === u.taskId);
            return t?.status === "Done";
          }).length,
        }));
      })();
      return { sprint, total, completed, delayed, inProgress, health, userBreakdown, burndown };
    }).sort((a, b) => {
      const order = { "On Track": 0, "At Risk": 1, "Delayed": 2 };
      return order[a.health] - order[b.health];
    });
  }, [allTasks, allUpdates]);
}
