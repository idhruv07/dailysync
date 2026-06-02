// src/components/widgets/admin/PerformanceView.jsx
import { useMemo } from "react";
import { format, eachDayOfInterval, startOfMonth, endOfMonth, isSameDay, isWeekend } from "date-fns";
import { 
  BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, ReferenceLine 
} from "recharts";
import { cn } from "@/lib/utils";
import useUserDetailFilterStore from "@/store/userDetailFilterStore";

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#64748b"];

export default function PerformanceView({ tasks, updates }) {
  const { filters } = useUserDetailFilterStore();

  // Heatmap Data
  const heatmapData = useMemo(() => {
    const targetMonth = filters.month ? new Date(`${filters.month}-01`) : new Date();
    const start = startOfMonth(targetMonth);
    const end = endOfMonth(targetMonth);
    const days = eachDayOfInterval({ start, end });

    return days.map(day => {
      const isWknd = isWeekend(day);
      const dayUpdates = updates.filter(u => {
        const d = u.date?.toDate ? u.date.toDate() : new Date(u.date);
        return isSameDay(d, day);
      });
      
      let status = "none";
      if (dayUpdates.length > 0) {
        status = "submitted";
        // Check if any were submitted late (e.g. after 10am next day, simplified here based on submittedAt)
        // For simplicity, we just mark as submitted
      } else if (isWknd) {
        status = "weekend";
      } else if (day < new Date()) {
        status = "missed";
      }
      return { date: day, status, count: dayUpdates.length };
    });
  }, [updates, filters.month]);

  // Hours Logged Data
  const hoursData = useMemo(() => {
    const groups = {};
    updates.forEach(u => {
      const d = u.date?.toDate ? u.date.toDate() : new Date(u.date);
      const dateStr = format(d, "MMM dd");
      if (!groups[dateStr]) groups[dateStr] = { date: dateStr, hours: 0 };
      groups[dateStr].hours += Number(u.hoursSpent || 0);
    });
    return Object.values(groups).sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [updates]);

  // Status Breakdown Data
  const statusData = useMemo(() => {
    const counts = { "Backlog": 0, "To Do": 0, "In Progress": 0, "Review": 0, "Testing": 0, "Done": 0 };
    tasks.forEach(t => {
      if (counts[t.status] !== undefined) counts[t.status]++;
    });
    return Object.entries(counts).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  }, [tasks]);

  // PDC Accuracy Data
  const pdcData = useMemo(() => {
    let onTime = 0, delayed = 0;
    const table = tasks.map(t => {
      let state = "Pending";
      if (t.status === "Done") {
        if (t.pdcMissed) { state = "Delayed"; delayed++; }
        else { state = "On Time"; onTime++; }
      } else {
        if (t.pdcMissed) state = "Overdue";
      }
      if (!t.pdc) { state = "No PDC"; }
      
      return { id: t.id, title: t.title, pdc: t.pdc, state };
    });
    const hitRate = (onTime + delayed) > 0 ? Math.round((onTime / (onTime + delayed)) * 100) : 0;
    return { table, hitRate, onTime, delayed };
  }, [tasks]);

  // Blocker Frequency Data
  const blockerData = useMemo(() => {
    const counts = {};
    updates.forEach(u => {
      if (u.blockers && u.blockers.trim()) {
        const b = u.blockers.trim();
        counts[b] = (counts[b] || 0) + 1;
      }
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name: name.substring(0,20) + (name.length>20?"...":""), count }));
  }, [updates]);

  // Sprint Performance Data
  const sprintData = useMemo(() => {
    const groups = {};
    tasks.forEach(t => {
      const s = t.sprint || "No Sprint";
      if (!groups[s]) groups[s] = { name: s, assigned: 0, completed: 0, delayed: 0 };
      groups[s].assigned++;
      if (t.status === "Done") groups[s].completed++;
      if (t.pdcMissed && t.status !== "Done") groups[s].delayed++;
    });
    return Object.values(groups).sort((a, b) => b.assigned - a.assigned);
  }, [tasks]);


  return (
    <div className="space-y-12">
      {/* 1. Daily Submission Heatmap */}
      <section>
        <h3 className="text-lg font-bold text-slate-800 mb-4">Daily Submission Heatmap</h3>
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <div className="grid grid-cols-7 gap-2">
             {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
               <div key={d} className="text-center text-xs font-medium text-slate-500 mb-2">{d}</div>
             ))}
             {heatmapData.map((d, i) => (
               <div 
                 key={i} 
                 title={`${format(d.date, "MMM dd")}: ${d.status}`}
                 className={cn(
                   "h-10 rounded-md flex items-center justify-center text-xs font-medium cursor-help transition-transform hover:scale-110",
                   d.status === "submitted" ? "bg-green-500 text-white" :
                   d.status === "missed" ? "bg-red-500 text-white" :
                   d.status === "weekend" ? "bg-slate-100 text-slate-400" : "bg-slate-50 text-slate-300"
                 )}
                 style={i === 0 ? { gridColumnStart: d.date.getDay() + 1 } : {}}
               >
                  {format(d.date, "d")}
               </div>
             ))}
          </div>
          <div className="flex gap-4 mt-6 justify-center text-xs text-slate-500">
             <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-green-500"></span> Submitted</span>
             <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500"></span> Missed</span>
             <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-slate-100"></span> Weekend/Holiday</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 2. Task Status Breakdown */}
        <section>
          <h3 className="text-lg font-bold text-slate-800 mb-4">Task Status Breakdown</h3>
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm h-80">
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value">
                    {statusData.map((e, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} Tasks`, 'Count']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="flex h-full items-center justify-center text-slate-400">No data</div>}
          </div>
        </section>

        {/* 3. Hours Logged */}
        <section>
          <h3 className="text-lg font-bold text-slate-800 mb-4">Hours Logged Trend</h3>
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm h-80">
            {hoursData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hoursData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{fontSize: 12}} />
                  <YAxis tick={{fontSize: 12}} />
                  <Tooltip />
                  <ReferenceLine y={8} stroke="red" strokeDasharray="3 3" label={{ position: 'top', value: '8h Target', fill: 'red', fontSize: 10 }} />
                  <Bar dataKey="hours" fill="#8b5cf6" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="flex h-full items-center justify-center text-slate-400">No data</div>}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 4. PDC Accuracy */}
        <section>
          <h3 className="text-lg font-bold text-slate-800 mb-4">PDC Accuracy <span className="ml-2 text-sm font-normal text-slate-500">({pdcData.hitRate}% Hit Rate)</span></h3>
          <div className="bg-white border border-slate-200 rounded-xl p-0 shadow-sm overflow-hidden">
             <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                   <tr>
                      <th className="px-4 py-3">Task</th>
                      <th className="px-4 py-3">PDC</th>
                      <th className="px-4 py-3">Status</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                   {pdcData.table.slice(0,10).map((t) => (
                      <tr key={t.id}>
                         <td className="px-4 py-3 font-medium text-slate-800 truncate max-w-[200px]">{t.title}</td>
                         <td className="px-4 py-3">{t.pdc?.toDate ? format(t.pdc.toDate(), "MMM dd, yy") : "-"}</td>
                         <td className="px-4 py-3">
                           <span className={cn(
                              "px-2 py-0.5 rounded text-xs font-medium",
                              t.state === "On Time" ? "bg-green-100 text-green-700" :
                              t.state === "Delayed" || t.state === "Overdue" ? "bg-red-100 text-red-700" :
                              "bg-slate-100 text-slate-600"
                           )}>{t.state}</span>
                         </td>
                      </tr>
                   ))}
                </tbody>
             </table>
             {pdcData.table.length > 10 && <div className="p-3 text-center text-xs text-slate-500 bg-slate-50 border-t border-slate-100">Showing 10 of {pdcData.table.length} tasks</div>}
          </div>
        </section>

        {/* 5. Blocker Frequency */}
        <section>
          <h3 className="text-lg font-bold text-slate-800 mb-4">Top Blockers Logged</h3>
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm h-80">
            {blockerData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={blockerData} margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" tick={{fontSize: 12}} width={100} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#ef4444" radius={[0,4,4,0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="flex h-full items-center justify-center text-slate-400">No blockers recorded</div>}
          </div>
        </section>
      </div>

      {/* 6. Sprint Performance Table */}
      <section>
        <h3 className="text-lg font-bold text-slate-800 mb-4">Sprint Performance</h3>
        <div className="bg-white border border-slate-200 rounded-xl p-0 shadow-sm overflow-hidden">
           <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                 <tr>
                    <th className="px-4 py-3">Sprint</th>
                    <th className="px-4 py-3 text-center">Assigned</th>
                    <th className="px-4 py-3 text-center">Completed</th>
                    <th className="px-4 py-3 text-center">Delayed</th>
                    <th className="px-4 py-3 text-right">Completion Rate</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                 {sprintData.map((s) => {
                   const rate = s.assigned > 0 ? Math.round((s.completed / s.assigned) * 100) : 0;
                   return (
                    <tr key={s.name}>
                       <td className="px-4 py-3 font-medium text-slate-800">{s.name}</td>
                       <td className="px-4 py-3 text-center">{s.assigned}</td>
                       <td className="px-4 py-3 text-center text-green-600 font-medium">{s.completed}</td>
                       <td className="px-4 py-3 text-center text-red-600 font-medium">{s.delayed}</td>
                       <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                             <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div className="h-full bg-primary" style={{width: `${rate}%`}}></div>
                             </div>
                             <span className="font-bold text-slate-700 w-8">{rate}%</span>
                          </div>
                       </td>
                    </tr>
                   );
                 })}
                 {sprintData.length === 0 && (
                   <tr><td colSpan="5" className="px-4 py-8 text-center text-slate-500">No sprint data available.</td></tr>
                 )}
              </tbody>
           </table>
        </div>
      </section>
    </div>
  );
}
