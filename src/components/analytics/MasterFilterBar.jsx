// src/components/analytics/MasterFilterBar.jsx
import { useMemo } from "react";
import useMasterFilterStore from "@/store/masterFilterStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FilterX, SlidersHorizontal, BarChart2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUSES = ["Backlog", "To Do", "In Progress", "Review", "Testing", "Done", "Delayed"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const VIEW_MODES = ["Summary", "Detailed", "Compare"];

export default function MasterFilterBar({ allTasks, allUsers }) {
  const { pending, setFilter, applyFilters, clearFilters, filters } = useMasterFilterStore();

  const projects = useMemo(() => [...new Set(allTasks.map((t) => t.projectName).filter(Boolean))].sort(), [allTasks]);
  const modules = useMemo(() => [...new Set(allTasks.map((t) => t.module).filter(Boolean))].sort(), [allTasks]);
  const sprints = useMemo(() => [...new Set(allTasks.map((t) => t.sprint).filter(Boolean))].sort(), [allTasks]);

  const toggle = (key, value) => {
    const current = pending[key] || [];
    if (current.includes(value)) setFilter(key, current.filter((v) => v !== value));
    else setFilter(key, [...current, value]);
  };

  const isActive = (key, value) => (pending[key] || []).includes(value);

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-2xl shadow-lg p-5 mb-8 sticky top-0 z-30">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-primary" />
          <h3 className="font-bold text-slate-800 text-lg">Master Filters</h3>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            {VIEW_MODES.map((m) => (
              <button
                key={m}
                onClick={() => setFilter("viewMode", m)}
                className={cn(
                  "px-3 py-1.5 text-xs font-semibold rounded-md transition-all",
                  pending.viewMode === m ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                {m}
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-slate-500 h-8">
            <FilterX className="h-4 w-4 mr-1" /> Clear
          </Button>
          <Button size="sm" onClick={applyFilters} className="h-8 shadow-sm">
            <BarChart2 className="h-4 w-4 mr-1" /> Apply Filters
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {/* Users */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Users</label>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {allUsers.map((u) => (
              <button
                key={u.id}
                onClick={() => toggle("users", u.id)}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-full border transition-all",
                  isActive("users", u.id)
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-slate-600 border-slate-200 hover:border-primary hover:text-primary"
                )}
              >
                {u.name}
              </button>
            ))}
          </div>
        </div>

        {/* Projects */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Projects</label>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {projects.map((p) => (
              <button
                key={p}
                onClick={() => toggle("projects", p)}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-full border transition-all",
                  isActive("projects", p)
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-600 border-slate-200 hover:border-blue-400 hover:text-blue-600"
                )}
              >
                {p}
              </button>
            ))}
            {projects.length === 0 && <span className="text-xs text-slate-400">No projects yet</span>}
          </div>
        </div>

        {/* Modules */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Modules</label>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {modules.map((m) => (
              <button
                key={m}
                onClick={() => toggle("modules", m)}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-full border transition-all",
                  isActive("modules", m)
                    ? "bg-violet-600 text-white border-violet-600"
                    : "bg-white text-slate-600 border-slate-200 hover:border-violet-400 hover:text-violet-600"
                )}
              >
                {m}
              </button>
            ))}
            {modules.length === 0 && <span className="text-xs text-slate-400">No modules yet</span>}
          </div>
        </div>

        {/* Sprints */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Sprints</label>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {sprints.map((s) => (
              <button
                key={s}
                onClick={() => toggle("sprints", s)}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-full border transition-all",
                  isActive("sprints", s)
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-600 border-slate-200 hover:border-emerald-400 hover:text-emerald-600"
                )}
              >
                {s}
              </button>
            ))}
            {sprints.length === 0 && <span className="text-xs text-slate-400">No sprints yet</span>}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center gap-4">
        {/* Status */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Status:</span>
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => toggle("statuses", s)}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-full border transition-all",
                isActive("statuses", s)
                  ? "bg-amber-500 text-white border-amber-500"
                  : "bg-white text-slate-600 border-slate-200 hover:border-amber-400"
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="h-5 w-px bg-slate-200" />
        {/* Priority */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Priority:</span>
          {PRIORITIES.map((p) => (
            <button
              key={p}
              onClick={() => toggle("priorities", p)}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-full border transition-all",
                isActive("priorities", p)
                  ? "bg-rose-500 text-white border-rose-500"
                  : "bg-white text-slate-600 border-slate-200 hover:border-rose-400"
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="h-5 w-px bg-slate-200" />
        {/* Date Range */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">From:</span>
          <Input
            type="date"
            value={pending.dateRange?.from ? pending.dateRange.from.toISOString().split("T")[0] : ""}
            onChange={(e) => setFilter("dateRange", { ...pending.dateRange, from: e.target.value ? new Date(e.target.value) : null })}
            className="h-8 w-36 text-xs"
          />
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">To:</span>
          <Input
            type="date"
            value={pending.dateRange?.to ? pending.dateRange.to.toISOString().split("T")[0] : ""}
            onChange={(e) => setFilter("dateRange", { ...pending.dateRange, to: e.target.value ? new Date(e.target.value) : null })}
            className="h-8 w-36 text-xs"
          />
        </div>
        <div className="h-5 w-px bg-slate-200" />
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Month:</span>
          <Input
            type="month"
            value={pending.month || ""}
            onChange={(e) => setFilter("month", e.target.value)}
            className="h-8 w-36 text-xs"
          />
        </div>
      </div>

      {/* Active filter chips summary */}
      {(filters.users.length + filters.projects.length + filters.modules.length + filters.sprints.length + filters.statuses.length + filters.priorities.length) > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-400">Active:</span>
          <span className="text-primary font-medium">
            {[
              filters.users.length ? `${filters.users.length} users` : null,
              filters.projects.length ? `${filters.projects.length} projects` : null,
              filters.modules.length ? `${filters.modules.length} modules` : null,
              filters.sprints.length ? `${filters.sprints.length} sprints` : null,
              filters.statuses.length ? `${filters.statuses.length} statuses` : null,
              filters.priorities.length ? `${filters.priorities.length} priorities` : null,
            ].filter(Boolean).join(" · ")}
          </span>
        </div>
      )}
    </div>
  );
}
