// src/components/analytics/tabs/SprintTrackerTab.jsx
import { cn } from "@/lib/utils";
import {
  BarChart, Bar, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";

const healthConfig = {
  "On Track": { bg: "bg-green-50", border: "border-green-200", badge: "bg-green-100 text-green-700", dot: "bg-green-500" },
  "At Risk":  { bg: "bg-amber-50",  border: "border-amber-200",  badge: "bg-amber-100 text-amber-700",  dot: "bg-amber-500"  },
  "Delayed":  { bg: "bg-red-50",    border: "border-red-200",    badge: "bg-red-100 text-red-700",    dot: "bg-red-500"    },
};

export default function SprintTrackerTab({ sprintSummaries }) {
  if (!sprintSummaries.length) {
    return <div className="text-center text-slate-400 py-20">No sprint data found.</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {sprintSummaries.map((s) => {
        const cfg = healthConfig[s.health] || healthConfig["On Track"];
        const pct = s.total === 0 ? 0 : Math.round((s.completed / s.total) * 100);

        return (
          <div
            key={s.sprint}
            className={cn("rounded-xl border p-6 shadow-sm transition-shadow hover:shadow-md", cfg.bg, cfg.border)}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold text-slate-800">{s.sprint}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5", cfg.badge)}>
                    <span className={cn("w-2 h-2 rounded-full inline-block", cfg.dot)}></span>
                    {s.health}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-3xl font-black text-slate-800">{pct}%</span>
                <p className="text-xs text-slate-500 mt-0.5">{s.completed}/{s.total} done</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-slate-200 mb-4">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  s.health === "On Track" ? "bg-green-500" :
                  s.health === "At Risk" ? "bg-amber-500" : "bg-red-500"
                )}
                style={{ width: `${pct}%` }}
              />
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-4 gap-3 mb-5">
              <div className="text-center">
                <div className="text-lg font-bold text-slate-700">{s.total}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Total</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">{s.completed}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Done</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-blue-600">{s.inProgress}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Active</div>
              </div>
              <div className="text-center">
                <div className={cn("text-lg font-bold", s.delayed > 0 ? "text-red-600" : "text-slate-400")}>{s.delayed}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Delayed</div>
              </div>
            </div>

            {/* Burndown Mini Chart */}
            {s.burndown.length > 0 && (
              <div className="mb-4 h-20 bg-white rounded-lg border border-slate-100 p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={s.burndown} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
                    <YAxis tick={{ fontSize: 8 }} />
                    <Bar dataKey="done" fill={s.health === "On Track" ? "#10b981" : s.health === "At Risk" ? "#f59e0b" : "#ef4444"} radius={[2, 2, 0, 0]} />
                    <Tooltip contentStyle={{ fontSize: "10px", padding: "4px 8px" }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* User Breakdown */}
            {s.userBreakdown.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">User Breakdown</h4>
                <div className="space-y-1.5">
                  {s.userBreakdown.map((u) => {
                    const upct = u.total === 0 ? 0 : Math.round((u.done / u.total) * 100);
                    return (
                      <div key={u.userId} className="flex items-center gap-3 text-xs">
                        <span className="w-24 truncate font-medium text-slate-700">{u.userName?.split(" ")[0]}</span>
                        <div className="flex-1 h-1.5 bg-white border border-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-primary" style={{ width: `${upct}%` }} />
                        </div>
                        <span className="w-12 text-right font-semibold text-slate-600">{u.done}/{u.total}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
