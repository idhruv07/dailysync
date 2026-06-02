// src/components/widgets/user/DailyReminder.jsx
import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";

export default function DailyReminder({ hasUpdateToday }) {
  const [dismissed, setDismissed] = useState(false);

  if (hasUpdateToday || dismissed) return null;

  return (
    <div className="mb-4 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 p-4 shadow-sm">
      <div className="flex items-center gap-3 text-amber-800">
        <AlertTriangle className="h-5 w-5" />
        <p className="text-sm font-medium">You have not submitted today's update yet.</p>
      </div>
      <button 
        onClick={() => setDismissed(true)} 
        className="text-amber-600 hover:text-amber-800"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
