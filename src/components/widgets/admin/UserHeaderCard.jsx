// src/components/widgets/admin/UserHeaderCard.jsx
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function UserHeaderCard({ userInfo, stats }) {
  if (!userInfo || !stats) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            to="/admin"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xl font-bold">
            {userInfo.name ? userInfo.name.charAt(0) : "U"}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-800">{userInfo.name}</h2>
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-xs font-medium",
                  userInfo.active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                )}
              >
                {userInfo.active ? "Active" : "Inactive"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 capitalize">
                {userInfo.role}
              </span>
            </div>
            <div className="text-sm text-slate-500 mt-1 flex gap-4">
              <span>{userInfo.email}</span>
              {userInfo.createdAt && (
                <span>Member since: {format(userInfo.createdAt.toDate(), "MMM yyyy")}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-sm font-medium text-slate-500">Performance Grade</div>
            <div className="text-2xl font-bold text-slate-800">
              <span className={cn(
                "mr-2",
                stats.grade === "A" ? "text-green-600" :
                stats.grade === "B" ? "text-blue-600" :
                stats.grade === "C" ? "text-amber-600" : "text-red-600"
              )}>{stats.grade}</span>
              <span className="text-sm text-slate-500 font-normal">({stats.score}/100)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 border-t border-slate-100 pt-6">
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase">Total Tasks</div>
          <div className="text-xl font-bold text-slate-800 mt-1">{stats.assigned}</div>
        </div>
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase">Completed</div>
          <div className="text-xl font-bold text-green-600 mt-1">{stats.completed}</div>
        </div>
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase">Delayed</div>
          <div className="text-xl font-bold text-red-600 mt-1">{stats.delayed}</div>
        </div>
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase">In Progress</div>
          <div className="text-xl font-bold text-blue-600 mt-1">{stats.inProgress}</div>
        </div>
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase">Blocked</div>
          <div className="text-xl font-bold text-amber-600 mt-1">{stats.blocked}</div>
        </div>
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase">Avg Completion</div>
          <div className="text-xl font-bold text-slate-800 mt-1">{stats.percent}%</div>
        </div>
      </div>
    </div>
  );
}
