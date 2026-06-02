// src/components/analytics/tabs/ProjectWiseTab.jsx
import { cn } from "@/lib/utils";
import useMasterFilterStore from "@/store/masterFilterStore";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, Legend,
} from "recharts";

export default function ProjectWiseTab({ projectSummaries }) {
  const { setFilter, applyFilters } = useMasterFilterStore();

  const handleProjectClick = (project) => {
    setFilter("projects", [project]);
    applyFilters();
  };

  const chartData = projectSummaries.map((p) => ({
    name: p.project.substring(0, 12),
    Total: p.total,
    Completed: p.completed,
    Delayed: p.delayed,
  }));

  if (!projectSummaries.length) {
    return <div className="text-center text-slate-400 py-20">No project data for current filters.</div>;
  }

  return (
    <div className="space-y-8">
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 bg-white">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Project</th>
              <th className="px-4 py-3 text-center font-semibold">Total</th>
              <th className="px-4 py-3 text-center font-semibold">Users</th>
              <th className="px-4 py-3 text-center font-semibold text-green-700">Done</th>
              <th className="px-4 py-3 text-center font-semibold text-red-700">Delayed</th>
              <th className="px-4 py-3 text-center font-semibold">Hours</th>
              <th className="px-4 py-3 font-semibold">Sprints</th>
              <th className="px-4 py-3 text-right font-semibold">Avg %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {projectSummaries.map((p) => (
              <tr key={p.project} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-semibold text-primary">
                  <button onClick={() => handleProjectClick(p.project)} className="hover:underline text-left">
                    {p.project}
                  </button>
                </td>
                <td className="px-4 py-3 text-center font-medium">{p.total}</td>
                <td className="px-4 py-3 text-center">{p.users}</td>
                <td className="px-4 py-3 text-center text-green-600 font-semibold">{p.completed}</td>
                <td className="px-4 py-3 text-center">
                  <span className={cn("font-semibold", p.delayed > 0 ? "text-red-600" : "text-slate-400")}>{p.delayed}</span>
                </td>
                <td className="px-4 py-3 text-center">{p.hours}h</td>
                <td className="px-4 py-3 text-xs text-slate-500 max-w-[120px] truncate">{p.sprint || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: `${p.avgCompletion}%` }} />
                    </div>
                    <span className="font-semibold">{p.avgCompletion}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 h-80">
        <h4 className="text-sm font-bold text-slate-700 mb-4">Project Task Distribution</h4>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip cursor={{ fill: "#f8fafc" }} />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar dataKey="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Delayed" fill="#ef4444" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Total" fill="#94a3b8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
