// src/pages/admin/UserDetail.jsx
import { useParams } from "react-router-dom";
import { useUserDetailInfo, useUserTasks, useUserDailyUpdates, useUserStats } from "@/hooks/useUserDetail";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2 } from "lucide-react";
import UserHeaderCard from "@/components/widgets/admin/UserHeaderCard";
import UserFilterBar from "@/components/widgets/admin/UserFilterBar";
import DailyTimelineView from "@/components/widgets/admin/DailyTimelineView";
import TaskCardsView from "@/components/widgets/admin/TaskCardsView";
import ProjectWiseView from "@/components/widgets/admin/ProjectWiseView";
import ModuleWiseView from "@/components/widgets/admin/ModuleWiseView";
import PerformanceView from "@/components/widgets/admin/PerformanceView";

export default function UserDetail() {
  const { userId } = useParams();
  
  const { userInfo, loading: infoLoading } = useUserDetailInfo(userId);
  const { tasks, allTasks, loading: tasksLoading } = useUserTasks(userId);
  const { updates, loading: updatesLoading } = useUserDailyUpdates(userId);
  const { stats, loading: statsLoading } = useUserStats(userId);

  const loading = infoLoading || tasksLoading || updatesLoading || statsLoading;

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!userInfo) {
    return (
      <div className="flex h-full items-center justify-center text-slate-500">
        User not found.
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-50 min-h-screen pb-20">
      <UserHeaderCard userInfo={userInfo} stats={stats} />
      <UserFilterBar allTasks={allTasks} />

      <Tabs defaultValue="timeline" className="w-full">
        <TabsList className="mb-6 bg-white border border-slate-200 shadow-sm rounded-lg p-1">
          <TabsTrigger value="timeline" className="rounded-md">Daily Timeline</TabsTrigger>
          <TabsTrigger value="tasks" className="rounded-md">Task Cards</TabsTrigger>
          <TabsTrigger value="projects" className="rounded-md">Project Wise</TabsTrigger>
          <TabsTrigger value="modules" className="rounded-md">Module Wise</TabsTrigger>
          <TabsTrigger value="performance" className="rounded-md">Performance</TabsTrigger>
        </TabsList>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 min-h-[500px]">
          <TabsContent value="timeline" className="mt-0 outline-none">
            <DailyTimelineView tasks={tasks} updates={updates} />
          </TabsContent>
          <TabsContent value="tasks" className="mt-0 outline-none">
            <TaskCardsView tasks={tasks} updates={updates} />
          </TabsContent>
          <TabsContent value="projects" className="mt-0 outline-none">
            <ProjectWiseView tasks={tasks} updates={updates} />
          </TabsContent>
          <TabsContent value="modules" className="mt-0 outline-none">
            <ModuleWiseView tasks={tasks} updates={updates} />
          </TabsContent>
          <TabsContent value="performance" className="mt-0 outline-none">
            <PerformanceView tasks={tasks} updates={updates} stats={stats} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
