import { useState, useMemo, useEffect } from "react";
import { DndContext, closestCorners, DragOverlay, PointerSensor, useSensor, useSensors, useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import useAuthStore from "@/store/authStore";
import { useMyTasks, useAllTasks, saveTask } from "@/hooks/useTasks";
import { format, isWithinInterval } from "date-fns";
import { cn } from "@/lib/utils";
import SearchFilter from "@/components/SearchFilter";
import useFilterStore from "@/store/filterStore";
import { Skeleton } from "@/components/ui/skeleton";
import TaskDetailModal from "@/components/modals/TaskDetailModal";

const COLUMNS = ["Backlog", "To Do", "In Progress", "Review", "Testing", "Done", "Delayed"];

function SortableTaskCard({ task, isDelayedColumn, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "bg-white p-4 rounded-lg shadow-sm border mb-3 cursor-grab active:cursor-grabbing",
        isDelayedColumn ? "border-l-4 border-l-red-500" : "border-slate-200"
      )}
    >
      <div className="flex justify-between items-start mb-2">
        <button 
          onClick={() => onClick(task.id)}
          className="text-sm font-semibold text-slate-800 line-clamp-2 text-left hover:text-primary hover:underline"
        >
          {task.title}
        </button>
        {isDelayedColumn && (
          <span className="text-[10px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded">
            OVERDUE
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 text-xs text-slate-500 mt-2">
        <div className="flex justify-between items-center">
          <span className="font-medium text-slate-700">{task.userName || "User"}</span>
          <span className={cn(
            "px-2 py-0.5 rounded text-[10px] font-medium capitalize",
            task.priority === "high" ? "bg-red-100 text-red-700" :
            task.priority === "medium" ? "bg-amber-100 text-amber-700" :
            "bg-blue-100 text-blue-700"
          )}>
            {task.priority || "Low"}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span>PDC: {task.pdc?.toDate ? format(task.pdc.toDate(), "MMM d") : "N/A"}</span>
          <span>{task.completion || 0}%</span>
        </div>
      </div>
    </div>
  );
}

function Column({ id, title, tasks }) {
  const { setNodeRef } = useDroppable({
    id,
    data: { type: "Column", id },
  });

  return (
    <div className="flex flex-col w-72 shrink-0 bg-slate-100/50 rounded-xl p-3 h-full">
      <div className="flex justify-between items-center mb-4 px-1">
        <h3 className="font-medium text-sm text-slate-700">{title}</h3>
        <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>
      <div ref={setNodeRef} className="flex-1 overflow-y-auto">
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          <div className="min-h-[200px]">
            {tasks.map(task => (
              <SortableTaskCard key={task.id} task={task} isDelayedColumn={id === "Delayed"} onClick={task.onClick} />
            ))}
          </div>
        </SortableContext>
      </div>
    </div>
  );
}

export default function ScrumBoard() {
  const { user, role } = useAuthStore();
  const isAdmin = role === "admin";
  const { tasks: myTasks, loading: myLoading } = useMyTasks(isAdmin ? null : user?.uid);
  const { tasks: allTasks, loading: allLoading } = useAllTasks();
  
  const tasks = isAdmin ? allTasks : myTasks;
  const loading = isAdmin ? allLoading : myLoading;

  const { filters } = useFilterStore();
  const [activeTask, setActiveTask] = useState(null);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [optimisticTasks, setOptimisticTasks] = useState([]);

  // Sync optimistic tasks with real tasks
  useEffect(() => {
    if (!loading) {
      const t = setTimeout(() => {
        setOptimisticTasks(tasks);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [tasks, loading]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const filteredTasks = useMemo(() => {
    return optimisticTasks.filter(t => {
      if (filters.user && t.userId !== filters.user) return false;
      if (filters.project && t.projectName !== filters.project) return false;
      if (filters.sprint && t.sprint !== filters.sprint) return false;
      if (filters.priority && t.priority !== filters.priority) return false;
      if (filters.status && t.status !== filters.status) return false;
      if (filters.dateRange?.from && filters.dateRange?.to) {
        if (!t.pdc) return false;
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : new Date(t.pdc);
        if (!isWithinInterval(pdc, { start: filters.dateRange.from, end: filters.dateRange.to })) return false;
      }
      return true;
    }).map(t => ({ ...t, onClick: setSelectedTaskId }));
  }, [optimisticTasks, filters]);

  const columnsData = useMemo(() => {
    const cols = {};
    COLUMNS.forEach(c => (cols[c] = []));
    filteredTasks.forEach(t => {
      const status = t.status || "To Do";
      if (cols[status]) cols[status].push(t);
      else cols["To Do"].push(t);
    });
    return cols;
  }, [filteredTasks]);

  const handleDragStart = (event) => {
    const { active } = event;
    const task = filteredTasks.find(t => t.id === active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;
    
    const activeId = active.id;
    const overId = over.id;

    let newStatus = COLUMNS.includes(overId) ? overId : null;
    if (!newStatus) {
      const targetTask = filteredTasks.find(t => t.id === overId);
      if (targetTask) {
        newStatus = targetTask.status || "To Do";
      }
    }

    const draggedTask = filteredTasks.find(t => t.id === activeId);
    if (draggedTask && newStatus && draggedTask.status !== newStatus) {
      // Optimistic update
      setOptimisticTasks(prev => 
        prev.map(t => t.id === draggedTask.id ? { ...t, status: newStatus } : t)
      );

      try {
        await saveTask({ status: newStatus }, draggedTask.id);
      } catch (err) {
        console.error("Failed to update status:", err);
        // Revert on error
        setOptimisticTasks(tasks);
      }
    }
  };

  if (loading) {
    return (
      <div className="p-6 h-[calc(100vh-64px)] flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <div className="flex gap-4">
          <Skeleton className="h-96 w-72" />
          <Skeleton className="h-96 w-72" />
          <Skeleton className="h-96 w-72" />
        </div>
      </div>
    );
  }

  const uniqueProjects = Array.from(new Set(tasks.map(t => t.projectName).filter(Boolean)));
  const uniqueSprints = Array.from(new Set(tasks.map(t => t.sprint).filter(Boolean)));

  return (
    <div className="p-6 h-[calc(100vh-64px)] flex flex-col overflow-hidden">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">Scrum Board</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage tasks via drag and drop
          </p>
        </div>
      </div>

      <SearchFilter availableProjects={uniqueProjects} availableSprints={uniqueSprints} />

      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="flex h-full items-start gap-4 pb-4 w-max">
            {COLUMNS.map(col => (
              <Column key={col} id={col} title={col} tasks={columnsData[col]} />
            ))}
          </div>
          <DragOverlay>
            {activeTask ? <SortableTaskCard task={activeTask} isDelayedColumn={activeTask.status === "Delayed"} onClick={() => {}} /> : null}
          </DragOverlay>
        </DndContext>
      </div>

      {selectedTaskId && (
        <TaskDetailModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      )}
    </div>
  );
}
