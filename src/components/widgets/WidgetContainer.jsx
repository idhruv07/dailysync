// src/components/widgets/WidgetContainer.jsx
import { GripHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export default function WidgetContainer({ title, children, className, headerAction }) {
  return (
    <div className={cn("flex h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm", className)}>
      <div className="flex items-center justify-between border-b px-4 py-2 bg-slate-50/50">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {headerAction && <div>{headerAction}</div>}
          {/* Drag handle for react-grid-layout */}
          <div className="drag-handle cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600">
            <GripHorizontal className="h-4 w-4" />
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-4">{children}</div>
    </div>
  );
}
