// src/components/widgets/admin/UserFilterBar.jsx
import { useMemo } from "react";
import useUserDetailFilterStore from "@/store/userDetailFilterStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar as CalendarIcon, FilterX } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUSES = ["Backlog", "To Do", "In Progress", "Review", "Testing", "Done", "Delayed"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];

export default function UserFilterBar({ allTasks }) {
  const { filters, setFilter, clearFilters } = useUserDetailFilterStore();

  const uniqueProjects = useMemo(() => {
    if (!allTasks) return [];
    return Array.from(new Set(allTasks.map((t) => t.projectName).filter(Boolean))).sort();
  }, [allTasks]);

  const uniqueModules = useMemo(() => {
    if (!allTasks) return [];
    return Array.from(new Set(allTasks.map((t) => t.module).filter(Boolean))).sort();
  }, [allTasks]);

  const uniqueSprints = useMemo(() => {
    if (!allTasks) return [];
    return Array.from(new Set(allTasks.map((t) => t.sprint).filter(Boolean))).sort();
  }, [allTasks]);

  const toggleStatus = (status) => {
    const current = filters.status || [];
    if (current.includes(status)) {
      setFilter("status", current.filter(s => s !== status));
    } else {
      setFilter("status", [...current, status]);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6 sticky top-0 z-20">
      <div className="flex flex-wrap gap-4 items-center">
        
        {/* Date Month */}
        <div className="flex items-center gap-2">
          <CalendarIcon className="h-4 w-4 text-slate-500" />
          <Input 
            type="month" 
            value={filters.month || ""}
            onChange={(e) => {
              setFilter("month", e.target.value);
              if (e.target.value) {
                setFilter("dateRange", { from: null, to: null });
              }
            }}
            className="w-40 h-9"
          />
        </div>

        {/* Project Selector */}
        <Select value={filters.project} onValueChange={(v) => setFilter("project", v)}>
          <SelectTrigger className="w-40 h-9">
            <SelectValue placeholder="Project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Projects</SelectItem>
            {uniqueProjects.map(p => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Module Selector */}
        <Select value={filters.module} onValueChange={(v) => setFilter("module", v)}>
          <SelectTrigger className="w-40 h-9">
            <SelectValue placeholder="Module" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Modules</SelectItem>
            {uniqueModules.map(m => (
              <SelectItem key={m} value={m}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Sprint Selector */}
        <Select value={filters.sprint} onValueChange={(v) => setFilter("sprint", v)}>
          <SelectTrigger className="w-40 h-9">
            <SelectValue placeholder="Sprint" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Sprints</SelectItem>
            {uniqueSprints.map(s => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Priority Selector */}
        <Select value={filters.priority} onValueChange={(v) => setFilter("priority", v)}>
          <SelectTrigger className="w-32 h-9">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Priorities</SelectItem>
            {PRIORITIES.map(p => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="h-6 w-px bg-slate-200 mx-1"></div>

        {/* Toggles */}
        <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
          <input 
            type="checkbox" 
            checked={filters.onlyDelayed}
            onChange={(e) => setFilter("onlyDelayed", e.target.checked)}
            className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
          />
          Delayed Only
        </label>
        
        <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
          <input 
            type="checkbox" 
            checked={filters.onlyBlocked}
            onChange={(e) => setFilter("onlyBlocked", e.target.checked)}
            className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
          />
          Blocked Only
        </label>

        <div className="ml-auto flex items-center gap-2">
           <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-slate-500 hover:text-slate-800">
              <FilterX className="h-4 w-4 mr-2" />
              Clear
           </Button>
        </div>
      </div>

      {/* Status multi-select row */}
      <div className="flex flex-wrap gap-2 mt-4 items-center">
        <span className="text-sm font-medium text-slate-500 mr-2">Status:</span>
        {STATUSES.map(s => {
          const isActive = filters.status.includes(s);
          return (
            <button
              key={s}
              onClick={() => toggleStatus(s)}
              className={cn(
                "px-3 py-1 text-xs font-medium rounded-full border transition-colors",
                isActive 
                  ? "bg-primary text-primary-foreground border-primary" 
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              )}
            >
              {s}
            </button>
          )
        })}
      </div>
    </div>
  );
}
