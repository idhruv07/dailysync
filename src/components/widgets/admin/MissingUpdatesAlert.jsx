import { useState, useMemo } from "react";
import WidgetContainer from "../WidgetContainer";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { isWeekend, subDays, startOfDay, format } from "date-fns";

export default function MissingUpdatesAlert({ users, todayUpdates, recentDaysUpdates }) {
  const [view, setView] = useState("today"); // "today" | "10days"
  const activeUsers = useMemo(() => users.filter((u) => u.active), [users]);

  // --- Today's missing ---
  const missingToday = useMemo(() => {
    const submittedUserIds = new Set(todayUpdates.map((u) => u.userId));
    return activeUsers.filter((u) => !submittedUserIds.has(u.id));
  }, [activeUsers, todayUpdates]);

  // --- Last 10 Days Missing ---
  const rollingMissing = useMemo(() => {
    if (!recentDaysUpdates) return [];
    
    // Find the last 10 working days
    const now = new Date();
    const days = [];
    let d = now;
    while (days.length < 10) {
      if (!isWeekend(d)) {
        days.push(startOfDay(d));
      }
      d = subDays(d, 1);
    }
    
    // Map dates to submitted users
    const submissionMap = new Map();
    recentDaysUpdates.forEach((u) => {
      const ud = u.date?.toDate ? u.date.toDate() : null;
      if (!ud) return;
      const dateStr = format(ud, "yyyy-MM-dd");
      if (!submissionMap.has(dateStr)) submissionMap.set(dateStr, new Set());
      submissionMap.get(dateStr).add(u.userId);
    });

    return activeUsers.map(user => {
      let missedCount = 0;
      days.forEach(day => {
        const dateStr = format(day, "yyyy-MM-dd");
        if (!submissionMap.get(dateStr)?.has(user.id)) {
          missedCount++;
        }
      });
      return { ...user, missedCount };
    }).filter(u => u.missedCount > 0).sort((a, b) => b.missedCount - a.missedCount);
  }, [activeUsers, recentDaysUpdates]);

  return (
    <WidgetContainer 
      title="Missing Updates"
      headerRight={
        <div className="flex bg-slate-100 p-0.5 rounded-md">
          <button
            onClick={() => setView("today")}
            className={cn("px-2 py-1 text-xs font-medium rounded shadow-sm", view === "today" ? "bg-white text-slate-800" : "text-slate-500 shadow-none")}
          >
            Today
          </button>
          <button
            onClick={() => setView("10days")}
            className={cn("px-2 py-1 text-xs font-medium rounded shadow-sm", view === "10days" ? "bg-white text-slate-800" : "text-slate-500 shadow-none")}
          >
            10 Days
          </button>
        </div>
      }
    >
      {view === "today" ? (
        missingToday.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-green-600">
            All active users have submitted today.
          </div>
        ) : (
          <ul className="space-y-2 h-full overflow-y-auto pr-1">
            {missingToday.map(u => (
              <li key={u.id} className="flex items-center justify-between rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 border border-amber-100">
                <Link to={`/admin/users/${u.id}`} className="font-medium hover:underline hover:text-amber-700">{u.name}</Link>
                <span className="text-xs uppercase text-amber-700/70 tracking-wider font-semibold">Missing</span>
              </li>
            ))}
          </ul>
        )
      ) : (
        rollingMissing.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-green-600">
            No missed updates in the last 10 days!
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="text-[10px] uppercase text-slate-400 font-semibold mb-2 px-1 tracking-wider">
              Last 10 working days (Excludes Weekends)
            </div>
            <ul className="space-y-2 flex-1 overflow-y-auto pr-1">
              {rollingMissing.map(u => (
                <li key={u.id} className="flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-sm text-red-900 border border-red-100">
                  <Link to={`/admin/users/${u.id}`} className="font-medium hover:underline hover:text-red-700">{u.name}</Link>
                  <span className="text-xs text-red-700 font-bold">{u.missedCount} / 10 missed</span>
                </li>
              ))}
            </ul>
          </div>
        )
      )}
    </WidgetContainer>
  );
}
