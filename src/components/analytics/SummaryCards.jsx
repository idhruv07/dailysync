// src/components/analytics/SummaryCards.jsx
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import sumBy from "lodash/sumBy";
import { format } from "date-fns";
import {
  CheckCircle2, AlertTriangle, Clock, Users, TrendingUp, CalendarX, X,
  ListChecks, Ban,
} from "lucide-react";



function buildDetailRows(cardLabel, tasks, updates, users) {
  switch (cardLabel) {
    case "Total Tasks": {
      // Group by status
      const statusMap = tasks.reduce((acc, t) => {
        acc[t.status || "Unknown"] = (acc[t.status || "Unknown"] || 0) + 1;
        return acc;
      }, {});
      return {
        title: "All Tasks by Status",
        description: "Breakdown of every task currently matching your active filters.",
        rows: Object.entries(statusMap).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({
          label: k, value: v,
          pct: tasks.length ? Math.round((v / tasks.length) * 100) : 0,
          color: k === "Done" ? "text-green-600" : k === "In Progress" ? "text-blue-600" : k === "Delayed" ? "text-red-600" : "text-slate-500",
        })),
      };
    }
    case "Completed": {
      // Top completers
      const byUser = tasks.filter(t => t.status === "Done").reduce((acc, t) => {
        acc[t.userName || t.userId || "Unknown"] = (acc[t.userName || t.userId || "Unknown"] || 0) + 1;
        return acc;
      }, {});
      return {
        title: "Completed Tasks — Top Contributors",
        description: "Users who have the most tasks marked Done under current filters.",
        rows: Object.entries(byUser).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({
          label: k, value: v,
          pct: tasks.length ? Math.round((v / tasks.length) * 100) : 0,
          color: "text-green-600",
        })),
      };
    }
    case "Delayed": {
      const delayed = tasks.filter(t => t.pdcMissed && t.status !== "Done");
      const byUser = delayed.reduce((acc, t) => {
        acc[t.userName || t.userId || "Unknown"] = (acc[t.userName || t.userId || "Unknown"] || 0) + 1;
        return acc;
      }, {});
      return {
        title: "Delayed Tasks — By User",
        description: "Tasks that have passed their PDC date and are not yet Done. Each user's count shown.",
        rows: Object.entries(byUser).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({
          label: k, value: v,
          pct: delayed.length ? Math.round((v / delayed.length) * 100) : 0,
          color: "text-red-600",
        })),
        extra: delayed.length === 0 ? "✅ No delayed tasks right now." : null,
      };
    }
    case "Blocked": {
      const blocked = tasks.filter(t => t.isBlocked);
      return {
        title: "Blocked Tasks",
        description: "Tasks explicitly marked as blocked, preventing further progress.",
        rows: blocked.slice(0, 8).map(t => ({
          label: t.title || "Untitled",
          value: t.userName || "—",
          pct: null,
          color: "text-amber-600",
        })),
        extra: blocked.length === 0 ? "✅ No blocked tasks right now." : null,
        colHeader: ["Task Title", "Assigned To"],
      };
    }
    case "Hours Logged": {
      const byUser = {};
      updates.forEach(u => {
        const name = u.userName || u.userId || "Unknown";
        byUser[name] = (byUser[name] || 0) + Number(u.hoursSpent || 0);
      });
      return {
        title: "Hours Logged — By User",
        description: "Total hours logged via daily updates for each team member under current filters.",
        rows: Object.entries(byUser).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({
          label: k, value: `${Math.round(v)}h`,
          pct: null, color: "text-blue-600",
        })),
      };
    }
    case "Avg Completion": {
      const byUser = {};
      const countByUser = {};
      tasks.forEach(t => {
        const name = t.userName || t.userId || "Unknown";
        byUser[name] = (byUser[name] || 0) + Number(t.completion || 0);
        countByUser[name] = (countByUser[name] || 0) + 1;
      });
      return {
        title: "Avg Completion % — By User",
        description: "Average task completion percentage across all tasks per user. This reflects partial progress, not just Done status.",
        rows: Object.entries(byUser).sort((a, b) => (b[1] / countByUser[b[0]]) - (a[1] / countByUser[a[0]])).slice(0, 8).map(([k, v]) => ({
          label: k,
          value: `${Math.round(v / countByUser[k])}%`,
          pct: Math.round(v / countByUser[k]),
          color: "text-violet-600",
        })),
      };
    }
    case "Missing Today": {
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];
      const submittedIds = new Set(
        updates.filter(u => {
          const d = u.date?.toDate ? u.date.toDate() : null;
          return d && d.toISOString().split("T")[0] === todayStr;
        }).map(u => u.userId)
      );
      const missing = users.filter(u => u.active && !submittedIds.has(u.id));
      return {
        title: `Missing Today — ${format(today, "MMM d, yyyy")}`,
        description: "Active users who have not submitted a daily update for today.",
        rows: missing.slice(0, 10).map(u => ({
          label: u.name || u.email || u.id,
          value: "No update",
          pct: null,
          color: "text-rose-600",
        })),
        extra: missing.length === 0 ? "✅ All users have submitted today." : null,
      };
    }
    case "Inactive Users": {
      const activeIds = new Set(updates.map(u => u.userId));
      const inactive = users.filter(u => !activeIds.has(u.id));
      return {
        title: "Inactive Users",
        description: "Users who have no daily updates at all in the currently filtered data range.",
        rows: inactive.slice(0, 10).map(u => ({
          label: u.name || u.email || u.id,
          value: "0 updates",
          pct: null,
          color: "text-slate-500",
        })),
        extra: inactive.length === 0 ? "✅ All users have activity in this range." : null,
      };
    }
    default:
      return null;
  }
}

export default function SummaryCards({ tasks, updates, users }) {
  const [activeCard, setActiveCard] = useState(null);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "Done").length;
    const delayed = tasks.filter((t) => t.pdcMissed && t.status !== "Done").length;
    const blocked = tasks.filter((t) => t.isBlocked).length;
    const totalHours = Math.round(sumBy(updates, (u) => Number(u.hoursSpent || 0)));
    const avgCompletion = total === 0 ? 0 : Math.round(sumBy(tasks, (t) => Number(t.completion || 0)) / total);
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    const submittedToday = new Set(
      updates
        .filter((u) => {
          const d = u.date?.toDate ? u.date.toDate() : null;
          return d && d.toISOString().split("T")[0] === todayStr;
        })
        .map((u) => u.userId)
    );
    const missingSubmissions = users.filter((u) => u.active && !submittedToday.has(u.id)).length;
    const activeUserIds = new Set(updates.map((u) => u.userId));
    const inactiveUsers = users.filter((u) => !activeUserIds.has(u.id)).length;
    return { total, completed, delayed, blocked, totalHours, avgCompletion, missingSubmissions, inactiveUsers };
  }, [tasks, updates, users]);

  const cards = [
    {
      label: "Total Tasks",
      value: stats.total,
      icon: ListChecks,
      color: "text-slate-700",
      bg: "bg-slate-50",
      border: "border-slate-200",
      sub: "matching filters",
    },
    {
      label: "Completed",
      value: `${stats.completed} (${stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0}%)`,
      icon: CheckCircle2,
      color: "text-green-700",
      bg: "bg-green-50",
      border: "border-green-200",
      sub: "tasks done",
    },
    {
      label: "Delayed",
      value: `${stats.delayed} (${stats.total > 0 ? Math.round((stats.delayed / stats.total) * 100) : 0}%)`,
      icon: AlertTriangle,
      color: "text-red-700",
      bg: "bg-red-50",
      border: "border-red-200",
      sub: "past PDC date",
    },
    {
      label: "Blocked",
      value: stats.blocked,
      icon: Ban,
      color: "text-amber-700",
      bg: "bg-amber-50",
      border: "border-amber-200",
      sub: "tasks blocked",
    },
    {
      label: "Hours Logged",
      value: `${stats.totalHours}h`,
      icon: Clock,
      color: "text-blue-700",
      bg: "bg-blue-50",
      border: "border-blue-200",
      sub: "total logged",
    },
    {
      label: "Avg Completion",
      value: `${stats.avgCompletion}%`,
      icon: TrendingUp,
      color: "text-violet-700",
      bg: "bg-violet-50",
      border: "border-violet-200",
      sub: "across tasks",
    },
    {
      label: "Missing Today",
      value: stats.missingSubmissions,
      icon: CalendarX,
      color: "text-rose-700",
      bg: "bg-rose-50",
      border: "border-rose-200",
      sub: "no submission today",
    },
    {
      label: "Inactive Users",
      value: stats.inactiveUsers,
      icon: Users,
      color: "text-slate-500",
      bg: "bg-slate-50",
      border: "border-slate-200",
      sub: "in selected range",
    },
  ];

  const detail = activeCard ? buildDetailRows(activeCard, tasks, updates, users) : null;

  return (
    <div className="mb-8">
      {/* Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {cards.map((c) => (
          <button
            key={c.label}
            onClick={() => setActiveCard(activeCard === c.label ? null : c.label)}
            className={cn(
              "rounded-xl border p-4 flex flex-col gap-1 shadow-sm text-left transition-all duration-150",
              "hover:shadow-md hover:scale-[1.03] active:scale-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/40",
              c.bg, c.border,
              activeCard === c.label && "ring-2 ring-primary shadow-md scale-[1.03]"
            )}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{c.label}</span>
              <c.icon className={cn("h-4 w-4", c.color)} />
            </div>
            <span className={cn("text-xl font-black leading-none", c.color)}>{c.value}</span>
            <span className="text-[10px] text-slate-400">{c.sub}</span>
            <span className={cn("text-[9px] mt-1 font-semibold uppercase tracking-widest", activeCard === c.label ? "text-primary" : "text-slate-300")}>
              {activeCard === c.label ? "▲ Hide Details" : "▼ View Details"}
            </span>
          </button>
        ))}
      </div>

      {/* Inline Detail Panel */}
      {activeCard && detail && (
        <div className={cn(
          "mt-3 rounded-xl border bg-white shadow-lg p-5 animate-in fade-in slide-in-from-top-2 duration-200",
          "border-slate-200"
        )}>
          <div className="flex items-start justify-between mb-1">
            <div>
              <h3 className="text-sm font-bold text-slate-800">{detail.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5 max-w-xl">{detail.description}</p>
            </div>
            <button
              onClick={() => setActiveCard(null)}
              className="text-slate-400 hover:text-slate-600 transition-colors ml-4 shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {detail.extra && (
            <p className="mt-3 text-sm font-medium text-green-600 bg-green-50 rounded-lg px-3 py-2">
              {detail.extra}
            </p>
          )}

          {detail.rows && detail.rows.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="pb-2 text-left font-semibold pr-4">
                      {detail.colHeader ? detail.colHeader[0] : "Name"}
                    </th>
                    <th className="pb-2 text-right font-semibold w-20">
                      {detail.colHeader ? detail.colHeader[1] : "Count"}
                    </th>
                    {detail.rows[0].pct !== null && (
                      <th className="pb-2 text-right font-semibold w-24 pl-4">Share</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {detail.rows.map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-2 pr-4 text-slate-700 font-medium">{row.label}</td>
                      <td className={cn("py-2 text-right font-bold tabular-nums", row.color)}>{row.value}</td>
                      {row.pct !== null && (
                        <td className="py-2 pl-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={cn("h-full rounded-full", row.color.replace("text-", "bg-"))}
                                style={{ width: `${Math.min(row.pct, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-400 w-8 text-right">{row.pct}%</span>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
