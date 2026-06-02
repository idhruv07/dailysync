// src/components/widgets/user/OverdueTasks.jsx
import WidgetContainer from "../WidgetContainer";
import { format } from "date-fns";

export default function OverdueTasks({ tasks }) {
  const overdue = tasks.filter(t => t.pdcMissed === true);

  return (
    <WidgetContainer title="Overdue Tasks">
      {overdue.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-green-600">
          All caught up!
        </div>
      ) : (
        <ul className="space-y-3">
          {overdue.map(t => (
            <li key={t.id} className="flex flex-col border-l-2 border-red-500 pl-3 py-1">
              <span className="text-sm font-medium text-slate-800">{t.title}</span>
              <span className="text-xs text-red-500">
                Missed: {t.pdc?.toDate ? format(t.pdc.toDate(), "MMM d, yyyy") : "Unknown"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </WidgetContainer>
  );
}
