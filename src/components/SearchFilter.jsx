/* eslint-disable no-unused-vars */
import React from "react";
import useFilterStore from "@/store/filterStore";
import useAuthStore from "@/store/authStore";
import { useAllUsers } from "@/hooks/useUsers";
import { format } from "date-fns";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Label } from "@/components/ui/label";

export default function SearchFilter({ availableProjects = [], availableSprints = [] }) {
  const { filters, setFilter, resetFilters } = useFilterStore();
  const { role } = useAuthStore();
  const { users } = useAllUsers();
  
  const isAdmin = role === "admin";

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border mb-6 flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-semibold text-slate-700">Filters</h3>
        <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs h-8 text-slate-500 hover:text-slate-900">
          <X className="w-3 h-3 mr-1" /> Clear All
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {isAdmin && (
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs text-slate-500">User</Label>
            <select
              value={filters.user}
              onChange={(e) => setFilter("user", e.target.value)}
              className="px-3 py-1.5 border rounded-md text-sm bg-white"
            >
              <option value="">All Users</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-500">Project</Label>
          <select
            value={filters.project}
            onChange={(e) => setFilter("project", e.target.value)}
            className="px-3 py-1.5 border rounded-md text-sm bg-white"
          >
            <option value="">All Projects</option>
            {availableProjects.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-500">Sprint</Label>
          <select
            value={filters.sprint}
            onChange={(e) => setFilter("sprint", e.target.value)}
            className="px-3 py-1.5 border rounded-md text-sm bg-white"
          >
            <option value="">All Sprints</option>
            {availableSprints.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-500">Status</Label>
          <select
            value={filters.status}
            onChange={(e) => setFilter("status", e.target.value)}
            className="px-3 py-1.5 border rounded-md text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="Backlog">Backlog</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Review">Review</option>
            <option value="Testing">Testing</option>
            <option value="Done">Done</option>
            <option value="Delayed">Delayed</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-500">Priority</Label>
          <select
            value={filters.priority}
            onChange={(e) => setFilter("priority", e.target.value)}
            className="px-3 py-1.5 border rounded-md text-sm bg-white"
          >
            <option value="">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 min-w-[200px]">
          <Label className="text-xs text-slate-500">Date Range</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full justify-start text-left font-normal h-8 text-sm",
                  !filters.dateRange?.from && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filters.dateRange?.from ? (
                  filters.dateRange.to ? (
                    <>
                      {format(filters.dateRange.from, "LLL dd")} -{" "}
                      {format(filters.dateRange.to, "LLL dd")}
                    </>
                  ) : (
                    format(filters.dateRange.from, "LLL dd")
                  )
                ) : (
                  <span>Pick a date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={filters.dateRange?.from}
                selected={filters.dateRange}
                onSelect={(range) => setFilter("dateRange", range)}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
}
