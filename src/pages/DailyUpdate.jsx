// src/pages/DailyUpdate.jsx
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Timestamp } from "firebase/firestore";
import { format } from "date-fns";

import useAuthStore from "@/store/authStore";
import { saveTask } from "@/hooks/useTasks";
import { submitDailyUpdate, useTodayUpdate } from "@/hooks/useDailyUpdates";
import { useTaskById } from "@/hooks/useTaskDetail";
import { useToast } from "@/hooks/useToast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Card,
  CardHeader,
  CardContent,
} from "@/components/ui/card";
import {
  CalendarIcon,
  Loader2,
  ArrowLeft,
  ClipboardList,
  Clock,
  BarChart3,
  MessageSquare,
  Paperclip,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ── Zod schema ──────────────────────────────────────────────
const formSchema = z.object({
  // Section A — Task Info
  projectName: z.string().min(1, "Project name is required."),
  sprintName: z.string().optional().default(""),
  module: z.string().optional().default(""),
  title: z.string().min(1, "Task title is required."),
  description: z.string().optional().default(""),
  plannedSteps: z.string().optional().default(""),

  // Section B — Time & Priority
  priority: z.enum(["Low", "Medium", "High", "Critical"]),
  estimatedHours: z.coerce.number().min(0).optional().default(0),
  timeSpent: z.coerce.number().min(0).optional().default(0),

  // Section C — Tracking
  pdc: z.date({ required_error: "PDC date is required." }),
  status: z.enum([
    "Backlog",
    "To Do",
    "In Progress",
    "Review",
    "Testing",
    "Done",
    "Delayed",
  ]),
  completionPercent: z.number().min(0).max(100),

  // Section D — Scrum
  yesterdayWork: z.string().min(1, "Yesterday's work is required."),
  todayPlan: z.string().min(1, "Today's plan is required."),
  blockers: z.string().optional().default(""),

  // Section E — Optional
  dependencies: z.string().optional().default(""),
  needSupportFrom: z.string().optional().default(""),
  remarks: z.string().optional().default(""),
});

// ── Status colors ───────────────────────────────────────────
const statusColors = {
  Backlog: "text-slate-500",
  "To Do": "text-blue-600",
  "In Progress": "text-amber-600",
  Review: "text-purple-600",
  Testing: "text-cyan-600",
  Done: "text-green-600",
  Delayed: "text-red-600",
};

const priorityColors = {
  Low: "text-slate-500",
  Medium: "text-blue-600",
  High: "text-amber-600",
  Critical: "text-red-600",
};

// ── Component ───────────────────────────────────────────────
export default function DailyUpdate() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editTaskId = searchParams.get("taskId") || null;
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill check for today's update
  const { update: todayUpdate, loading: todayLoading } = useTodayUpdate(
    user?.uid,
    editTaskId
  );

  // Fetch task if editing
  const { task: editTask, loading: taskLoading } = useTaskById(editTaskId);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      projectName: "",
      sprintName: "",
      module: "",
      title: "",
      description: "",
      plannedSteps: "",
      priority: "Medium",
      estimatedHours: 0,
      timeSpent: 0,
      pdc: new Date(),
      status: "To Do",
      completionPercent: 0,
      yesterdayWork: "",
      todayPlan: "",
      blockers: "",
      dependencies: "",
      needSupportFrom: "",
      remarks: "",
    },
  });

  const completionPercent = watch("completionPercent");

  // Pre-fill from existing task and today's update
  useEffect(() => {
    if (editTask && !taskLoading) {
      setValue("projectName", editTask.projectName || "");
      setValue("sprintName", editTask.sprintName || "");
      setValue("module", editTask.module || "");
      setValue("title", editTask.title || "");
      setValue("description", editTask.description || "");
      setValue("plannedSteps", editTask.plannedSteps || "");
      setValue("priority", editTask.priority || "Medium");
      setValue("estimatedHours", editTask.estimatedHours || 0);
      setValue("status", editTask.status || "To Do");
      setValue("completionPercent", editTask.completionPercent || editTask.completion || 0);
      if (editTask.pdc?.toDate) {
        setValue("pdc", editTask.pdc.toDate());
      }
      setValue("dependencies", editTask.dependencies || "");
      setValue("needSupportFrom", editTask.needSupportFrom || "");
      setValue("remarks", editTask.remarks || "");
    }

    if (todayUpdate && !todayLoading) {
      const u = todayUpdate;
      if (u.yesterdayWork) setValue("yesterdayWork", u.yesterdayWork);
      if (u.todayPlan) setValue("todayPlan", u.todayPlan);
      if (u.blockers) setValue("blockers", u.blockers);
      if (u.hoursSpent) setValue("timeSpent", u.hoursSpent);
    }
  }, [editTask, taskLoading, todayUpdate, todayLoading, setValue]);

  // ── Submit handler ──────────────────────────────────────────
  const onSubmit = async (data) => {
    if (!user) return;
    setSubmitting(true);

    try {
      // Build task document
      const taskData = {
        userId: user.uid,
        userName: user.name,
        projectName: data.projectName,
        sprintName: data.sprintName,
        module: data.module,
        title: data.title,
        description: data.description,
        plannedSteps: data.plannedSteps,
        priority: data.priority,
        estimatedHours: data.estimatedHours,
        timeSpent: data.timeSpent,
        pdc: Timestamp.fromDate(data.pdc),
        status: data.status,
        completion: data.completionPercent,
        blockers: data.blockers,
        dependencies: data.dependencies,
        needSupportFrom: data.needSupportFrom,
        remarks: data.remarks,
        pdcChecked: false,
        pdcMissed: false,
      };

      // Save task (create or update)
      const taskId = await saveTask(taskData, editTaskId);

      // Save daily update
      await submitDailyUpdate({
        taskId,
        userId: user.uid,
        yesterdayWork: data.yesterdayWork,
        todayPlan: data.todayPlan,
        blockers: data.blockers,
        hoursSpent: data.timeSpent,
      });

      toast({
        variant: "success",
        title: "Progress saved for today.",
        description: `Task "${data.title}" updated successfully.`,
      });

      // Navigate back to dashboard
      setTimeout(() => navigate("/dashboard"), 1200);
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Failed to save",
        description: err.message || "Something went wrong.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Section helper ──────────────────────────────────────────
  const SectionHeader = ({ icon: Icon, title, subtitle }) => (
    <div className="flex items-center gap-3 pb-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="h-4.5 w-4.5 text-primary" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        {subtitle && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
    </div>
  );

  // ── Field error helper ──────────────────────────────────────
  const FieldError = ({ name }) => {
    const err = errors[name];
    if (!err) return null;
    return <p className="mt-1 text-xs text-red-500">{err.message}</p>;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              id="daily-update-back"
              variant="ghost"
              size="icon"
              onClick={() => navigate("/dashboard")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-lg font-semibold text-slate-800">
                Daily Progress
              </h1>
              <p className="text-xs text-muted-foreground">
                {format(new Date(), "EEEE, MMMM d, yyyy")}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-slate-700">{user?.name}</p>
          </div>
        </div>
      </header>

      {/* Form */}
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* ── Section A: Task Info ──────────────────────────── */}
          <Card className="animate-fade-in">
            <CardHeader className="pb-4">
              <SectionHeader
                icon={ClipboardList}
                title="Task Information"
                subtitle="Project, sprint, and task details"
              />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="projectName">Project Name *</Label>
                  <Input
                    id="projectName"
                    placeholder="e.g. DailySync"
                    {...register("projectName")}
                  />
                  <FieldError name="projectName" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sprintName">Sprint</Label>
                  <Input
                    id="sprintName"
                    placeholder="e.g. Sprint 3"
                    {...register("sprintName")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="module">Module</Label>
                  <Input
                    id="module"
                    placeholder="e.g. Auth"
                    {...register("module")}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="title">Task Title *</Label>
                <Input
                  id="title"
                  placeholder="What are you working on?"
                  {...register("title")}
                />
                <FieldError name="title" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Brief description of the task…"
                    rows={3}
                    {...register("description")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="plannedSteps">Planned Steps</Label>
                  <Textarea
                    id="plannedSteps"
                    placeholder="Step-by-step plan…"
                    rows={3}
                    {...register("plannedSteps")}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Section B: Time & Priority ────────────────────── */}
          <Card className="animate-fade-in delay-[50ms]">
            <CardHeader className="pb-4">
              <SectionHeader
                icon={Clock}
                title="Time & Priority"
                subtitle="Effort estimation and urgency level"
              />
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Priority *</Label>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger id="priority-select">
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          {["Low", "Medium", "High", "Critical"].map((p) => (
                            <SelectItem key={p} value={p}>
                              <span className={cn("font-medium", priorityColors[p])}>
                                {p}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="estimatedHours">Estimated Hours</Label>
                  <Input
                    id="estimatedHours"
                    type="number"
                    min={0}
                    step={0.5}
                    placeholder="0"
                    {...register("estimatedHours")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="timeSpent">Time Spent (hrs)</Label>
                  <Input
                    id="timeSpent"
                    type="number"
                    min={0}
                    step={0.5}
                    placeholder="0"
                    {...register("timeSpent")}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Section C: Tracking ──────────────────────────── */}
          <Card className="animate-fade-in delay-[100ms]">
            <CardHeader className="pb-4">
              <SectionHeader
                icon={BarChart3}
                title="Tracking"
                subtitle="PDC date, status, and completion"
              />
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                {/* PDC Date Picker */}
                <div className="space-y-1.5">
                  <Label>PDC Date *</Label>
                  <Controller
                    name="pdc"
                    control={control}
                    render={({ field }) => (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="pdc-date-picker"
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {field.value
                              ? format(field.value, "PPP")
                              : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    )}
                  />
                  <FieldError name="pdc" />
                </div>

                {/* Status Select */}
                <div className="space-y-1.5">
                  <Label>Status *</Label>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger id="status-select">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {[
                            "Backlog",
                            "To Do",
                            "In Progress",
                            "Review",
                            "Testing",
                            "Done",
                            "Delayed",
                          ].map((s) => (
                            <SelectItem key={s} value={s}>
                              <span className={cn("font-medium", statusColors[s])}>
                                {s}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                {/* Completion % */}
                <div className="space-y-1.5">
                  <Label>
                    Completion{" "}
                    <span className="ml-1 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">
                      {completionPercent}%
                    </span>
                  </Label>
                  <Controller
                    name="completionPercent"
                    control={control}
                    render={({ field }) => (
                      <Slider
                        id="completion-slider"
                        min={0}
                        max={100}
                        step={5}
                        value={[field.value]}
                        onValueChange={([v]) => field.onChange(v)}
                        className="mt-3"
                      />
                    )}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Section D: Scrum Fields ──────────────────────── */}
          <Card className="animate-fade-in delay-[150ms]">
            <CardHeader className="pb-4">
              <SectionHeader
                icon={MessageSquare}
                title="Scrum Update"
                subtitle="Daily standup fields"
              />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="yesterdayWork">Yesterday's Work *</Label>
                <Textarea
                  id="yesterdayWork"
                  placeholder="What did you accomplish yesterday?"
                  rows={3}
                  {...register("yesterdayWork")}
                />
                <FieldError name="yesterdayWork" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="todayPlan">Today's Plan *</Label>
                <Textarea
                  id="todayPlan"
                  placeholder="What will you work on today?"
                  rows={3}
                  {...register("todayPlan")}
                />
                <FieldError name="todayPlan" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blockers">Blockers</Label>
                <Textarea
                  id="blockers"
                  placeholder="Any blockers or impediments?"
                  rows={2}
                  {...register("blockers")}
                />
              </div>
            </CardContent>
          </Card>

          {/* ── Section E: Optional ──────────────────────────── */}
          <Card className="animate-fade-in delay-[200ms]">
            <CardHeader className="pb-4">
              <SectionHeader
                icon={Paperclip}
                title="Additional Details"
                subtitle="Dependencies, support needed, and remarks"
              />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="dependencies">Dependencies</Label>
                  <Input
                    id="dependencies"
                    placeholder="e.g. API from backend team"
                    {...register("dependencies")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="needSupportFrom">Need Support From</Label>
                  <Input
                    id="needSupportFrom"
                    placeholder="e.g. Chandru Shekhar"
                    {...register("needSupportFrom")}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="remarks">Remarks</Label>
                <Textarea
                  id="remarks"
                  placeholder="Any additional notes…"
                  rows={2}
                  {...register("remarks")}
                />
              </div>
            </CardContent>
          </Card>

          {/* ── Submit ───────────────────────────────────────── */}
          <div className="flex items-center justify-end gap-3 pb-8">
            <Button
              id="daily-update-cancel"
              type="button"
              variant="outline"
              onClick={() => navigate("/dashboard")}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              id="daily-update-submit"
              type="submit"
              disabled={submitting}
              className="min-w-[160px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Submit Progress"
              )}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
