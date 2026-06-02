import { useState, useMemo } from "react";
import { format, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";
import { ArrowUpDown, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { utils as xlsxUtils, writeFile } from "xlsx";
import TaskDetailModal from "@/components/modals/TaskDetailModal";

const SortHeader = ({ label, sortK, sortKey, toggleSort }) => (
  <th className="px-4 py-3 font-semibold cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => toggleSort(sortK)}>
    <div className="flex items-center gap-1">
      {label}
      <ArrowUpDown className={cn("h-3 w-3", sortKey === sortK ? "text-primary" : "text-slate-300")} />
    </div>
  </th>
);

export default function DelayedTasksTab({ tasks, updates }) {
  const [sortKey, setSortKey] = useState("daysOverdue");
  const [sortDir, setSortDir] = useState("desc");
  const [selectedTask, setSelectedTask] = useState(null);

  const delayedTasks = useMemo(() => {
    return tasks
      .filter((t) => t.pdcMissed && t.status !== "Done")
      .map((t) => {
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : null;
        const daysOverdue = pdc ? differenceInDays(new Date(), pdc) : 0;
        const taskUpdates = updates.filter((u) => u.taskId === t.id).sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
        const lastUpdate = taskUpdates[0];
        const lastUpdateDate = lastUpdate?.date?.toDate ? format(lastUpdate.date.toDate(), "MMM dd, yyyy") : "Never";
        const reason = lastUpdate?.blockers || lastUpdate?.remarks || "No reason logged";
        return { ...t, pdc, daysOverdue, lastUpdateDate, reason };
      })
      .sort((a, b) => {
        let aVal = a[sortKey], bVal = b[sortKey];
        if (typeof aVal === "string") aVal = aVal.toLowerCase();
        if (typeof bVal === "string") bVal = bVal.toLowerCase();
        if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
        if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
  }, [tasks, updates, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  };

  const exportExcel = () => {
    const rows = delayedTasks.map((t) => ({
      "Task": t.title,
      "User": t.userName,
      "Project": t.projectName,
      "Module": t.module,
      "PDC Date": t.pdc ? format(t.pdc, "yyyy-MM-dd") : "N/A",
      "Days Overdue": t.daysOverdue,
      "Status": t.status,
      "Last Updated": t.lastUpdateDate,
      "Reason": t.reason,
    }));
    const ws = xlsxUtils.json_to_sheet(rows);
    const wb = xlsxUtils.book_new();
    xlsxUtils.book_append_sheet(wb, ws, "Delayed Tasks");
    writeFile(wb, "delayed_tasks.xlsx");
  };



  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-700">{delayedTasks.length} Delayed Tasks</span>
          {delayedTasks.length > 0 && (
            <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">!</span>
          )}
        </div>
        <Button size="sm" variant="outline" onClick={exportExcel} className="h-8 text-xs gap-1">
          <Download className="h-3.5 w-3.5" /> Export Excel
        </Button>
      </div>

      {delayedTasks.length === 0 ? (
        <div className="text-center text-green-600 py-20 bg-green-50 rounded-xl border border-green-200">
          🎉 No delayed tasks for current filters!
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
          <table className="w-full text-left text-sm text-slate-600 bg-white">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Task</th>
                <SortHeader label="User" sortK="userName" sortKey={sortKey} toggleSort={toggleSort} />
                <SortHeader label="Project" sortK="projectName" sortKey={sortKey} toggleSort={toggleSort} />
                <th className="px-4 py-3 font-semibold">Module</th>
                <SortHeader label="PDC Date" sortK="pdc" sortKey={sortKey} toggleSort={toggleSort} />
                <SortHeader label="Days Overdue" sortK="daysOverdue" sortKey={sortKey} toggleSort={toggleSort} />
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Last Update</th>
                <th className="px-4 py-3 font-semibold">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {delayedTasks.map((t) => (
                <tr key={t.id} className="hover:bg-red-50/30 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-800 max-w-[180px] truncate">
                    <button 
                      onClick={() => setSelectedTask(t)}
                      className="hover:text-primary hover:underline text-left truncate w-full"
                      title={t.title}
                    >
                      {t.title}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-medium">{t.userName}</td>
                  <td className="px-4 py-3 text-slate-500">{t.projectName || "—"}</td>
                  <td className="px-4 py-3 text-slate-500">{t.module || "—"}</td>
                  <td className="px-4 py-3 text-red-600 font-medium">
                    {t.pdc ? format(t.pdc, "MMM dd, yyyy") : "N/A"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn(
                      "font-bold px-2 py-0.5 rounded text-xs",
                      t.daysOverdue > 14 ? "bg-red-700 text-white" :
                      t.daysOverdue > 7 ? "bg-red-500 text-white" : "bg-red-100 text-red-700"
                    )}>{t.daysOverdue}d</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs">{t.status}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{t.lastUpdateDate}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-[200px] truncate" title={t.reason}>{t.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedTask && (
        <TaskDetailModal taskId={selectedTask.id} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}
