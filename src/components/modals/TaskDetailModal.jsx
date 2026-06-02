// src/components/modals/TaskDetailModal.jsx
import { useState } from "react";
import { format } from "date-fns";
import { 
  X, Clock, AlertTriangle, Calendar, CheckCircle2, 
  ChevronDown, ChevronRight, Save 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  useTaskById, useTaskDailyHistory, useTaskPDCLog, updateTaskField 
} from "@/hooks/useTaskDetail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "react-router-dom";
import useAuthStore from "@/store/authStore";

export default function TaskDetailModal({ taskId, onClose }) {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { task, loading: taskLoading } = useTaskById(taskId);
  const { updates, loading: updatesLoading } = useTaskDailyHistory(taskId);
  const { pdcLog } = useTaskPDCLog(taskId);

  const [expandedDates, setExpandedDates] = useState({});
  const [adminNoteText, setAdminNoteText] = useState("");
  
  if (taskLoading || !task) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm">
        <div className="w-full md:w-[600px] bg-slate-50 h-full shadow-2xl flex items-center justify-center animate-in slide-in-from-right duration-300">
           <span className="text-slate-500 animate-pulse">Loading task details...</span>
        </div>
      </div>
    );
  }

  const isDelayed = task.pdcMissed && task.status !== "Done";
  
  // PDC timeline calculation
  const createdDate = task.createdAt?.toDate ? task.createdAt.toDate() : new Date();
  const originalPdcDate = pdcLog.length > 0 ? (pdcLog[pdcLog.length - 1].oldPdc?.toDate ? pdcLog[pdcLog.length - 1].oldPdc.toDate() : null) : (task.pdc?.toDate ? task.pdc.toDate() : null);
  const currentPdcDate = task.pdc?.toDate ? task.pdc.toDate() : null;
  
  const doneUpdate = updates.find(u => u.yesterdayWork?.toLowerCase().includes("completed") || (task.status === "Done" && updates[0]?.id === u.id));
  const doneDate = task.completedAt?.toDate ? task.completedAt.toDate() : (doneUpdate?.date?.toDate ? doneUpdate.date.toDate() : (task.status === "Done" ? new Date() : null));

  const totalHoursLog = updates.reduce((acc, u) => acc + Number(u.hoursSpent || 0), 0);

  const allBlockers = updates
    .filter(u => u.blockers && u.blockers.trim() !== "")
    .map(u => ({
      date: u.date?.toDate ? u.date.toDate() : new Date(),
      text: u.blockers
    }));

  const handleUpdate = async (field, value) => {
    await updateTaskField(taskId, field, value);
  };

  const handleAddNote = async () => {
    if (!adminNoteText.trim()) return;
    await updateTaskField(taskId, "adminNotes", adminNoteText.trim());
    setAdminNoteText("");
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
      <div className="w-full md:w-[600px] bg-slate-50 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-white border-b border-slate-200 shrink-0">
          <div>
             <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className={cn(
                   "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                   task.status === "Done" ? "bg-green-100 text-green-700" :
                   isDelayed ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
                )}>{task.status}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                  {task.priority || "Low"}
                </span>
                {isDelayed && <span className="flex items-center text-[10px] font-bold text-red-600"><AlertTriangle className="w-3 h-3 mr-1" /> OVERDUE</span>}
             </div>
             <h2 className="text-xl font-bold text-slate-800 leading-tight mb-2">{task.title}</h2>
             <div className="flex items-center gap-2 text-xs text-slate-500">
                <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                  {task.userName ? task.userName.charAt(0) : "U"}
                </div>
                <span className="font-medium text-slate-700">{task.userName}</span>
                <span>•</span>
                <span>Created {format(createdDate, "MMM d, yyyy")}</span>
             </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors shrink-0">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 pb-32">
           
           {/* Badges */}
           <div className="flex gap-2 flex-wrap">
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-md text-xs font-semibold">Project: {task.projectName || "N/A"}</span>
              <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-md text-xs font-semibold">Module: {task.module || "N/A"}</span>
              <span className="bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-1 rounded-md text-xs font-semibold">Sprint: {task.sprint || "N/A"}</span>
           </div>

           {/* PDC Timeline Strip */}
           <div className="bg-white rounded-xl border border-slate-200 p-5 overflow-hidden">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-6">PDC Timeline</h3>
              <div className="flex justify-between items-center relative before:absolute before:inset-0 before:top-1/2 before:-translate-y-1/2 before:h-0.5 before:bg-slate-200 before:-z-10">
                 <div className="flex flex-col items-center bg-white px-2">
                    <div className="w-3 h-3 rounded-full bg-slate-300 mb-1"></div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Created</span>
                    <span className="text-xs font-medium text-slate-700">{format(createdDate, "MMM d")}</span>
                 </div>
                 {originalPdcDate && originalPdcDate.getTime() !== currentPdcDate?.getTime() && (
                   <div className="flex flex-col items-center bg-white px-2">
                      <div className="w-3 h-3 rounded-full bg-amber-400 mb-1"></div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Orig. PDC</span>
                      <span className="text-xs font-medium text-slate-700 line-through">{format(originalPdcDate, "MMM d")}</span>
                   </div>
                 )}
                 <div className="flex flex-col items-center bg-white px-2">
                    <div className={cn("w-3 h-3 rounded-full mb-1", isDelayed ? "bg-red-500" : "bg-blue-500")}></div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">PDC</span>
                    <span className="text-xs font-medium text-slate-700">{currentPdcDate ? format(currentPdcDate, "MMM d") : "-"}</span>
                 </div>
                 {doneDate && (
                   <div className="flex flex-col items-center bg-white px-2">
                      <div className="w-3 h-3 rounded-full bg-green-500 mb-1"></div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Done</span>
                      <span className="text-xs font-medium text-slate-700">{format(doneDate, "MMM d")}</span>
                   </div>
                 )}
              </div>
           </div>

           {/* Progress Bar */}
           <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-2">
                 <span className="text-sm font-semibold text-slate-700">Completion Progress</span>
                 <span className="font-bold text-slate-800">{task.completion || 0}%</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-4">
                 <div className="h-full bg-primary transition-all" style={{width: `${task.completion || 0}%`}}></div>
              </div>
              <div className="flex justify-between text-xs font-medium text-slate-500">
                 <span>Est. Hours: <strong className="text-slate-700">{task.estimatedHours || 0}h</strong></span>
                 <span>Logged Hours: <strong className={cn(totalHoursLog > (task.estimatedHours||0) ? "text-red-600" : "text-green-600")}>{totalHoursLog}h</strong></span>
              </div>
           </div>

           {/* Task Details */}
           <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-sm">
              <div>
                 <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Description</span>
                 <p className="text-slate-700 whitespace-pre-wrap">{task.description || "No description provided."}</p>
              </div>
              {task.plannedSteps && (
                <div>
                   <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Planned Steps</span>
                   <p className="text-slate-700 whitespace-pre-wrap">{task.plannedSteps}</p>
                </div>
              )}
              {task.dependencies && (
                <div>
                   <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Dependencies</span>
                   <p className="text-slate-700 whitespace-pre-wrap">{task.dependencies}</p>
                </div>
              )}
              {task.supportNeeded && (
                <div>
                   <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Support Needed From</span>
                   <p className="text-slate-700 whitespace-pre-wrap">{task.supportNeeded}</p>
                </div>
              )}
           </div>

           {/* Blockers History */}
           {allBlockers.length > 0 && (
             <div className="bg-red-50 rounded-xl border border-red-100 p-5">
                <h3 className="text-xs font-bold text-red-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> Blockers History
                </h3>
                <ul className="space-y-3">
                  {allBlockers.map((b, i) => (
                    <li key={i} className="text-sm text-red-900 border-l-2 border-red-300 pl-3">
                      <span className="text-xs font-bold text-red-700 block mb-0.5">{format(b.date, "MMM dd, yyyy")}</span>
                      {b.text}
                    </li>
                  ))}
                </ul>
             </div>
           )}

           {/* Admin Notes */}
           {task.adminNotes && task.adminNotes.length > 0 && (
             <div className="bg-amber-50 rounded-xl border border-amber-100 p-5">
                <h3 className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-3">Admin Notes</h3>
                <ul className="space-y-3">
                  {task.adminNotes.map((note, i) => (
                    <li key={i} className="text-sm text-amber-900 border-l-2 border-amber-300 pl-3">
                      <span className="text-xs font-bold text-amber-700 block mb-0.5">
                        {note.timestamp?.toDate ? format(note.timestamp.toDate(), "MMM dd, yyyy HH:mm") : "-"}
                      </span>
                      {note.text}
                    </li>
                  ))}
                </ul>
             </div>
           )}

           {/* Daily History Accordion */}
           <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Day-by-Day History
              </h3>
              {updatesLoading ? (
                <div className="text-center text-xs text-slate-400 py-4">Loading updates...</div>
              ) : updates.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-4 bg-slate-100 rounded-xl">No daily updates logged yet.</div>
              ) : (
                <div className="space-y-2">
                   {updates.map((u) => {
                      const isExpanded = expandedDates[u.id];
                      const d = u.date?.toDate ? u.date.toDate() : new Date();
                      return (
                        <div key={u.id} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                           <button 
                             onClick={() => setExpandedDates(p => ({ ...p, [u.id]: !p[u.id] }))}
                             className="w-full flex items-center justify-between p-3 hover:bg-slate-50 transition-colors"
                           >
                              <div className="flex items-center gap-3">
                                {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                                <div className="text-left">
                                   <div className="font-semibold text-slate-700 text-sm">{format(d, "MMM dd, yyyy")}</div>
                                   <div className="text-xs text-slate-500">{format(d, "EEEE")}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-4 text-xs font-medium">
                                 <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600">{u.hoursSpent || 0}h</span>
                              </div>
                           </button>
                           {isExpanded && (
                             <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-3 text-sm">
                                <div>
                                   <span className="block text-xs font-bold text-slate-500 uppercase mb-1">Yesterday's Work</span>
                                   <p className="text-slate-700">{u.yesterdayWork}</p>
                                </div>
                                <div>
                                   <span className="block text-xs font-bold text-slate-500 uppercase mb-1">Today's Plan</span>
                                   <p className="text-slate-700">{u.todayPlan}</p>
                                </div>
                                {u.blockers && (
                                  <div className="bg-red-50 text-red-700 p-3 rounded-lg border border-red-100">
                                     <span className="block text-xs font-bold uppercase mb-1">Blockers</span>
                                     <p>{u.blockers}</p>
                                  </div>
                                )}
                             </div>
                           )}
                        </div>
                      )
                   })}
                </div>
              )}
           </div>

           {/* PDC Change Log */}
           {pdcLog.length > 0 && (
             <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> PDC Change Log
                </h3>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                   <table className="w-full text-left text-xs">
                     <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                        <tr>
                          <th className="p-2 font-semibold">Date Changed</th>
                          <th className="p-2 font-semibold">Old PDC</th>
                          <th className="p-2 font-semibold">New PDC</th>
                          <th className="p-2 font-semibold">Reason</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100">
                        {pdcLog.map(log => (
                          <tr key={log.id}>
                            <td className="p-2 text-slate-600">{log.changedAt?.toDate ? format(log.changedAt.toDate(), "MMM dd") : "-"}</td>
                            <td className="p-2 text-slate-400 line-through">{log.oldPdc?.toDate ? format(log.oldPdc.toDate(), "MMM dd") : "-"}</td>
                            <td className="p-2 font-medium text-slate-700">{log.newPdc?.toDate ? format(log.newPdc.toDate(), "MMM dd") : "-"}</td>
                            <td className="p-2 text-slate-500 max-w-[120px] truncate" title={log.reason}>{log.reason}</td>
                          </tr>
                        ))}
                     </tbody>
                   </table>
                </div>
             </div>
           )}

        </div>

        {/* Admin Actions Footer */}
        <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
           <div className="flex items-center justify-between mb-3">
             <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Admin Actions</h3>
             {(user?.uid === task.userId) && (
               <Button 
                 size="sm" 
                 variant="outline"
                 className="h-8 text-xs font-medium text-primary border-primary/20 hover:bg-primary/5"
                 onClick={() => {
                   onClose();
                   navigate(`/daily-update?taskId=${taskId}`);
                 }}
               >
                 Update My Progress
               </Button>
             )}
           </div>
           
           <div className="flex flex-wrap gap-2 items-center mb-3">
              <select 
                className="h-8 text-xs border border-slate-200 rounded px-2 outline-none focus:border-primary"
                value={task.status}
                onChange={(e) => handleUpdate("status", e.target.value)}
              >
                <option value="Backlog">Backlog</option>
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Review">Review</option>
                <option value="Testing">Testing</option>
                <option value="Done">Done</option>
              </select>
              
              <select 
                className="h-8 text-xs border border-slate-200 rounded px-2 outline-none focus:border-primary"
                value={task.priority || "Low"}
                onChange={(e) => handleUpdate("priority", e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>

              <Input 
                type="date" 
                className="h-8 text-xs w-32"
                value={task.pdc?.toDate ? format(task.pdc.toDate(), "yyyy-MM-dd") : ""}
                onChange={(e) => handleUpdate("pdc", e.target.value ? new Date(e.target.value) : null)}
              />

              {task.status !== "Done" && (
                <Button 
                  size="sm" 
                  className="h-8 ml-auto bg-green-600 hover:bg-green-700 text-xs gap-1"
                  onClick={() => handleUpdate("status", "Done")}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Done
                </Button>
              )}
           </div>
           
           <div className="flex gap-2">
              <Textarea 
                placeholder="Add an admin note..." 
                className="min-h-[40px] h-10 resize-none text-xs"
                value={adminNoteText}
                onChange={(e) => setAdminNoteText(e.target.value)}
              />
              <Button size="sm" className="h-10 px-3 shrink-0" onClick={handleAddNote} disabled={!adminNoteText.trim()}>
                <Save className="w-4 h-4" />
              </Button>
           </div>
        </div>

      </div>
    </div>
  );
}
