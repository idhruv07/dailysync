// src/components/widgets/user/MyTasksSummary.jsx
import WidgetContainer from "../WidgetContainer";
import { ClipboardList, CheckCircle2, Clock, AlertTriangle } from "lucide-react";

const Stat = ({ icon: Icon, label, value, colorClass }) => (
  <div className="flex flex-col items-center justify-center p-2">
    <Icon className={`mb-1 h-5 w-5 ${colorClass}`} />
    <span className="text-xl font-bold text-slate-800">{value}</span>
    <span className="text-[10px] uppercase text-muted-foreground">{label}</span>
  </div>
);

export default function MyTasksSummary({ tasks }) {
  const inProgress = tasks.filter((t) => t.status === "In Progress").length;
  const completed = tasks.filter((t) => t.status === "Done").length;
  const delayed = tasks.filter((t) => t.status === "Delayed").length;
  const total = tasks.length;

  return (
    <WidgetContainer title="Task Summary">
      <div className="grid grid-cols-2 gap-4 h-full">
        <Stat icon={ClipboardList} label="Total" value={total} colorClass="text-primary" />
        <Stat icon={Clock} label="In Progress" value={inProgress} colorClass="text-amber-500" />
        <Stat icon={CheckCircle2} label="Completed" value={completed} colorClass="text-green-500" />
        <Stat icon={AlertTriangle} label="Delayed" value={delayed} colorClass="text-red-500" />
      </div>
    </WidgetContainer>
  );
}
