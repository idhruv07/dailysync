// src/components/widgets/admin/TaskCardsView.jsx
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ChevronDown, ChevronRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import TaskDetailModal from "@/components/modals/TaskDetailModal";

export default function TaskCardsView({ tasks, updates }) {
  const [expandedTasks, setExpandedTasks] = useState({});
  const [selectedTask, setSelectedTask] = useState(null);

  const toggleTask = (taskId) => {
    setExpandedTasks(prev => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      // delayed first
      const aDelayed = a.pdcMissed && a.status !== "Done";
      const bDelayed = b.pdcMissed && b.status !== "Done";
      if (aDelayed && !bDelayed) return -1;
      if (!aDelayed && bDelayed) return 1;
      // then by pdc
      const pdcA = a.pdc?.toDate ? a.pdc.toDate() : new Date(0);
      const pdcB = b.pdc?.toDate ? b.pdc.toDate() : new Date(0);
      return pdcA - pdcB;
    });
  }, [tasks]);

  if (sortedTasks.length === 0) {
    return <div className="text-center text-slate-500 py-12">No tasks found for the selected filters.</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {sortedTasks.map((task) => {
        const isDelayed = task.pdcMissed && task.status !== "Done";
        const isExpanded = expandedTasks[task.id];
        const taskUpdates = updates.filter(u => u.taskId === task.id).sort((a,b) => b.date - a.date);

        return (
          <div 
            key={task.id} 
            className={cn(
              "border rounded-xl bg-white shadow-sm overflow-hidden flex flex-col",
              isDelayed ? "border-l-4 border-l-red-500" : "border-slate-200"
            )}
          >
            <div className="p-5 flex-1">
              <div className="flex justify-between items-start mb-3">
                <button 
                  onClick={() => setSelectedTask(task)} 
                  className="font-semibold text-lg text-slate-800 leading-tight text-left hover:text-primary hover:underline"
                >
                  {task.title}
                </button>
                {isDelayed && (
                  <span className="shrink-0 bg-red-100 text-red-700 px-2 py-0.5 rounded text-xs font-bold">OVERDUE</span>
                )}
              </div>
              <p className="text-sm text-slate-600 mb-4 line-clamp-2">{task.description}</p>
              
              <div className="grid grid-cols-2 gap-y-2 text-xs text-slate-500 mb-4">
                <div>Project: <span className="font-medium text-slate-800">{task.projectName || "-"}</span></div>
                <div>Module: <span className="font-medium text-slate-800">{task.module || "-"}</span></div>
                <div>Sprint: <span className="font-medium text-slate-800">{task.sprint || "-"}</span></div>
                <div>PDC: <span className={cn("font-medium", isDelayed ? "text-red-600" : "text-slate-800")}>{task.pdc?.toDate ? format(task.pdc.toDate(), "MMM d, yyyy") : "-"}</span></div>
                <div>Status: <span className="font-medium text-slate-800">{task.status}</span></div>
                <div>Priority: <span className="font-medium text-slate-800">{task.priority || "Low"}</span></div>
              </div>

              {/* Progress */}
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-600">
                <span>Completion</span>
                <span>{task.completion || 0}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${task.completion || 0}%` }}></div>
              </div>
            </div>

            {/* Updates Accordion */}
            <div className="border-t border-slate-100 bg-slate-50">
              <button 
                onClick={() => toggleTask(task.id)}
                className="w-full flex items-center justify-between p-3 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {taskUpdates.length} Updates Logged
                </div>
                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
              
              {isExpanded && (
                <div className="p-3 pt-0 space-y-3 max-h-64 overflow-y-auto">
                  {taskUpdates.length === 0 ? (
                    <div className="text-xs text-slate-500 text-center py-2">No updates yet.</div>
                  ) : (
                    taskUpdates.map(u => (
                      <div key={u.id} className="bg-white border border-slate-200 rounded p-3 text-xs">
                        <div className="font-semibold text-slate-700 mb-1">
                          {u.date?.toDate ? format(u.date.toDate(), "MMM d, yyyy") : "-"} 
                          <span className="font-normal text-slate-500 ml-2">({u.hoursSpent || 0} hrs)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                           <div><span className="text-slate-500 font-medium">Done:</span> {u.yesterdayWork}</div>
                           <div><span className="text-slate-500 font-medium">Plan:</span> {u.todayPlan}</div>
                        </div>
                        {u.blockers && (
                          <div className="mt-2 text-red-600 bg-red-50 p-1.5 rounded">
                            <span className="font-medium">Blocker:</span> {u.blockers}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
      
      {selectedTask && (
        <TaskDetailModal taskId={selectedTask.id} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}
