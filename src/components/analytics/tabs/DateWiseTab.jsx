// src/components/analytics/tabs/DateWiseTab.jsx
import * as React from "react";
import { cn } from "@/lib/utils";
import { format, isWeekend } from "date-fns";
import {
  LineChart, Line, AreaChart, Area,
  XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, Legend,
} from "recharts";

export default function DateWiseTab({ dateSummaries }) {
  const chartData = dateSummaries.map((d) => ({
    date: d.dateStr,
    Submissions: d.submissions,
    TasksUpdated: d.tasksUpdated,
    Hours: d.hours,
  }));

  const cumulativeData = React.useMemo(() => {
    return dateSummaries.reduce((acc, d) => {
      const prev = acc.length > 0 ? acc[acc.length - 1].Cumulative : 0;
      acc.push({ date: d.dateStr, Cumulative: prev + d.tasksUpdated });
      return acc;
    }, []);
  }, [dateSummaries]);

  if (!dateSummaries.length) {
    return <div className="text-center text-slate-400 py-20">No date data — select a date range or month above.</div>;
  }

  return (
    <div className="space-y-8">
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 bg-white">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Day</th>
              <th className="px-4 py-3 text-center font-semibold">Submissions</th>
              <th className="px-4 py-3 text-center font-semibold">Tasks Updated</th>
              <th className="px-4 py-3 text-center font-semibold">Hours</th>
              <th className="px-4 py-3 text-center font-semibold text-red-700">New Delayed</th>
              <th className="px-4 py-3 text-center font-semibold">PDCs Due</th>
              <th className="px-4 py-3 text-center font-semibold">PDCs Missed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {dateSummaries.map((d, i) => {
              const wknd = isWeekend(d.date);
              return (
                <tr
                  key={i}
                  className={cn(
                    "transition-colors hover:bg-slate-50",
                    d.submissions === 0 && !wknd && d.date < new Date() && "bg-red-50/40",
                    wknd && "bg-slate-50/50 opacity-60"
                  )}
                >
                  <td className="px-4 py-2.5 font-medium text-slate-800">{format(d.date, "MMM dd, yyyy")}</td>
                  <td className="px-4 py-2.5 text-slate-500">{d.dayName}</td>
                  <td className="px-4 py-2.5 text-center font-semibold">
                    <span className={cn(d.submissions === 0 && !wknd ? "text-red-500" : "text-slate-700")}>
                      {d.submissions}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-center">{d.tasksUpdated}</td>
                  <td className="px-4 py-2.5 text-center">{d.hours}h</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={cn("font-semibold", d.newDelayed > 0 ? "text-red-600" : "text-slate-400")}>{d.newDelayed}</span>
                  </td>
                  <td className="px-4 py-2.5 text-center">{d.pdcsDue}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={cn("font-semibold", d.pdcsMissed > 0 ? "text-red-600" : "text-slate-400")}>{d.pdcsMissed}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-72">
          <h4 className="text-sm font-bold text-slate-700 mb-4">Daily Submissions Trend</h4>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line type="monotone" dataKey="Submissions" stroke="#3b82f6" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="TasksUpdated" stroke="#10b981" strokeWidth={2} dot={false} strokeDasharray="4 4" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-72">
          <h4 className="text-sm font-bold text-slate-700 mb-4">Cumulative Tasks Updated</h4>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cumulativeData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area type="monotone" dataKey="Cumulative" stroke="#8b5cf6" fill="#ede9fe" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
