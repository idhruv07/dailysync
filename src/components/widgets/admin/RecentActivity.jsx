// src/components/widgets/admin/RecentActivity.jsx
import WidgetContainer from "../WidgetContainer";
import { formatDistanceToNow } from "date-fns";

export default function RecentActivity({ recentUpdates }) {
  return (
    <WidgetContainer title="Recent Activity">
      {recentUpdates.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          No recent activity.
        </div>
      ) : (
        <div className="relative border-l border-slate-200 ml-3 mt-2 space-y-6">
          {recentUpdates.map(u => (
            <div key={u.id} className="relative pl-5">
              <span className="absolute -left-1.5 top-1.5 h-3 w-3 rounded-full border-2 border-white bg-primary"></span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-slate-800">
                  {/* Find user name if possible, or show generic if not populated in dailyUpdate */}
                  {u.userName || "User"} submitted an update
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {u.submittedAt?.toDate ? formatDistanceToNow(u.submittedAt.toDate(), { addSuffix: true }) : "recently"}
                </span>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  <span className="font-medium text-slate-700">Done: </span>{u.yesterdayWork}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </WidgetContainer>
  );
}
