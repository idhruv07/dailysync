// src/pages/Dashboard.jsx
import { useState } from "react";
import { Responsive, useContainerWidth } from "react-grid-layout";
import useAuthStore from "@/store/authStore";
import { useMyTasks } from "@/hooks/useTasks";
import { useTodayUpdate } from "@/hooks/useDailyUpdates";
import { isPDCDue } from "@/utils/pdcChecker";
import PDCCheckModal from "@/components/PDCCheckModal";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";

// Widgets
import MyTasksSummary from "@/components/widgets/user/MyTasksSummary";
import TodaysTasks from "@/components/widgets/user/TodaysTasks";
import OverdueTasks from "@/components/widgets/user/OverdueTasks";
import SprintProgress from "@/components/widgets/user/SprintProgress";
import QuickUpdate from "@/components/widgets/user/QuickUpdate";
import DailyReminder from "@/components/widgets/user/DailyReminder";
import ScoreCard from "@/components/widgets/user/ScoreCard";


const defaultLayout = [
  { i: "summary", x: 0, y: 0, w: 2, h: 2, minW: 2, minH: 2 },
  { i: "todays", x: 2, y: 0, w: 2, h: 3, minW: 2, minH: 2 },
  { i: "overdue", x: 0, y: 2, w: 2, h: 2, minW: 2, minH: 2 },
  { i: "score", x: 2, y: 3, w: 1, h: 2, minW: 1, minH: 2 },
  { i: "quick", x: 3, y: 3, w: 1, h: 2, minW: 1, minH: 2 },
  { i: "progress", x: 0, y: 4, w: 2, h: 2, minW: 2, minH: 2 },
];

export default function Dashboard() {
  const { user } = useAuthStore();
  const { width, containerRef, mounted } = useContainerWidth();
  const { tasks, loading } = useMyTasks(user?.uid);
  const { update: todayUpdate, loading: updateLoading } = useTodayUpdate(user?.uid, null);
  const [pdcDismissed, setPdcDismissed] = useState(false);

  // Layout persistence
  const [layout, setLayout] = useState(() => {
    const saved = localStorage.getItem(`dailySync_layout_${user?.uid}`);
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
    localStorage.setItem(`dailySync_layout_${user?.uid}`, JSON.stringify(newLayout));
  };

  // PDC Check logic
  const pdcDueTasks = tasks.filter(isPDCDue);
  const showPdcModal = pdcDueTasks.length > 0 && !pdcDismissed;

  if (loading || updateLoading) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* PDC Check Modal */}
      {showPdcModal && (
        <PDCCheckModal
          tasks={tasks}
          onComplete={() => setPdcDismissed(true)}
        />
      )}

      {/* Header */}
      <div className="mb-6 animate-fade-in">
        <h2 className="text-2xl font-semibold text-slate-800">
          Welcome back, {user?.name?.split(" ")[0]}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      <DailyReminder hasUpdateToday={!!todayUpdate} />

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
            <div key="summary">
              <MyTasksSummary tasks={tasks} />
            </div>
            <div key="todays">
              <TodaysTasks tasks={tasks} />
            </div>
            <div key="overdue">
              <OverdueTasks tasks={tasks} />
            </div>
            <div key="progress">
              <SprintProgress tasks={tasks} />
            </div>
            <div key="score">
              <ScoreCard tasks={tasks} />
            </div>
            <div key="quick">
              <QuickUpdate />
            </div>
          </Responsive>
        )}
      </div>
    </div>
  );
}
