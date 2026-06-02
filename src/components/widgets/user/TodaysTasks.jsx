// src/components/widgets/user/TodaysTasks.jsx
import WidgetContainer from "../WidgetContainer";
import { isPdcDueToday } from "@/utils/pdcChecker";

export default function TodaysTasks({ tasks }) {
  const todays = tasks.filter(t => isPdcDueToday(t.pdc) || t.status === "In Progress");

  return (
    <WidgetContainer title="Today's Focus">
      {todays.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          No tasks due today.
        </div>
      ) : (
        <ul className="space-y-3">
          {todays.map(t => (
            <li key={t.id} className="flex items-center justify-between border-b pb-2 last:border-0">
              <div className="overflow-hidden">
                <p className="truncate text-sm font-medium text-slate-800">{t.title}</p>
                <p className="text-xs text-muted-foreground">{t.projectName}</p>
              </div>
              <span className="ml-2 shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                {t.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </WidgetContainer>
  );
}
