// src/components/analytics/tabs/ModuleWiseTab.jsx
import { cn } from "@/lib/utils";
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";

const COLORS = ["#3b82f6","#10b981","#f59e0b","#ef4444","#8b5cf6","#ec4899","#14b8a6","#64748b"];

export default function ModuleWiseTab({ moduleSummaries }) {
  const pieData = moduleSummaries.map((m) => ({ name: m.module, value: m.total }));
  const barData = moduleSummaries.map((m) => ({
    name: m.module.substring(0, 14),
    Completed: m.completed,
    Delayed: m.delayed,
    Remaining: m.total - m.completed - m.delayed,
  }));

  if (!moduleSummaries.length) {
    return <div className="text-center text-slate-400 py-20">No module data for current filters.</div>;
  }

  return (
    <div className="space-y-8">
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 bg-white">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Module</th>
              <th className="px-4 py-3 font-semibold">Project</th>
              <th className="px-4 py-3 text-center font-semibold">Tasks</th>
              <th className="px-4 py-3 text-center font-semibold text-green-700">Done</th>
              <th className="px-4 py-3 text-center font-semibold text-red-700">Delayed</th>
              <th className="px-4 py-3 text-center font-semibold">Hours</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {moduleSummaries.map((m) => (
              <tr key={m.module} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-semibold text-slate-800">{m.module}</td>
                <td className="px-4 py-3 text-slate-500">{m.project}</td>
                <td className="px-4 py-3 text-center font-medium">{m.total}</td>
                <td className="px-4 py-3 text-center text-green-600 font-semibold">{m.completed}</td>
                <td className="px-4 py-3 text-center">
                  <span className={cn("font-semibold", m.delayed > 0 ? "text-red-600" : "text-slate-400")}>{m.delayed}</span>
                </td>
                <td className="px-4 py-3 text-center">{m.hours}h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-72">
          <h4 className="text-sm font-bold text-slate-700 mb-4 text-center">Module Distribution</h4>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => [`${v} Tasks`, "Count"]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-72">
          <h4 className="text-sm font-bold text-slate-700 mb-4">Module Completion</h4>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 5, right: 10, left: -15, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip cursor={{ fill: "#f8fafc" }} />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              <Bar dataKey="Completed" stackId="a" fill="#10b981" />
              <Bar dataKey="Remaining" stackId="a" fill="#94a3b8" />
              <Bar dataKey="Delayed" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
