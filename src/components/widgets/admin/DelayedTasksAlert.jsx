// src/components/widgets/admin/DelayedTasksAlert.jsx
import WidgetContainer from "../WidgetContainer";
import { Link } from "react-router-dom";

export default function DelayedTasksAlert({ tasks }) {
  const delayed = tasks.filter(t => t.pdcMissed === true);

  const headerBadge = delayed.length > 0 && (
    <span className="flex h-5 items-center justify-center rounded-full bg-red-100 px-2 text-xs font-bold text-red-700">
      {delayed.length}
    </span>
  );

  return (
    <WidgetContainer title="Delayed Tasks" headerAction={headerBadge}>
      {delayed.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-green-600">
          No delayed tasks!
        </div>
      ) : (
        <ul className="space-y-3">
          {delayed.map(t => (
            <li key={t.id} className="flex flex-col border-l-2 border-red-500 pl-3 py-1">
              <span className="text-sm font-medium text-slate-800">{t.title}</span>
              <Link to={`/admin/users/${t.userId}`} className="text-xs text-muted-foreground hover:text-primary hover:underline">{t.userName}</Link>
            </li>
          ))}
        </ul>
      )}
    </WidgetContainer>
  );
}
