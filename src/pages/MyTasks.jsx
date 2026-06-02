import { useMemo } from "react";
import { useMyTasks } from "@/hooks/useTasks";
import useAuthStore from "@/store/authStore";
import { Skeleton } from "@/components/ui/skeleton";
import { format, isWithinInterval } from "date-fns";
import SearchFilter from "@/components/SearchFilter";
import useFilterStore from "@/store/filterStore";
import { ClipboardList } from "lucide-react";
import TaskDetailModal from "@/components/modals/TaskDetailModal";
import { useState } from "react";

export default function MyTasks() {
  const { user } = useAuthStore();
  const { tasks, loading } = useMyTasks(user?.uid);
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const { filters } = useFilterStore();

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (filters.project && t.projectName !== filters.project) return false;
      if (filters.sprint && t.sprint !== filters.sprint) return false;
      if (filters.status && t.status !== filters.status) return false;
      if (filters.priority && t.priority !== filters.priority) return false;
      if (filters.dateRange?.from && filters.dateRange?.to) {
        if (!t.pdc) return false;
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : new Date(t.pdc);
        if (!isWithinInterval(pdc, { start: filters.dateRange.from, end: filters.dateRange.to })) return false;
      }
      return true;
    });
  }, [tasks, filters]);

  const uniqueProjects = Array.from(new Set(tasks.map(t => t.projectName).filter(Boolean)));
  const uniqueSprints = Array.from(new Set(tasks.map(t => t.sprint).filter(Boolean)));

  return (
    <div className="p-6">
      <div className="mb-6 animate-fade-in">
        <h2 className="text-2xl font-semibold text-slate-800">My Tasks</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          View all your assigned tasks
        </p>
      </div>

      <SearchFilter availableProjects={uniqueProjects} availableSprints={uniqueSprints} />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto animate-fade-in delay-[50ms]">
        <div className="min-w-[800px]">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium sticky left-0 bg-slate-50 z-10">Task</th>
                <th className="px-6 py-3 font-medium">Project</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">PDC</th>
                <th className="px-6 py-3 font-medium text-right">% Done</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i}>
                    <td className="px-6 py-4 sticky left-0 bg-white"><Skeleton className="h-5 w-48" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-5 w-24" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-5 w-20" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-5 w-24" /></td>
                    <td className="px-6 py-4 flex justify-end"><Skeleton className="h-5 w-12" /></td>
                  </tr>
                ))
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <ClipboardList className="h-12 w-12 mb-4 opacity-50 text-slate-400" />
                      <p>No tasks found matching your criteria.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTasks.map(t => (
                  <tr 
                    key={t.id} 
                    className="hover:bg-slate-50/50 transition-colors cursor-pointer"
                    onClick={() => setSelectedTaskId(t.id)}
                  >
                    <td className="px-6 py-4 font-medium text-slate-800 sticky left-0 bg-white group-hover:bg-slate-50/50">{t.title}</td>
                    <td className="px-6 py-4">{t.projectName}</td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {t.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">{t.pdc?.toDate ? format(t.pdc.toDate(), "MMM d, yyyy") : "—"}</td>
                    <td className="px-6 py-4 text-right font-medium">{t.completionPercent || t.completion || 0}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      {selectedTaskId && (
        <TaskDetailModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      )}
    </div>
  );
}
