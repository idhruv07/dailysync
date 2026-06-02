// src/components/widgets/admin/ModuleWiseView.jsx
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Layers } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import TaskCardsView from "./TaskCardsView";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];

export default function ModuleWiseView({ tasks, updates }) {
  const [expandedModules, setExpandedModules] = useState({});

  const toggleModule = (mod) => {
    setExpandedModules(prev => ({ ...prev, [mod]: !prev[mod] }));
  };

  const groupedTasks = useMemo(() => {
    const groups = {};
    tasks.forEach(t => {
      const m = t.module || "Unassigned";
      if (!groups[m]) groups[m] = { name: m, tasks: [], completed: 0, delayed: 0 };
      groups[m].tasks.push(t);
      if (t.status === "Done") groups[m].completed++;
      if (t.pdcMissed && t.status !== "Done") groups[m].delayed++;
    });

    return Object.values(groups).sort((a, b) => b.tasks.length - a.tasks.length);
  }, [tasks]);

  const pieData = useMemo(() => {
    return groupedTasks.map(g => ({
      name: g.name,
      value: g.tasks.length
    }));
  }, [groupedTasks]);

  if (groupedTasks.length === 0) {
    return <div className="text-center text-slate-500 py-12">No modules found.</div>;
  }

  return (
    <div className="space-y-6">
      {/* Global Pie Chart for Modules */}
      {pieData.length > 0 && (
        <div className="border border-slate-200 rounded-xl bg-white p-6 shadow-sm mb-8">
           <h3 className="font-bold text-slate-800 mb-6 text-center">Task Distribution Across Modules</h3>
           <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                    <Pie 
                      data={pieData} 
                      cx="50%" 
                      cy="50%" 
                      labelLine={false}
                      outerRadius={100} 
                      fill="#8884d8" 
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                       {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                       ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} Tasks`, 'Count']} />
                    <Legend />
                 </PieChart>
              </ResponsiveContainer>
           </div>
        </div>
      )}

      {groupedTasks.map(group => {
        const isExpanded = expandedModules[group.name];
        const percent = group.tasks.length === 0 ? 0 : Math.round((group.completed / group.tasks.length) * 100);

        return (
          <div key={group.name} className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-sm">
             <button 
                onClick={() => toggleModule(group.name)}
                className="w-full flex items-center justify-between p-5 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
             >
                <div className="flex items-center gap-4">
                   {isExpanded ? <ChevronDown className="h-5 w-5 text-slate-400" /> : <ChevronRight className="h-5 w-5 text-slate-400" />}
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><Layers className="h-5 w-5" /></div>
                      <div>
                         <h3 className="font-bold text-slate-800 text-lg">{group.name}</h3>
                         <div className="text-sm text-slate-500 flex gap-4 mt-1">
                            <span>{group.tasks.length} tasks</span>
                            <span>{group.completed} completed</span>
                            <span className={group.delayed > 0 ? "text-red-500 font-medium" : ""}>{group.delayed} delayed</span>
                         </div>
                      </div>
                   </div>
                </div>
                <div className="text-right">
                   <div className="text-sm font-medium text-slate-500 mb-1">Module Completion</div>
                   <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                         <div className="h-full bg-emerald-500" style={{ width: `${percent}%` }}></div>
                      </div>
                      <span className="font-bold text-slate-700">{percent}%</span>
                   </div>
                </div>
             </button>

             {isExpanded && (
                <div className="p-5 border-t border-slate-200 space-y-6">
                   <div>
                      <h4 className="text-sm font-semibold text-slate-600 mb-4">Tasks in {group.name}</h4>
                      <TaskCardsView tasks={group.tasks} updates={updates} />
                   </div>
                </div>
             )}
          </div>
        )
      })}
    </div>
  );
}
