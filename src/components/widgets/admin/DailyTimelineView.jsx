// src/components/widgets/admin/DailyTimelineView.jsx
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ChevronDown, ChevronRight, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import TaskDetailModal from "@/components/modals/TaskDetailModal";

export default function DailyTimelineView({ tasks, updates }) {
  const [expandedDates, setExpandedDates] = useState({});
  const [selectedTask, setSelectedTask] = useState(null);

  const toggleDate = (dateStr) => {
    setExpandedDates(prev => ({ ...prev, [dateStr]: !prev[dateStr] }));
  };

  // Group updates by date string (YYYY-MM-DD)
  const groupedUpdates = useMemo(() => {
    const groups = {};
    updates.forEach(u => {
      const d = u.date?.toDate ? u.date.toDate() : new Date(u.date);
      const dateStr = format(d, "yyyy-MM-dd");
      if (!groups[dateStr]) {
        groups[dateStr] = { date: d, updates: [], totalHours: 0 };
      }
      groups[dateStr].updates.push(u);
      groups[dateStr].totalHours += Number(u.hoursSpent || 0);
    });

    // Sort by date desc
    return Object.entries(groups)
      .sort((a, b) => b[1].date - a[1].date)
      .map(([dateStr, data]) => ({ dateStr, ...data }));
  }, [updates]);

  if (groupedUpdates.length === 0) {
    return <div className="text-center text-slate-500 py-12">No timeline data available for the selected filters.</div>;
  }

  return (
    <div className="space-y-4">
      {groupedUpdates.map((group) => {
        const isExpanded = expandedDates[group.dateStr];
        return (
          <div key={group.dateStr} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
            <button
              onClick={() => toggleDate(group.dateStr)}
              className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
            >
              <div className="flex items-center gap-4">
                {isExpanded ? <ChevronDown className="h-5 w-5 text-slate-500" /> : <ChevronRight className="h-5 w-5 text-slate-500" />}
                <div>
                  <div className="font-semibold text-slate-800">
                    {format(group.date, "MMMM d, yyyy")} <span className="text-slate-500 font-normal">({format(group.date, "EEEE")})</span>
                  </div>
                  <div className="text-sm text-slate-500 flex gap-4 mt-1">
                    <span>{group.updates.length} tasks updated</span>
                    <span>{group.totalHours} hours logged</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {group.updates.length > 0 ? (
                  <span className="flex items-center text-sm font-medium text-green-600 bg-green-50 px-3 py-1 rounded-full">
                    <CheckCircle2 className="h-4 w-4 mr-1.5" /> Submitted
                  </span>
                ) : (
                  <span className="flex items-center text-sm font-medium text-red-600 bg-red-50 px-3 py-1 rounded-full">
                    <XCircle className="h-4 w-4 mr-1.5" /> Missing
                  </span>
                )}
              </div>
            </button>

            {isExpanded && (
              <div className="p-4 border-t border-slate-200 space-y-4 bg-white">
                {group.updates.map((update) => {
                  const task = tasks.find(t => t.id === update.taskId);
                  if (!task) return null; // Task might be filtered out

                  const isPdcMissed = task.pdcMissed && task.status !== "Done";

                  return (
                    <div key={update.id} className="border border-slate-100 rounded p-4 bg-slate-50/50">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <button 
                            onClick={() => setSelectedTask(task)} 
                            className="font-semibold text-slate-800 text-left hover:text-primary hover:underline"
                          >
                            {task.title}
                          </button>
                          <div className="text-xs text-slate-500 flex gap-3 mt-1">
                            <span>Project: <span className="font-medium text-slate-700">{task.projectName || "N/A"}</span></span>
                            <span>Module: <span className="font-medium text-slate-700">{task.module || "N/A"}</span></span>
                            <span>Sprint: <span className="font-medium text-slate-700">{task.sprint || "N/A"}</span></span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                           <div className="flex gap-2">
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-200 text-slate-700">{task.status}</span>
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-200 text-slate-700">{task.priority || "Low"}</span>
                           </div>
                           <span className={cn("text-xs font-medium", isPdcMissed ? "text-red-600" : "text-slate-500")}>
                             PDC: {task.pdc?.toDate ? format(task.pdc.toDate(), "MMM d, yyyy") : "N/A"}
                           </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mt-3 border-t border-slate-200 pt-3">
                         <div>
                            <span className="block text-xs font-semibold text-slate-500 mb-1">Yesterday's Work</span>
                            <p className="text-slate-700">{update.yesterdayWork}</p>
                         </div>
                         <div>
                            <span className="block text-xs font-semibold text-slate-500 mb-1">Today's Plan</span>
                            <p className="text-slate-700">{update.todayPlan}</p>
                         </div>
                         {update.blockers && (
                           <div className="col-span-full">
                              <span className="block text-xs font-semibold text-red-500 mb-1">Blockers</span>
                              <p className="text-slate-700 bg-red-50 p-2 rounded">{update.blockers}</p>
                           </div>
                         )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      
      {selectedTask && (
        <TaskDetailModal taskId={selectedTask.id} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}
