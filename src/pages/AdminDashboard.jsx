// src/pages/AdminDashboard.jsx
import { useState } from "react";
import { Responsive, useContainerWidth } from "react-grid-layout";
import { useAllTasks } from "@/hooks/useTasks";
import { useAllUsers } from "@/hooks/useUsers";
import { useAllTodayUpdates, useAllRecentUpdates, useUpdatesLast14Days } from "@/hooks/useDailyUpdates";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";

// Widgets
import TeamOverview from "@/components/widgets/admin/TeamOverview";
import UserProgressTable from "@/components/widgets/admin/UserProgressTable";
import DelayedTasksAlert from "@/components/widgets/admin/DelayedTasksAlert";
import MissingUpdatesAlert from "@/components/widgets/admin/MissingUpdatesAlert";
import SprintBurndown from "@/components/widgets/admin/SprintBurndown";
import RecentActivity from "@/components/widgets/admin/RecentActivity";


const defaultLayout = [
  { i: "overview", x: 0, y: 0, w: 4, h: 2, minW: 2, minH: 1 },
  { i: "progress", x: 0, y: 2, w: 2, h: 3, minW: 2, minH: 2 },
  { i: "delayed", x: 2, y: 2, w: 1, h: 2, minW: 1, minH: 2 },
  { i: "missing", x: 3, y: 2, w: 1, h: 2, minW: 1, minH: 2 },
  { i: "burndown", x: 0, y: 5, w: 2, h: 3, minW: 2, minH: 2 },
  { i: "recent", x: 2, y: 4, w: 2, h: 4, minW: 2, minH: 3 },
];

export default function AdminDashboard() {
  const { width, containerRef, mounted } = useContainerWidth();
  const { tasks, loading: tasksLoading } = useAllTasks();
  const { users, loading: usersLoading } = useAllUsers();
  const { updates: todayUpdates, loading: todayLoading } = useAllTodayUpdates();
  const { recentUpdates, loading: recentLoading } = useAllRecentUpdates(10);
  const { recentDaysUpdates, loading: recentDaysLoading } = useUpdatesLast14Days();

  // Layout persistence
  const [layout, setLayout] = useState(() => {
    const saved = localStorage.getItem("dailySync_layout_admin");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return defaultLayout;
      }
    }
    return defaultLayout;
  });

  const onLayoutChange = (newLayout) => {
    setLayout(newLayout);
    localStorage.setItem("dailySync_layout_admin", JSON.stringify(newLayout));
  };

  const loading = tasksLoading || usersLoading || todayLoading || recentLoading || recentDaysLoading;

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-6 animate-fade-in">
        <h2 className="text-2xl font-semibold text-slate-800">
          Admin Dashboard
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      <div className="animate-fade-in delay-75" ref={containerRef}>
        {mounted && (
          <Responsive
            className="layout"
            layouts={{ lg: layout }}
            breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
            cols={{ lg: 4, md: 4, sm: 2, xs: 1, xxs: 1 }}
            rowHeight={100}
            width={width}
            onLayoutChange={onLayoutChange}
            draggableHandle=".drag-handle"
            margin={[16, 16]}
          >
            <div key="overview">
              <TeamOverview tasks={tasks} users={users} />
            </div>
            <div key="progress">
              <UserProgressTable tasks={tasks} users={users} />
            </div>
            <div key="delayed">
              <DelayedTasksAlert tasks={tasks} />
            </div>
            <div key="missing">
              <MissingUpdatesAlert users={users} todayUpdates={todayUpdates} recentDaysUpdates={recentDaysUpdates} />
            </div>
            <div key="burndown">
              <SprintBurndown tasks={tasks} />
            </div>
            <div key="recent">
              <RecentActivity recentUpdates={recentUpdates} />
            </div>
          </Responsive>
        )}
      </div>
    </div>
  );
}
