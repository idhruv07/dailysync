// src/components/analytics/tabs/MonthWiseTab.jsx
import { cn } from "@/lib/utils";
import useMasterFilterStore from "@/store/masterFilterStore";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, Legend,
} from "recharts";

export default function MonthWiseTab({ monthSummaries }) {
  const { setFilter, applyFilters } = useMasterFilterStore();

  const handleMonthClick = (monthKey) => {
    setFilter("month", monthKey);
    setFilter("dateRange", { from: null, to: null });
    applyFilters();
  };

  const chartData = monthSummaries.map((m) => ({
    name: m.month.substring(0, 3),
    Completed: m.completed,
    Delayed: m.delayed,
    Total: m.total,
  }));

  if (!monthSummaries.length) {
    return <div className="text-center text-slate-400 py-20">No month data available.</div>;
  }

  return (
    <div className="space-y-8">
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 bg-white">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Month</th>
              <th className="px-4 py-3 text-center font-semibold">Total</th>
              <th className="px-4 py-3 text-center font-semibold text-green-700">Completed</th>
              <th className="px-4 py-3 text-center font-semibold text-red-700">Delayed</th>
              <th className="px-4 py-3 text-center font-semibold">Hours</th>
              <th className="px-4 py-3 font-semibold">Top Performer</th>
              <th className="px-4 py-3 font-semibold">Most Delayed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {monthSummaries.map((m) => (
              <tr key={m.monthKey} className={cn("hover:bg-slate-50 transition-colors", m.total === 0 && "opacity-50")}>
                <td className="px-4 py-3 font-semibold text-primary">
                  <button onClick={() => handleMonthClick(m.monthKey)} className="hover:underline">
                    {m.month}
                  </button>
                </td>
                <td className="px-4 py-3 text-center">{m.total}</td>
                <td className="px-4 py-3 text-center text-green-600 font-semibold">{m.completed}</td>
                <td className="px-4 py-3 text-center">
                  <span className={cn("font-semibold", m.delayed > 0 ? "text-red-600" : "text-slate-400")}>{m.delayed}</span>
                </td>
                <td className="px-4 py-3 text-center">{m.hours}h</td>
                <td className="px-4 py-3 text-sm text-green-700 font-medium">{m.topPerformer}</td>
                <td className="px-4 py-3 text-sm text-red-600 font-medium">{m.mostDelayed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-80">
        <h4 className="text-sm font-bold text-slate-700 mb-4">Monthly Completion vs Delay</h4>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip cursor={{ fill: "#f8fafc" }} />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar dataKey="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Delayed" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
