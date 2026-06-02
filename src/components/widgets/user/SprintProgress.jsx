// src/components/widgets/user/SprintProgress.jsx
import WidgetContainer from "../WidgetContainer";

export default function SprintProgress({ tasks }) {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === "Done").length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <WidgetContainer title="Overall Progress">
      <div className="flex h-full flex-col justify-center">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium text-slate-700">Tasks Completed</span>
          <span className="font-bold text-primary">{percent}%</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div 
            className="h-full bg-primary transition-all duration-500" 
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          {completed} of {total} tasks done
        </p>
      </div>
    </WidgetContainer>
  );
}
