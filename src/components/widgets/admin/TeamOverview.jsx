// src/components/widgets/admin/TeamOverview.jsx
import WidgetContainer from "../WidgetContainer";
import { Users, ClipboardList, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

const Stat = ({ icon: Icon, label, value, colorClass }) => (
  <div className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/50 p-3">
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ${colorClass}`}>
      <Icon className="h-5 w-5" />
    </div>
    <div>
      <p className="text-xl font-bold text-slate-800">{value}</p>
      <p className="text-[10px] uppercase text-muted-foreground">{label}</p>
    </div>
  </div>
);

export default function TeamOverview({ tasks, users }) {
  const totalTasks = tasks.length;
  const completedToday = tasks.filter(t => t.status === "Done" && t.updatedAt?.toDate()?.toDateString() === new Date().toDateString()).length;
  const delayedTasks = tasks.filter(t => t.pdcMissed === true).length;
  const blockedTasks = tasks.filter(t => t.blockers && t.blockers.trim().length > 0).length;
  const activeUsers = users.filter(u => u.active).length;

  return (
    <WidgetContainer title="Team Overview">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 h-full content-start">
        <Stat icon={Users} label="Active Users" value={activeUsers} colorClass="text-blue-500" />
        <Stat icon={ClipboardList} label="Total Tasks" value={totalTasks} colorClass="text-primary" />
        <Stat icon={CheckCircle2} label="Done Today" value={completedToday} colorClass="text-green-500" />
        <Stat icon={AlertTriangle} label="Delayed" value={delayedTasks} colorClass="text-red-500" />
        <Stat icon={XCircle} label="Blocked" value={blockedTasks} colorClass="text-amber-500" />
      </div>
    </WidgetContainer>
  );
}
