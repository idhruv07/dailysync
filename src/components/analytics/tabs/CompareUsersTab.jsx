// src/components/analytics/tabs/CompareUsersTab.jsx
import { useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip,
} from "recharts";
import useMasterFilterStore from "@/store/masterFilterStore";
import sumBy from "lodash/sumBy";
import { calculateUserScore } from "@/utils/scoring";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

export default function CompareUsersTab({ users, allTasks, allUpdates }) {
  const { filters } = useMasterFilterStore();

  const selectedUsers = useMemo(() => {
    if (!filters.users.length) return [];
    return users.filter((u) => filters.users.includes(u.id)).slice(0, 4);
  }, [users, filters.users]);

  const comparisons = useMemo(() => {
    return selectedUsers.map((u) => {
      const ut = allTasks.filter((t) => t.userId === u.id);
      const uu = allUpdates.filter((up) => up.userId === u.id);
      const assigned = ut.length;
      const completed = ut.filter((t) => t.status === "Done").length;
      const delayed = ut.filter((t) => t.pdcMissed && t.status !== "Done").length;
      const hours = Math.round(sumBy(uu, (up) => Number(up.hoursSpent || 0)));
      const avgHours = uu.length > 0 ? (hours / uu.length).toFixed(1) : 0;
      const pdcOnTime = ut.filter((t) => t.status === "Done" && !t.pdcMissed).length;
      const totalDone = completed;
      const pdcHitRate = totalDone > 0 ? Math.round((pdcOnTime / totalDone) * 100) : 0;
      const uniqueDays = new Set(uu.map((up) => {
        const d = up.date?.toDate ? up.date.toDate() : null;
        return d ? d.toISOString().split("T")[0] : null;
      }).filter(Boolean)).size;
      const scoreData = calculateUserScore(ut, uu);
      return {
        ...u, assigned, completed, delayed, hours, avgHours, pdcHitRate, uniqueDays, score: scoreData.score, grade: scoreData.grade,
      };
    });
  }, [selectedUsers, allTasks, allUpdates]);

  const radarData = useMemo(() => {
    if (!comparisons.length) return [];
    const metrics = ["Score", "Completed", "PDC Hit%", "Avg Hours", "Days Logged", "% Done"];
    return metrics.map((metric) => {
      const row = { metric };
      comparisons.forEach((u) => {
        const vals = {
          "Score": u.score,
          "Completed": u.assigned > 0 ? Math.round((u.completed / u.assigned) * 100) : 0,
          "PDC Hit%": u.pdcHitRate,
          "Avg Hours": Math.min(100, Number(u.avgHours) * 12.5),
          "Days Logged": Math.min(100, u.uniqueDays * 5),
          "% Done": u.assigned > 0 ? Math.round((u.completed / u.assigned) * 100) : 0,
        };
        row[u.name] = vals[metric] || 0;
      });
      return row;
    });
  }, [comparisons]);

  const METRICS = [
    { label: "Tasks Assigned", key: "assigned" },
    { label: "Completed", key: "completed" },
    { label: "Delayed", key: "delayed" },
    { label: "Hours Logged", key: "hours", suffix: "h" },
    { label: "Score", key: "score" },
    { label: "Grade", key: "grade" },
    { label: "PDC Hit Rate", key: "pdcHitRate", suffix: "%" },
    { label: "Days Logged", key: "uniqueDays" },
    { label: "Avg Daily Hours", key: "avgHours", suffix: "h" },
  ];

  if (selectedUsers.length < 2) {
    return (
      <div className="text-center py-20 text-slate-400">
        <p className="text-lg font-semibold mb-2">Select 2–4 users from the filter bar to compare them</p>
        <p className="text-sm">Use the Users filter at the top and click Apply Filters</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 bg-white">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Metric</th>
              {comparisons.map((u, i) => (
                <th key={u.id} className="px-4 py-3 text-center font-bold" style={{ color: COLORS[i] }}>
                  {u.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {METRICS.map((m) => (
              <tr key={m.key} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-semibold text-slate-700">{m.label}</td>
                {comparisons.map((u) => {
                  const val = u[m.key];
                  const isGrade = m.key === "grade";
                  const isDelayed = m.key === "delayed";
                  return (
                    <td
                      key={u.id}
                      className={cn(
                        "px-4 py-3 text-center font-semibold",
                        isGrade && (val === "A" ? "text-green-600" : val === "B" ? "text-blue-600" : val === "C" ? "text-amber-600" : "text-red-600"),
                        isDelayed && val > 0 && "text-red-600"
                      )}
                    >
                      {val}{m.suffix || ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Radar Chart */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-96">
        <h4 className="text-sm font-bold text-slate-700 mb-4 text-center">Skill Radar Comparison</h4>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={radarData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            {comparisons.map((u, i) => (
              <Radar
                key={u.id}
                name={u.name}
                dataKey={u.name}
                stroke={COLORS[i]}
                fill={COLORS[i]}
                fillOpacity={0.15}
                strokeWidth={2}
              />
            ))}
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
