// src/pages/admin/Analytics.jsx
import { useMemo } from "react";
import { Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAllUsers } from "@/hooks/useUsers";
import {
  useFilteredTasks, useFilteredUpdates, useAllTasksRaw, useAllUpdatesRaw,
  useUserSummaries, useProjectSummaries, useModuleSummaries,
  useDateSummaries, useMonthSummaries, useSprintSummaries,
} from "@/hooks/useAnalytics";
import useMasterFilterStore from "@/store/masterFilterStore";
import MasterFilterBar from "@/components/analytics/MasterFilterBar";
import SummaryCards from "@/components/analytics/SummaryCards";
import UserWiseTab from "@/components/analytics/tabs/UserWiseTab";
import ProjectWiseTab from "@/components/analytics/tabs/ProjectWiseTab";
import ModuleWiseTab from "@/components/analytics/tabs/ModuleWiseTab";
import DateWiseTab from "@/components/analytics/tabs/DateWiseTab";
import MonthWiseTab from "@/components/analytics/tabs/MonthWiseTab";
import DelayedTasksTab from "@/components/analytics/tabs/DelayedTasksTab";
import MissingSubmissionsTab from "@/components/analytics/tabs/MissingSubmissionsTab";
import SprintTrackerTab from "@/components/analytics/tabs/SprintTrackerTab";
import CompareUsersTab from "@/components/analytics/tabs/CompareUsersTab";
import { isSameDay } from "date-fns";

export default function Analytics() {
  const { users, loading: usersLoading } = useAllUsers();
  const { tasks, loading: tasksLoading } = useFilteredTasks();
  const { updates, loading: updatesLoading } = useFilteredUpdates(tasks);
  const { tasks: allTasks, loading: allTasksLoading } = useAllTasksRaw();
  const { updates: allUpdates, loading: allUpdatesLoading } = useAllUpdatesRaw();
  const { filters } = useMasterFilterStore();

  const loading = usersLoading || tasksLoading || updatesLoading || allTasksLoading || allUpdatesLoading;

  const filteredUsers = useMemo(() => {
    if (filters.users && filters.users.length > 0) {
      return users.filter((u) => filters.users.includes(u.id));
    }
    return users;
  }, [users, filters.users]);

  const validUserIds = useMemo(() => new Set(users.map(u => u.id)), [users]);
  const finalTasks = useMemo(() => tasks.filter(t => validUserIds.has(t.userId)), [tasks, validUserIds]);
  const finalUpdates = useMemo(() => updates.filter(u => validUserIds.has(u.userId)), [updates, validUserIds]);
  const finalAllTasks = useMemo(() => allTasks.filter(t => validUserIds.has(t.userId)), [allTasks, validUserIds]);
  const finalAllUpdates = useMemo(() => allUpdates.filter(u => validUserIds.has(u.userId)), [allUpdates, validUserIds]);

  const userSummaries = useUserSummaries(filteredUsers, finalTasks, finalUpdates);
  const projectSummaries = useProjectSummaries(finalTasks, finalUpdates);
  const moduleSummaries = useModuleSummaries(finalTasks, finalUpdates);
  const dateSummaries = useDateSummaries(finalTasks, finalUpdates, filters.dateRange, filters.month);
  const monthSummaries = useMonthSummaries(finalAllTasks, finalAllUpdates);
  const sprintSummaries = useSprintSummaries(finalAllTasks, finalAllUpdates);

  const todaySubmittedIds = useMemo(() => {
    const today = new Date();
    return new Set(
      finalAllUpdates
        .filter((u) => { const d = u.date?.toDate ? u.date.toDate() : null; return d && isSameDay(d, today); })
        .map((u) => u.userId)
    );
  }, [finalAllUpdates]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Page Header */}
      <div className="mb-6">
        <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Master Analytics</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Slice and dice all data across all users simultaneously
        </p>
      </div>

      {/* Master Filter Bar */}
      <MasterFilterBar allTasks={finalAllTasks} allUsers={users} />

      {/* Summary Cards */}
      <SummaryCards tasks={finalTasks} updates={finalUpdates} users={users} />

      {/* Tabs */}
      <Tabs defaultValue="users">
        <div className="overflow-x-auto pb-1 mb-6">
          <TabsList className="bg-white border border-slate-200 shadow-sm rounded-xl p-1 w-max">
            <TabsTrigger value="users" className="rounded-lg text-xs px-3 py-1.5">👤 User Wise</TabsTrigger>
            <TabsTrigger value="projects" className="rounded-lg text-xs px-3 py-1.5">📁 Project Wise</TabsTrigger>
            <TabsTrigger value="modules" className="rounded-lg text-xs px-3 py-1.5">🧩 Module Wise</TabsTrigger>
            <TabsTrigger value="dates" className="rounded-lg text-xs px-3 py-1.5">📅 Date Wise</TabsTrigger>
            <TabsTrigger value="months" className="rounded-lg text-xs px-3 py-1.5">🗓️ Month Wise</TabsTrigger>
            <TabsTrigger value="delayed" className="rounded-lg text-xs px-3 py-1.5">🔴 Delayed</TabsTrigger>
            <TabsTrigger value="missing" className="rounded-lg text-xs px-3 py-1.5">📭 Missing</TabsTrigger>
            <TabsTrigger value="sprints" className="rounded-lg text-xs px-3 py-1.5">🏃 Sprints</TabsTrigger>
            <TabsTrigger value="compare" className="rounded-lg text-xs px-3 py-1.5">⚖️ Compare</TabsTrigger>
          </TabsList>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 min-h-[600px]">
          <TabsContent value="users" className="mt-0 outline-none">
            <UserWiseTab userSummaries={userSummaries} todaySubmittedIds={todaySubmittedIds} />
          </TabsContent>
          <TabsContent value="projects" className="mt-0 outline-none">
            <ProjectWiseTab projectSummaries={projectSummaries} />
          </TabsContent>
          <TabsContent value="modules" className="mt-0 outline-none">
            <ModuleWiseTab moduleSummaries={moduleSummaries} />
          </TabsContent>
          <TabsContent value="dates" className="mt-0 outline-none">
            <DateWiseTab dateSummaries={dateSummaries} />
          </TabsContent>
          <TabsContent value="months" className="mt-0 outline-none">
            <MonthWiseTab monthSummaries={monthSummaries} />
          </TabsContent>
          <TabsContent value="delayed" className="mt-0 outline-none">
            <DelayedTasksTab tasks={finalTasks} updates={finalUpdates} />
          </TabsContent>
          <TabsContent value="missing" className="mt-0 outline-none">
            <MissingSubmissionsTab users={filteredUsers} allUpdates={finalAllUpdates} />
          </TabsContent>
          <TabsContent value="sprints" className="mt-0 outline-none">
            <SprintTrackerTab sprintSummaries={sprintSummaries} />
          </TabsContent>
          <TabsContent value="compare" className="mt-0 outline-none">
            <CompareUsersTab users={filteredUsers} allTasks={finalAllTasks} allUpdates={finalAllUpdates} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
