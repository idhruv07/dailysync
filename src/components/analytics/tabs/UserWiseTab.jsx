// src/components/analytics/tabs/UserWiseTab.jsx
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, Legend,
} from "recharts";

export default function UserWiseTab({ userSummaries, todaySubmittedIds }) {
  const chartData = userSummaries.map((u) => ({
    name: u.name?.split(" ")[0],
    Completed: u.completed,
    Delayed: u.delayed,
    "In Progress": u.assigned - u.completed - u.delayed,
  }));

  if (!userSummaries.length) {
    return (
      <div className="text-center text-slate-400 py-20">
        No user data for current filters.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 bg-white">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 sticky left-0 bg-slate-50 font-semibold">Name</th>
              <th className="px-4 py-3 text-center font-semibold">Tasks</th>
              <th className="px-4 py-3 text-center font-semibold text-green-700">Done</th>
              <th className="px-4 py-3 text-center font-semibold text-red-700">Delayed</th>
              <th className="px-4 py-3 text-center font-semibold text-amber-700">Blocked</th>
              <th className="px-4 py-3 text-center font-semibold">Hours</th>
              <th className="px-4 py-3 text-center font-semibold">Avg %</th>
              <th className="px-4 py-3 text-center font-semibold">PDC Hit</th>
              <th className="px-4 py-3 text-center font-semibold">Score</th>
              <th className="px-4 py-3 text-center font-semibold">Grade</th>
              <th className="px-4 py-3 font-semibold">Last Submit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {userSummaries.map((u) => {
              const noSubmitToday = !todaySubmittedIds?.has(u.id);
              const hasDelayed = u.delayed > 0;
              return (
                <tr
                  key={u.id}
                  className={cn(
                    "transition-colors hover:bg-slate-50",
                    noSubmitToday && "bg-red-50/30",
                    hasDelayed && "bg-amber-50/30"
                  )}
                >
                  <td className="px-4 py-3 font-semibold text-slate-800 sticky left-0 bg-white">
                    <Link to={`/admin/users/${u.id}`} className="hover:text-primary hover:underline">
                      {u.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-center">{u.assigned}</td>
                  <td className="px-4 py-3 text-center text-green-600 font-semibold">{u.completed}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("font-semibold", u.delayed > 0 ? "text-red-600" : "text-slate-400")}>
                      {u.delayed}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("font-semibold", u.blocked > 0 ? "text-amber-600" : "text-slate-400")}>
                      {u.blocked}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">{u.hours}h</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-12 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${u.avgCompletion}%` }} />
                      </div>
                      <span>{u.avgCompletion}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">{u.pdcHitRate}%</td>
                  <td className="px-4 py-3 text-center font-bold text-blue-600">{u.score}</td>
                  <td className="px-4 py-3 text-center font-bold">
                    <span className={cn(
                      u.grade === "A" ? "text-green-600" :
                      u.grade === "B" ? "text-blue-600" :
                      u.grade === "C" ? "text-amber-600" : "text-red-600"
                    )}>{u.grade}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{u.lastSubmission}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-80">
        <h4 className="text-sm font-bold text-slate-700 mb-4">User Performance Chart</h4>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip cursor={{ fill: "#f8fafc" }} />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar dataKey="Completed" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
            <Bar dataKey="In Progress" stackId="a" fill="#3b82f6" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Delayed" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
