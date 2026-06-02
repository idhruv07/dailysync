// src/components/widgets/admin/ProjectWiseView.jsx
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Folder } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import TaskCardsView from "./TaskCardsView";

export default function ProjectWiseView({ tasks, updates }) {
  const [expandedProjects, setExpandedProjects] = useState({});

  const toggleProject = (proj) => {
    setExpandedProjects(prev => ({ ...prev, [proj]: !prev[proj] }));
  };

  const groupedTasks = useMemo(() => {
    const groups = {};
    tasks.forEach(t => {
      const p = t.projectName || "Unassigned";
      if (!groups[p]) groups[p] = { name: p, tasks: [], completed: 0, delayed: 0 };
      groups[p].tasks.push(t);
      if (t.status === "Done") groups[p].completed++;
      if (t.pdcMissed && t.status !== "Done") groups[p].delayed++;
    });

    return Object.values(groups).sort((a, b) => b.tasks.length - a.tasks.length);
  }, [tasks]);

  if (groupedTasks.length === 0) {
    return <div className="text-center text-slate-500 py-12">No projects found.</div>;
  }

  return (
    <div className="space-y-6">
      {groupedTasks.map(group => {
        const isExpanded = expandedProjects[group.name];
        const percent = group.tasks.length === 0 ? 0 : Math.round((group.completed / group.tasks.length) * 100);
        
        // Chart data
        const chartData = group.tasks.map(t => ({
          name: t.title.substring(0, 15) + "...",
          completion: t.completion || 0
        }));

        return (
          <div key={group.name} className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-sm">
             <button 
                onClick={() => toggleProject(group.name)}
                className="w-full flex items-center justify-between p-5 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
             >
                <div className="flex items-center gap-4">
                   {isExpanded ? <ChevronDown className="h-5 w-5 text-slate-400" /> : <ChevronRight className="h-5 w-5 text-slate-400" />}
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><Folder className="h-5 w-5" /></div>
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
                   <div className="text-sm font-medium text-slate-500 mb-1">Project Completion</div>
                   <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                         <div className="h-full bg-blue-500" style={{ width: `${percent}%` }}></div>
                      </div>
                      <span className="font-bold text-slate-700">{percent}%</span>
                   </div>
                </div>
             </button>

             {isExpanded && (
                <div className="p-5 border-t border-slate-200 space-y-6">
                   {/* Chart */}
                   {chartData.length > 0 && (
                     <div className="h-64 border border-slate-100 rounded-xl p-4 bg-white">
                        <h4 className="text-sm font-semibold text-slate-600 mb-4 text-center">Task Completion Overview</h4>
                        <ResponsiveContainer width="100%" height="100%">
                           <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 25, left: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis dataKey="name" tick={{fontSize: 10}} angle={-45} textAnchor="end" />
                              <YAxis domain={[0, 100]} tick={{fontSize: 12}} />
                              <Tooltip cursor={{fill: '#f8fafc'}} />
                              <Bar dataKey="completion" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                           </BarChart>
                        </ResponsiveContainer>
                     </div>
                   )}
                   
                   {/* Tasks list reusing TaskCardsView */}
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
