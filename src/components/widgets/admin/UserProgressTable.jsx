// src/components/widgets/admin/UserProgressTable.jsx
import WidgetContainer from "../WidgetContainer";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { calculateUserScore } from "@/utils/scoring";

export default function UserProgressTable({ users, tasks }) {
  // Aggregate stats per user
  const userStats = users.map(u => {
    const userTasks = tasks.filter(t => t.userId === u.id);
    const assigned = userTasks.length;
    const completed = userTasks.filter(t => t.status === "Done").length;
    const delayed = userTasks.filter(t => t.pdcMissed === true).length;
    const percent = assigned === 0 ? 0 : Math.round((completed / assigned) * 100);
    const scoreData = calculateUserScore(userTasks, []);
    return { ...u, assigned, completed, delayed, percent, score: scoreData.score, grade: scoreData.grade };
  });

  return (
    <WidgetContainer title="User Progress">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 sticky top-0 shadow-sm z-10">
            <tr>
              <th className="px-4 py-2 font-medium sticky left-0 bg-slate-50">Name</th>
              <th className="px-4 py-2 font-medium text-center">Score</th>
              <th className="px-4 py-2 font-medium text-center">Grade</th>
              <th className="px-4 py-2 font-medium text-center">Assigned</th>
              <th className="px-4 py-2 font-medium text-center">Completed</th>
              <th className="px-4 py-2 font-medium text-center">Delayed</th>
              <th className="px-4 py-2 font-medium text-right">% Done</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {userStats.map((u) => (
              <tr key={u.id} className={cn("transition-colors hover:bg-slate-50/50", u.delayed > 0 && "bg-amber-50/30 hover:bg-amber-50/50")}>
                <td className="px-4 py-2.5 font-medium text-slate-800 sticky left-0 bg-white">
                  <Link to={`/admin/users/${u.id}`} className="hover:text-primary hover:underline">{u.name}</Link>
                </td>
                <td className="px-4 py-2.5 text-center font-bold text-blue-600">{u.score}</td>
                <td className="px-4 py-2.5 text-center font-bold text-green-600">{u.grade}</td>
                <td className="px-4 py-2.5 text-center">{u.assigned}</td>
                <td className="px-4 py-2.5 text-center text-green-600 font-medium">{u.completed}</td>
                <td className={cn("px-4 py-2.5 text-center font-medium", u.delayed > 0 ? "text-red-600" : "text-slate-400")}>
                  {u.delayed}
                </td>
                <td className="px-4 py-2.5 text-right font-medium">{u.percent}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </WidgetContainer>
  );
}
